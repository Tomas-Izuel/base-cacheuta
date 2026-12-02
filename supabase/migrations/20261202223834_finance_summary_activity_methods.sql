-- Balance → Resultados filtrable por actividad, y cómo entró la plata (medio y cuenta destino).
-- finance_summary suma un tercer parámetro con valor por defecto: se borra la de dos y se crea la de tres (una
-- sobrecarga dejaría ambigua la llamada de dos argumentos de Hoy). La vista de ingresos suma account_id al final.

create or replace view private.income_entries with (security_invoker = true) as
select
  p.id as payment_id,
  p.paid_on as entry_date,
  d.activity_id,
  a.name as activity_name,
  p.booking_id,
  b.holder_name,
  p.method,
  ac.label as account_label,
  p.discount_percent,
  p.collected_cents,
  p.voided_at is not null as voided,
  p.void_reason,
  p.account_id
from public.payments p
join public.bookings b on b.id = p.booking_id
join public.departures d on d.id = b.departure_id
join public.activities a on a.id = d.activity_id
left join public.accounts ac on ac.id = p.account_id;

drop function public.finance_summary(date, date);

create function public.finance_summary(p_from date, p_to date, p_activity_id bigint default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_unit text;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 731 then raise exception 'invalid_range'; end if;

  v_unit := case when p_to - p_from <= 31 then 'day' when p_to - p_from <= 183 then 'week' else 'month' end;

  return (
    -- Con actividad, todo se filtra antes de sumar: los gastos generales (sin actividad) quedan afuera.
    with m as (
      select entry_date, activity_id, null::text as category, collected_cents as income, 0::bigint as expense,
        method, account_id, account_label
      from private.income_entries
      where not voided and entry_date between p_from and p_to and (p_activity_id is null or activity_id = p_activity_id)
      union all
      select entry_date, activity_id, category, 0::bigint, amount_cents, null, null, null
      from private.expense_entries
      where not voided and entry_date between p_from and p_to and (p_activity_id is null or activity_id = p_activity_id)
    ),
    -- Bajadas trabajadas en el período y todavía sin pagar.
    pg as (
      select gc.work_date, gc.subtotal_cents
      from public.guide_counts gc
      where gc.guide_payment_id is null and gc.work_date between p_from and p_to
        and (p_activity_id is null or gc.activity_id = p_activity_id)
    ),
    t as (
      select
        coalesce(sum(income), 0)::bigint as income,
        coalesce(sum(expense), 0)::bigint as expense,
        (select coalesce(sum(subtotal_cents), 0)::bigint from pg) as pending
      from m
    )
    select jsonb_build_object(
      'from', p_from,
      'to', p_to,
      'bucket', v_unit,
      'incomeCents', t.income,
      'expenseCents', t.expense,
      'resultCents', t.income - t.expense,
      'marginPercent', case when t.income > 0 then round((t.income - t.expense) * 100.0 / t.income)::integer end,
      'pendingGuideCents', t.pending,
      -- Parte de lo que entró que se llevarían las bajadas sin pagar, con tope en lo que quedó: salió + por pagar <= 100.
      'pendingGuidePercent', case when t.income > 0 then least(
        round(t.pending * 100.0 / t.income)::integer,
        greatest(round((t.income - t.expense) * 100.0 / t.income)::integer, 0)
      ) end,
      'byActivity', coalesce((
        select jsonb_agg(jsonb_build_object(
          'activityId', x.activity_id, 'activityName', x.name,
          'incomeCents', x.income, 'expenseCents', x.expense, 'resultCents', x.income - x.expense,
          'marginPercent', case when x.income > 0 then round((x.income - x.expense) * 100.0 / x.income)::integer end
        ) order by x.activity_id is null, x.name)
        from (
          select m.activity_id, a.name, sum(m.income)::bigint as income, sum(m.expense)::bigint as expense
          from m left join public.activities a on a.id = m.activity_id
          group by m.activity_id, a.name
        ) x
      ), '[]'::jsonb),
      'byCategory', coalesce((
        select jsonb_agg(jsonb_build_object('category', x.category, 'amountCents', x.amount) order by x.amount desc, x.category)
        from (select m.category, sum(m.expense)::bigint as amount from m where m.category is not null group by m.category) x
      ), '[]'::jsonb),
      -- Cobros por medio y, dentro de cada medio, por cuenta destino (por id: dos cuentas pueden llamarse igual).
      'incomeByMethod', coalesce((
        select jsonb_agg(jsonb_build_object(
          'method', x.method, 'cents', x.cents, 'count', x.n,
          'percent', case when t.income > 0 then round(x.cents * 100.0 / t.income)::integer end,
          'accounts', x.accounts
        ) order by x.cents desc, x.method)
        from (
          select a.method, sum(a.cents)::bigint as cents, sum(a.n)::bigint as n,
            jsonb_agg(jsonb_build_object('accountId', a.account_id, 'label', a.label, 'cents', a.cents, 'count', a.n)
              order by a.account_id is null, a.cents desc, a.account_id) as accounts
          from (
            select m.method, m.account_id, max(m.account_label) as label, sum(m.income)::bigint as cents, count(*) as n
            from m where m.method is not null group by m.method, m.account_id
          ) a
          group by a.method
        ) x
      ), '[]'::jsonb),
      'series', coalesce((
        select jsonb_agg(jsonb_build_object(
          'start', g.start::date,
          'incomeCents', coalesce(s.income, 0),
          'expenseCents', coalesce(s.expense, 0),
          'resultCents', coalesce(s.income, 0) - coalesce(s.expense, 0),
          'incomeBy', coalesce((
            select jsonb_agg(jsonb_build_object('activityId', x.activity_id, 'cents', x.cents) order by x.activity_id)
            from (
              select m.activity_id, sum(m.income)::bigint as cents from m
              where m.income > 0 and date_trunc(v_unit, m.entry_date::timestamp) = g.start
              group by m.activity_id
            ) x
          ), '[]'::jsonb),
          'expenseBy', coalesce((
            select jsonb_agg(jsonb_build_object('category', x.category, 'cents', x.cents) order by x.category)
            from (
              select m.category, sum(m.expense)::bigint as cents from m
              where m.expense > 0 and date_trunc(v_unit, m.entry_date::timestamp) = g.start
              group by m.category
            ) x
          ), '[]'::jsonb),
          'pendingGuideCents', coalesce((
            select sum(pg.subtotal_cents)::bigint from pg where date_trunc(v_unit, pg.work_date::timestamp) = g.start
          ), 0)
        ) order by g.start)
        from generate_series(
          date_trunc(v_unit, p_from::timestamp), date_trunc(v_unit, p_to::timestamp), ('1 ' || v_unit)::interval
        ) as g (start)
        left join (
          select date_trunc(v_unit, m.entry_date::timestamp) as start, sum(m.income)::bigint as income, sum(m.expense)::bigint as expense
          from m group by 1
        ) s on s.start = g.start
      ), '[]'::jsonb)
    )
    from t
  );
end;
$$;

revoke execute on function public.finance_summary(date, date, bigint) from public, anon;
grant execute on function public.finance_summary(date, date, bigint) to authenticated;
