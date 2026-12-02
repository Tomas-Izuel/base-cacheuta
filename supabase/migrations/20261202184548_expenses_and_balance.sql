-- Balance (entrega 2): egresos, y las lecturas de ingresos, egresos y rentabilidad.
-- Criterio de caja: ingreso = pago no anulado por lo cobrado, en paid_on. Sueldo de guía = pago a guía
-- no anulado, en paid_on, derivado (no se copia). Nada se borra: un egreso se anula con motivo.

create table public.expenses (
  id bigint generated always as identity primary key,
  spent_on date not null,
  category text not null check (
    category in ('sueldos', 'termas', 'comida', 'alquiler', 'transporte', 'nafta', 'servicios', 'otros')
  ),
  amount_cents bigint not null check (amount_cents > 0),
  detail text check (length(detail) <= 300),
  -- null = gasto general, no se carga a ninguna actividad.
  activity_id bigint references public.activities (id),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id),
  voided_at timestamptz,
  voided_by uuid references public.app_users (id),
  void_reason text,
  -- coalesce: sin él, un detalle null da NULL y el CHECK lo deja pasar.
  constraint expenses_other_needs_detail check (category <> 'otros' or coalesce(length(btrim(detail)), 0) >= 1),
  constraint expenses_void_together check (
    (voided_at is null) = (voided_by is null)
    and (voided_at is null) = (void_reason is null)
    and (void_reason is null or length(btrim(void_reason)) between 1 and 300)
  )
);
create index expenses_spent_on_idx on public.expenses (spent_on);
create index expenses_activity_id_idx on public.expenses (activity_id);
-- Los períodos se leen por fecha de pago.
create index payments_paid_on_idx on public.payments (paid_on);
create index guide_payments_paid_on_idx on public.guide_payments (paid_on);

alter table public.expenses enable row level security;
create policy expenses_admin_read on public.expenses for select to authenticated using ((select private.is_admin()));
grant select on public.expenses to authenticated;

-- Única definición de "ingreso": un renglón por pago, con la actividad de su reserva.
create view private.income_entries with (security_invoker = true) as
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
  p.void_reason
from public.payments p
join public.bookings b on b.id = p.booking_id
join public.departures d on d.id = b.departure_id
join public.activities a on a.id = d.activity_id
left join public.accounts ac on ac.id = p.account_id;

-- Única definición de "egreso": lo cargado a mano + los pagos a guías.
-- Un pago a guía vigente da un renglón por actividad (la suma de los conteos que cerró); uno anulado da
-- un solo renglón sin actividad, porque sus conteos ya se soltaron.
create view private.expense_entries with (security_invoker = true) as
select
  'expense'::text as source,
  e.id as source_id,
  e.spent_on as entry_date,
  e.category,
  e.detail,
  null::text as guide_name,
  e.activity_id,
  a.name as activity_name,
  e.amount_cents,
  e.voided_at is not null as voided,
  e.void_reason,
  u.full_name as created_by_name
from public.expenses e
left join public.activities a on a.id = e.activity_id
left join public.app_users u on u.id = e.created_by
union all
select
  'guide_payment', gp.id, gp.paid_on, 'sueldos', null, g.full_name,
  c.activity_id, a.name, c.amount_cents, false, null, u.full_name
from public.guide_payments gp
join public.guides g on g.id = gp.guide_id
join lateral (
  select gc.activity_id, sum(gc.subtotal_cents)::bigint as amount_cents
  from public.guide_counts gc
  where gc.guide_payment_id = gp.id
  group by gc.activity_id
) c on true
join public.activities a on a.id = c.activity_id
left join public.app_users u on u.id = gp.created_by
where gp.voided_at is null
union all
select
  'guide_payment', gp.id, gp.paid_on, 'sueldos', null, g.full_name,
  null, null, gp.amount_cents, true, gp.void_reason, u.full_name
from public.guide_payments gp
join public.guides g on g.id = gp.guide_id
left join public.app_users u on u.id = gp.created_by
where gp.voided_at is not null;

create function public.add_expense(
  p_spent_on date,
  p_category text,
  p_amount_cents bigint,
  p_detail text,
  p_activity_id bigint
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if p_spent_on > (now() at time zone 'America/Argentina/Buenos_Aires')::date then raise exception 'future_date'; end if;

  insert into public.expenses (spent_on, category, amount_cents, detail, activity_id)
  values (p_spent_on, p_category, p_amount_cents, nullif(btrim(p_detail), ''), p_activity_id)
  returning id into v_id;
  return v_id;
end;
$$;

create function public.void_expense(p_expense_id bigint, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_voided_at timestamptz;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  select voided_at into v_voided_at from public.expenses where id = p_expense_id for update;
  if not found or v_voided_at is not null then raise exception 'expense_already_voided'; end if;

  update public.expenses
  set voided_at = now(), voided_by = auth.uid(), void_reason = btrim(p_reason)
  where id = p_expense_id;
end;
$$;

-- Resultado de un período. Tipo FinanceSummary. Solo vigentes. El tramo del gráfico lo decide el largo.
create function public.finance_summary(p_from date, p_to date)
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
    with m as (
      select entry_date, activity_id, null::text as category, collected_cents as income, 0::bigint as expense
      from private.income_entries
      where not voided and entry_date between p_from and p_to
      union all
      select entry_date, activity_id, category, 0::bigint, amount_cents
      from private.expense_entries
      where not voided and entry_date between p_from and p_to
    ),
    t as (
      select coalesce(sum(income), 0)::bigint as income, coalesce(sum(expense), 0)::bigint as expense from m
    )
    select jsonb_build_object(
      'from', p_from,
      'to', p_to,
      'bucket', v_unit,
      'incomeCents', t.income,
      'expenseCents', t.expense,
      'resultCents', t.income - t.expense,
      'marginPercent', case when t.income > 0 then round((t.income - t.expense) * 100.0 / t.income)::integer end,
      -- Bajadas del período todavía sin pagar: no son egreso hasta que se liquidan.
      'pendingGuideCents', coalesce((
        select sum(gc.subtotal_cents) from public.guide_counts gc
        where gc.guide_payment_id is null and gc.work_date between p_from and p_to
      ), 0),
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
      'series', coalesce((
        select jsonb_agg(jsonb_build_object(
          'start', g.start::date,
          'incomeCents', coalesce(s.income, 0),
          'expenseCents', coalesce(s.expense, 0),
          'resultCents', coalesce(s.income, 0) - coalesce(s.expense, 0)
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

-- Tabla de ingresos: cantidad de renglones del filtro, total cobrado (vigentes) y la página.
-- p_limit null = todo (CSV). Tipo IncomeList.
create function public.income_list(
  p_from date,
  p_to date,
  p_activity_id bigint,
  p_method text,
  p_limit integer,
  p_offset integer
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 731 then raise exception 'invalid_range'; end if;

  return (
    with f as (
      select * from private.income_entries e
      where e.entry_date between p_from and p_to
        and (p_activity_id is null or e.activity_id = p_activity_id)
        and (p_method is null or e.method = p_method)
    )
    select jsonb_build_object(
      'rows', (select count(*) from f),
      'collectedCents', (select coalesce(sum(collected_cents), 0) from f where not voided),
      'items', coalesce((
        select jsonb_agg(jsonb_build_object(
          'paymentId', p.payment_id, 'date', p.entry_date, 'activityId', p.activity_id,
          'activityName', p.activity_name, 'bookingId', p.booking_id, 'holderName', p.holder_name,
          'method', p.method, 'accountLabel', p.account_label, 'discountPercent', p.discount_percent,
          'collectedCents', p.collected_cents, 'voided', p.voided, 'voidReason', p.void_reason
        ) order by p.entry_date desc, p.payment_id desc)
        from (
          select * from f order by entry_date desc, payment_id desc
          limit p_limit offset coalesce(p_offset, 0)
        ) p
      ), '[]'::jsonb)
    )
  );
end;
$$;

-- Tabla de egresos. p_activity_id: null = todas, 0 = generales (sin actividad). Tipo ExpenseList.
create function public.expense_list(
  p_from date,
  p_to date,
  p_category text,
  p_activity_id bigint,
  p_limit integer,
  p_offset integer
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 731 then raise exception 'invalid_range'; end if;

  return (
    with f as (
      select * from private.expense_entries e
      where e.entry_date between p_from and p_to
        and (p_category is null or e.category = p_category)
        and (
          p_activity_id is null
          or (p_activity_id = 0 and e.activity_id is null)
          or e.activity_id = p_activity_id
        )
    )
    select jsonb_build_object(
      'rows', (select count(*) from f),
      'amountCents', (select coalesce(sum(amount_cents), 0) from f where not voided),
      'items', coalesce((
        select jsonb_agg(jsonb_build_object(
          'source', p.source, 'sourceId', p.source_id, 'date', p.entry_date, 'category', p.category,
          'detail', p.detail, 'guideName', p.guide_name, 'activityId', p.activity_id,
          'activityName', p.activity_name, 'amountCents', p.amount_cents, 'voided', p.voided,
          'voidReason', p.void_reason, 'createdByName', p.created_by_name
        ) order by p.entry_date desc, p.source, p.source_id desc, p.activity_id)
        from (
          select * from f order by entry_date desc, source, source_id desc, activity_id
          limit p_limit offset coalesce(p_offset, 0)
        ) p
      ), '[]'::jsonb)
    )
  );
end;
$$;

revoke execute on function public.add_expense(date, text, bigint, text, bigint) from public, anon;
revoke execute on function public.void_expense(bigint, text) from public, anon;
revoke execute on function public.finance_summary(date, date) from public, anon;
revoke execute on function public.income_list(date, date, bigint, text, integer, integer) from public, anon;
revoke execute on function public.expense_list(date, date, text, bigint, integer, integer) from public, anon;
grant execute on function public.add_expense(date, text, bigint, text, bigint) to authenticated;
grant execute on function public.void_expense(bigint, text) to authenticated;
grant execute on function public.finance_summary(date, date) to authenticated;
grant execute on function public.income_list(date, date, bigint, text, integer, integer) to authenticated;
grant execute on function public.expense_list(date, date, text, bigint, integer, integer) to authenticated;
