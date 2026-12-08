-- Alias o CBU de guías, descuento guardado en pesos (tres modos en la pantalla) y folleteros (comisionistas).
-- Ver docs/pipelines/2026-12-08-folleteros-descuentos/00-plan.md, sección 5.1.
-- La comisión es de la reserva: nace entera con el primer pago que la marca y nada posterior la toca.

-- ─── A. Alias o CBU de guías ──────────────────────────────────────────────────────────────────────────
-- Alias bancario (6 a 20 de a-z 0-9 . -) o CBU/CVU (22 dígitos). Nullable: los guías viejos no lo tienen;
-- lo exige el formulario y pay_guide para transferir.
alter table public.guides
  add column payout_account text check (payout_account ~ '^([a-z0-9.-]{6,20}|[0-9]{22})$');
grant insert (payout_account), update (payout_account) on public.guides to authenticated;

-- Copia de la cuenta a la que se transfirió ese día (aunque el guía cambie de alias después).
alter table public.guide_payments
  add column payout_account text check (payout_account ~ '^([a-z0-9.-]{6,20}|[0-9]{22})$'),
  add constraint guide_payments_cash_no_account check (method <> 'cash' or payout_account is null);

create or replace function public.pay_guide(
  p_guide_id bigint,
  p_period_to date,
  p_paid_on date,
  p_method text,
  p_expected_cents bigint,
  p_notes text
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_account text;
  v_amount bigint;
  v_ids bigint[];
  v_payment_id bigint;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if p_paid_on > (now() at time zone 'America/Argentina/Buenos_Aires')::date then raise exception 'future_payment_date'; end if;

  -- Candado sobre el guía: un conteo nuevo (su FK toma key share) espera a que termine el pago.
  select payout_account into v_account from public.guides where id = p_guide_id for update;
  if not found then raise exception 'nothing_to_pay'; end if;
  if p_method = 'transfer' and v_account is null then raise exception 'payout_account_missing'; end if;

  -- Candado sobre cada conteo pendiente: se paga y se cierra exactamente lo que se sumó (por id).
  select coalesce(array_agg(id), '{}'), coalesce(sum(subtotal_cents), 0) into v_ids, v_amount
  from (
    select id, subtotal_cents from public.guide_counts
    where guide_id = p_guide_id and guide_payment_id is null and work_date <= p_period_to
    for update
  ) pending;

  if v_amount = 0 then raise exception 'nothing_to_pay'; end if;
  if v_amount <> p_expected_cents then
    raise exception 'amount_changed' using detail = jsonb_build_object('amount', v_amount)::text;
  end if;

  insert into public.guide_payments (guide_id, period_to, paid_on, method, amount_cents, notes, payout_account)
  values (
    p_guide_id, p_period_to, p_paid_on, p_method, v_amount, p_notes,
    case when p_method = 'transfer' then v_account end
  )
  returning id into v_payment_id;

  update public.guide_counts set guide_payment_id = v_payment_id where id = any (v_ids);

  return v_payment_id;
end;
$$;

-- Igual que antes, con el alias de cada guía. Misma firma: conserva los grants. Tipo GuideSettlement[].
create or replace function public.guide_settlement(p_until date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'guideId', g.id,
      'guideName', g.full_name,
      'active', g.active,
      'payoutAccount', g.payout_account,
      'pendingCents', coalesce((
        select sum(c.subtotal_cents) from public.guide_counts c
        where c.guide_id = g.id and c.guide_payment_id is null and c.work_date <= p_until
      ), 0),
      'runsByActivity', coalesce((
        select jsonb_agg(jsonb_build_object(
          'activityId', r.activity_id, 'activityName', r.name, 'runs', r.runs, 'subtotalCents', r.subtotal
        ) order by r.name, r.activity_id)
        from (
          select c.activity_id, a.name, sum(c.runs)::integer as runs, sum(c.subtotal_cents) as subtotal
          from public.guide_counts c join public.activities a on a.id = c.activity_id
          where c.guide_id = g.id and c.guide_payment_id is null and c.work_date <= p_until
          group by c.activity_id, a.name
        ) r
      ), '[]'::jsonb),
      'days', coalesce((
        select jsonb_agg(jsonb_build_object(
          'workDate', d.work_date, 'subtotalCents', d.subtotal, 'activities', d.activities
        ) order by d.work_date)
        from (
          select x.work_date, sum(x.subtotal) as subtotal,
            jsonb_agg(jsonb_build_object(
              'activityId', x.activity_id, 'activityName', x.name, 'runs', x.runs, 'subtotalCents', x.subtotal
            ) order by x.name, x.activity_id) as activities
          from (
            select c.work_date, c.activity_id, a.name, sum(c.runs)::integer as runs, sum(c.subtotal_cents) as subtotal
            from public.guide_counts c join public.activities a on a.id = c.activity_id
            where c.guide_id = g.id and c.guide_payment_id is null and c.work_date <= p_until
            group by c.work_date, c.activity_id, a.name
          ) x
          group by x.work_date
        ) d
      ), '[]'::jsonb),
      'lastPaidOn', (select max(p.paid_on) from public.guide_payments p where p.guide_id = g.id and p.voided_at is null)
    ) order by g.full_name)
    from public.guides g
    where g.active or exists (
      select 1 from public.guide_counts c
      where c.guide_id = g.id and c.guide_payment_id is null and c.work_date <= p_until
    ) or exists (
      select 1 from public.guide_payments p
      where p.guide_id = g.id and p.voided_at is null
        and p.paid_on >= (now() at time zone 'America/Argentina/Buenos_Aires')::date - 90
    )
  ), '[]'::jsonb);
end;
$$;

-- ─── C (tablas). Folleteros ───────────────────────────────────────────────────────────────────────────
-- Personas fijas, sin usuario. Nunca se borran: se desactivan. Regla fija por folletero:
-- 'fixed' = commission_value centavos por reserva; 'percent' = commission_value % (1 a 100) de la actividad.
create table public.promoters (
  id bigint generated always as identity primary key,
  full_name text not null check (length(btrim(full_name)) between 1 and 120),
  phone text not null check (phone ~ '^\+?[0-9]{8,15}$'),
  payout_account text not null check (payout_account ~ '^([a-z0-9.-]{6,20}|[0-9]{22})$'),
  commission_mode text not null check (commission_mode in ('fixed', 'percent')),
  commission_value bigint not null check (commission_value > 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id),
  constraint promoters_percent_range check (commission_mode <> 'percent' or commission_value <= 100)
);

create table public.promoter_payments (
  id bigint generated always as identity primary key,
  promoter_id bigint not null references public.promoters (id),
  period_to date not null,
  paid_on date not null,
  method text not null check (method in ('cash', 'transfer')),
  amount_cents bigint not null check (amount_cents > 0),
  payout_account text check (payout_account ~ '^([a-z0-9.-]{6,20}|[0-9]{22})$'),
  notes text check (length(notes) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id),
  voided_at timestamptz,
  voided_by uuid references public.app_users (id),
  void_reason text,
  constraint promoter_payments_cash_no_account check (method <> 'cash' or payout_account is null),
  constraint promoter_payments_void_together check (
    (voided_at is null) = (voided_by is null)
    and (voided_at is null) = (void_reason is null)
    and (void_reason is null or length(btrim(void_reason)) between 1 and 300)
  )
);
create index promoter_payments_promoter_id_idx on public.promoter_payments (promoter_id);
create index promoter_payments_paid_on_idx on public.promoter_payments (paid_on);

alter table public.promoters enable row level security;
alter table public.promoter_payments enable row level security;
create policy promoters_admin on public.promoters for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy promoter_payments_admin_read on public.promoter_payments for select to authenticated
  using ((select private.is_admin()));
grant select on public.promoters, public.promoter_payments to authenticated;
grant insert (full_name, phone, payout_account, commission_mode, commission_value, active),
  update (full_name, phone, payout_account, commission_mode, commission_value, active)
  on public.promoters to authenticated;

-- La comisión vive en la reserva, congelada. promoter_payment_id null = pendiente de liquidar.
-- Sin grants de escritura: solo la tocan las RPC.
alter table public.bookings
  add column promoter_id bigint references public.promoters (id),
  add column commission_cents bigint check (commission_cents >= 0),
  add column commission_on date,
  add column promoter_payment_id bigint references public.promoter_payments (id),
  add constraint bookings_commission_together check (
    (promoter_id is null) = (commission_cents is null) and (promoter_id is null) = (commission_on is null)
  ),
  add constraint bookings_commission_payment check (promoter_payment_id is null or promoter_id is not null);
create index bookings_promoter_id_idx on public.bookings (promoter_id) where promoter_id is not null;
create index bookings_promoter_payment_id_idx on public.bookings (promoter_payment_id);

-- ─── B. Descuento en pesos ────────────────────────────────────────────────────────────────────────────
-- Las vistas que leen payments se recrean abajo; se dropea la columna generada y se vuelve a crear sobre
-- el descuento en pesos (sin depender de ALTER COLUMN ... SET EXPRESSION).
drop view private.income_entries;
drop view public.booking_summaries;

alter table public.payments add column discount_cents bigint not null default 0;
update public.payments set discount_cents = covered_cents - collected_cents;
alter table public.payments drop column collected_cents, drop column discount_percent;
alter table public.payments
  add column collected_cents bigint generated always as (covered_cents - discount_cents) stored,
  add constraint payments_discount_range check (discount_cents between 0 and covered_cents);

-- Igual que antes, más la comisión de la reserva al final.
create view public.booking_summaries with (security_invoker = true) as
select
  b.id,
  b.departure_id,
  d.activity_id,
  a.name as activity_name,
  d.date,
  d.start_time,
  b.holder_name,
  b.holder_phone,
  b.holder_email,
  b.passengers,
  b.unit_price_cents,
  b.notes,
  b.status,
  case when b.status = 'pending' and b.hold_expires_at <= now() then 'expired' else b.status end as effective_status,
  private.booking_occupies(b.status, b.hold_expires_at) as occupies,
  t.total_cents,
  p.covered_cents,
  p.collected_cents,
  t.total_cents - p.covered_cents as balance_cents,
  private.deposit_cents(t.total_cents) as deposit_cents,
  case
    when p.covered_cents >= t.total_cents then 'paid'
    when p.covered_cents >= private.deposit_cents(t.total_cents) then 'deposit_covered'
    when p.covered_cents > 0 then 'deposit_partial'
    else 'unpaid'
  end as payment_status,
  b.hold_expires_at,
  b.cancelled_at,
  b.cancel_reason,
  b.created_at,
  b.created_by,
  b.promoter_id,
  pr.full_name as promoter_name,
  b.commission_cents,
  b.commission_on,
  b.promoter_payment_id is not null as commission_settled
from public.bookings b
join public.departures d on d.id = b.departure_id
join public.activities a on a.id = d.activity_id
left join public.promoters pr on pr.id = b.promoter_id
cross join lateral (
  select b.passengers * b.unit_price_cents
    + coalesce((select sum(e.quantity * e.unit_price_cents) from public.booking_extras e where e.booking_id = b.id), 0)::bigint
    as total_cents
) t
cross join lateral (
  select coalesce(sum(pa.covered_cents), 0)::bigint as covered_cents, coalesce(sum(pa.collected_cents), 0)::bigint as collected_cents
  from public.payments pa
  where pa.booking_id = b.id and pa.voided_at is null
) p;
grant select on public.booking_summaries to authenticated;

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
  p.covered_cents,
  p.discount_cents,
  p.collected_cents,
  p.voided_at is not null as voided,
  p.void_reason,
  p.account_id
from public.payments p
join public.bookings b on b.id = p.booking_id
join public.departures d on d.id = b.departure_id
join public.activities a on a.id = d.activity_id
left join public.accounts ac on ac.id = p.account_id;

-- ─── C (funciones). Comisión de la reserva ────────────────────────────────────────────────────────────
-- Calcula y congela la comisión con la regla del folletero en este momento. Quien llama ya bloqueó la reserva.
-- Porcentaje: sobre la actividad (personas × precio congelado), sin adicionales y antes del descuento.
create function private.set_commission(p_booking_id bigint, p_promoter_id bigint, p_on date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mode text;
  v_value bigint;
begin
  select commission_mode, commission_value into v_mode, v_value
  from public.promoters where id = p_promoter_id and active;
  if not found then raise exception 'promoter_inactive'; end if;

  update public.bookings
  set promoter_id = p_promoter_id,
    commission_cents = case
      when v_mode = 'fixed' then v_value
      else (passengers * unit_price_cents * v_value + 50) / 100
    end,
    commission_on = p_on
  where id = p_booking_id;
end;
$$;
revoke execute on function private.set_commission(bigint, bigint, date) from public;

drop function public.register_payment(bigint, date, text, bigint, bigint, integer, text, text);

create function public.register_payment(
  p_booking_id bigint,
  p_paid_on date,
  p_method text,
  p_account_id bigint,
  p_covered_cents bigint,
  p_discount_cents bigint,
  p_receipt_path text,
  p_notes text,
  p_promoter_id bigint default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_departure_id bigint;
  v_status text;
  v_promoter_id bigint;
  v_balance bigint;
  v_payment_id bigint;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  select departure_id into v_departure_id from public.bookings where id = p_booking_id;
  if not found then raise exception 'booking_cancelled'; end if;

  -- Orden fijo de candados: salida, después reserva. Dos pagos a la vez no pueden pasarse del saldo.
  perform 1 from public.departures where id = v_departure_id for update;
  select status, promoter_id into v_status, v_promoter_id from public.bookings where id = p_booking_id for update;
  if v_status = 'cancelled' then raise exception 'booking_cancelled'; end if;

  if p_paid_on > (now() at time zone 'America/Argentina/Buenos_Aires')::date then
    raise exception 'future_payment_date';
  end if;

  if (p_method = 'transfer' and p_account_id is null)
    or (p_method = 'cash' and p_account_id is not null)
    or (p_account_id is not null and not exists (select 1 from public.accounts where id = p_account_id and active))
  then
    raise exception 'account_required';
  end if;

  if coalesce(p_discount_cents, 0) not between 0 and p_covered_cents then raise exception 'invalid_discount'; end if;

  select balance_cents into v_balance from public.booking_summaries where id = p_booking_id;
  if p_covered_cents > v_balance then
    raise exception 'exceeds_balance' using detail = jsonb_build_object('balance', v_balance)::text;
  end if;

  insert into public.payments (
    booking_id, paid_on, method, account_id, covered_cents, discount_cents, receipt_path, notes
  ) values (
    p_booking_id, p_paid_on, p_method, p_account_id, p_covered_cents, coalesce(p_discount_cents, 0),
    p_receipt_path, p_notes
  )
  returning id into v_payment_id;

  -- La comisión nace entera con el primer pago que la marca, en la misma transacción.
  if p_promoter_id is not null then
    if v_promoter_id is not null then raise exception 'commission_already_set'; end if;
    perform private.set_commission(p_booking_id, p_promoter_id, p_paid_on);
  end if;

  return v_payment_id;
end;
$$;

-- Corrige la comisión de una reserva mientras no esté liquidada: la pone, la cambia (recalculada, con fecha
-- de hoy) o la quita (p_promoter_id null). Para ponerla, la reserva tiene que tener algún pago vigente.
create function public.set_booking_commission(p_booking_id bigint, p_promoter_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_settled bigint;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  select promoter_payment_id into v_settled from public.bookings where id = p_booking_id for update;
  if not found then raise exception 'invalid_transition'; end if;
  if v_settled is not null then raise exception 'commission_settled'; end if;

  if p_promoter_id is null then
    update public.bookings set promoter_id = null, commission_cents = null, commission_on = null where id = p_booking_id;
    return;
  end if;

  if not exists (select 1 from public.payments where booking_id = p_booking_id and voided_at is null) then
    raise exception 'commission_needs_payment';
  end if;

  perform private.set_commission(
    p_booking_id, p_promoter_id, (now() at time zone 'America/Argentina/Buenos_Aires')::date
  );
end;
$$;

-- ─── C (liquidación). Espejo de pay_guide / void_guide_payment ────────────────────────────────────────
-- Paga todas las comisiones pendientes hasta la fecha, sin mirar el estado de la reserva.
create function public.pay_promoter(
  p_promoter_id bigint,
  p_period_to date,
  p_paid_on date,
  p_method text,
  p_expected_cents bigint,
  p_notes text
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_account text;
  v_amount bigint;
  v_ids bigint[];
  v_payment_id bigint;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if p_paid_on > (now() at time zone 'America/Argentina/Buenos_Aires')::date then raise exception 'future_payment_date'; end if;

  -- Candado sobre el folletero: una comisión nueva (su FK toma key share) espera a que termine el pago.
  select payout_account into v_account from public.promoters where id = p_promoter_id for update;
  if not found then raise exception 'nothing_to_pay'; end if;

  select coalesce(array_agg(id), '{}'), coalesce(sum(commission_cents), 0) into v_ids, v_amount
  from (
    select id, commission_cents from public.bookings
    where promoter_id = p_promoter_id and promoter_payment_id is null and commission_on <= p_period_to
    for update
  ) pending;

  if v_amount = 0 then raise exception 'nothing_to_pay'; end if;
  if v_amount <> p_expected_cents then
    raise exception 'amount_changed' using detail = jsonb_build_object('amount', v_amount)::text;
  end if;

  insert into public.promoter_payments (promoter_id, period_to, paid_on, method, amount_cents, notes, payout_account)
  values (
    p_promoter_id, p_period_to, p_paid_on, p_method, v_amount, p_notes,
    case when p_method = 'transfer' then v_account end
  )
  returning id into v_payment_id;

  update public.bookings set promoter_payment_id = v_payment_id where id = any (v_ids);

  return v_payment_id;
end;
$$;

create function public.void_promoter_payment(p_payment_id bigint, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_voided_at timestamptz;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  select voided_at into v_voided_at from public.promoter_payments where id = p_payment_id for update;
  if not found or v_voided_at is not null then raise exception 'payment_already_voided'; end if;

  update public.promoter_payments
  set voided_at = now(), voided_by = auth.uid(), void_reason = btrim(p_reason)
  where id = p_payment_id;

  -- Sus comisiones vuelven a estar pendientes; el pago anulado conserva su monto.
  update public.bookings set promoter_payment_id = null where promoter_payment_id = p_payment_id;
end;
$$;

-- Lo pendiente de cada folletero hasta la fecha: activos, o con algo pendiente, o con un pago de los últimos
-- 90 días. Sin nombre del titular. Tipo PromoterSettlement[].
create function public.promoter_settlement(p_until date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'promoterId', pr.id,
      'promoterName', pr.full_name,
      'active', pr.active,
      'payoutAccount', pr.payout_account,
      'commissionMode', pr.commission_mode,
      'commissionValue', pr.commission_value,
      'pendingCents', coalesce(x.pending, 0),
      'bookings', coalesce(x.n, 0),
      'lines', coalesce((
        select jsonb_agg(jsonb_build_object(
          'bookingId', l.id, 'commissionOn', l.commission_on, 'activityId', l.activity_id,
          'activityName', l.name, 'date', l.date, 'commissionCents', l.commission_cents
        ) order by l.commission_on, l.id)
        from (
          select b.id, b.commission_on, d.activity_id, a.name, d.date, b.commission_cents
          from public.bookings b
          join public.departures d on d.id = b.departure_id
          join public.activities a on a.id = d.activity_id
          where b.promoter_id = pr.id and b.promoter_payment_id is null and b.commission_on <= p_until
          order by b.commission_on, b.id
          limit 200
        ) l
      ), '[]'::jsonb),
      'lastPaidOn', (select max(p.paid_on) from public.promoter_payments p where p.promoter_id = pr.id and p.voided_at is null)
    ) order by pr.full_name)
    from public.promoters pr
    left join lateral (
      select sum(b.commission_cents)::bigint as pending, count(*)::integer as n
      from public.bookings b
      where b.promoter_id = pr.id and b.promoter_payment_id is null and b.commission_on <= p_until
    ) x on true
    where pr.active or x.n > 0 or exists (
      select 1 from public.promoter_payments p
      where p.promoter_id = pr.id and p.voided_at is null
        and p.paid_on >= (now() at time zone 'America/Argentina/Buenos_Aires')::date - 90
    )
  ), '[]'::jsonb);
end;
$$;

create function public.promoter_settlement_totals(p_until date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  return (
    select jsonb_build_object(
      'pendingCents', coalesce(sum(b.commission_cents), 0),
      'bookings', count(*)::integer,
      'promotersOwed', count(distinct b.promoter_id) filter (where b.commission_cents > 0)
    )
    from public.bookings b
    where b.promoter_id is not null and b.promoter_payment_id is null and b.commission_on <= p_until
  );
end;
$$;

-- ─── D. Balance ───────────────────────────────────────────────────────────────────────────────────────
alter table public.expenses drop constraint expenses_category_check;
alter table public.expenses add constraint expenses_category_check check (
  category in ('sueldos', 'comisiones', 'termas', 'comida', 'alquiler', 'transporte', 'nafta', 'servicios', 'otros')
);

-- Única definición de "egreso": lo cargado a mano + pagos a guías + pagos a folleteros.
-- Un pago vigente da un renglón por actividad; uno anulado, un solo renglón sin actividad.
drop view private.expense_entries;
create view private.expense_entries with (security_invoker = true) as
select
  'expense'::text as source,
  e.id as source_id,
  e.spent_on as entry_date,
  e.category,
  e.detail,
  null::text as payee_name,
  null::text as payee_account,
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
  'guide_payment', gp.id, gp.paid_on, 'sueldos', null, g.full_name, gp.payout_account,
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
  'guide_payment', gp.id, gp.paid_on, 'sueldos', null, g.full_name, gp.payout_account,
  null, null, gp.amount_cents, true, gp.void_reason, u.full_name
from public.guide_payments gp
join public.guides g on g.id = gp.guide_id
left join public.app_users u on u.id = gp.created_by
where gp.voided_at is not null
union all
select
  'promoter_payment', pp.id, pp.paid_on, 'comisiones', null, pr.full_name, pp.payout_account,
  c.activity_id, a.name, c.amount_cents, false, null, u.full_name
from public.promoter_payments pp
join public.promoters pr on pr.id = pp.promoter_id
join lateral (
  select d.activity_id, sum(b.commission_cents)::bigint as amount_cents
  from public.bookings b
  join public.departures d on d.id = b.departure_id
  where b.promoter_payment_id = pp.id
  group by d.activity_id
) c on c.amount_cents > 0
join public.activities a on a.id = c.activity_id
left join public.app_users u on u.id = pp.created_by
where pp.voided_at is null
union all
select
  'promoter_payment', pp.id, pp.paid_on, 'comisiones', null, pr.full_name, pp.payout_account,
  null, null, pp.amount_cents, true, pp.void_reason, u.full_name
from public.promoter_payments pp
join public.promoters pr on pr.id = pp.promoter_id
left join public.app_users u on u.id = pp.created_by
where pp.voided_at is not null;

-- Tabla de ingresos: ahora con lo cubierto y el descuento en pesos. Misma firma. Tipo IncomeList.
create or replace function public.income_list(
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
          'method', p.method, 'accountLabel', p.account_label, 'coveredCents', p.covered_cents,
          'discountCents', p.discount_cents, 'collectedCents', p.collected_cents, 'voided', p.voided,
          'voidReason', p.void_reason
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

-- Tabla de egresos: a quién se le pagó y a qué cuenta. Misma firma. Tipo ExpenseList.
create or replace function public.expense_list(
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
          'detail', p.detail, 'payeeName', p.payee_name, 'payeeAccount', p.payee_account,
          'activityId', p.activity_id, 'activityName', p.activity_name, 'amountCents', p.amount_cents,
          'voided', p.voided, 'voidReason', p.void_reason, 'createdByName', p.created_by_name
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

-- Igual que antes, pero "por pagar" suma guías y folleteros. Misma firma: conserva los grants.
create or replace function public.finance_summary(p_from date, p_to date, p_activity_id bigint default null)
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
    -- Por pagar: bajadas trabajadas y comisiones nacidas en el período, todavía sin pagar.
    pg as (
      select gc.work_date as entry_date, gc.subtotal_cents as cents, 'guide'::text as kind
      from public.guide_counts gc
      where gc.guide_payment_id is null and gc.work_date between p_from and p_to
        and (p_activity_id is null or gc.activity_id = p_activity_id)
      union all
      select b.commission_on, b.commission_cents, 'promoter'
      from public.bookings b
      join public.departures d on d.id = b.departure_id
      where b.promoter_id is not null and b.promoter_payment_id is null and b.commission_on between p_from and p_to
        and (p_activity_id is null or d.activity_id = p_activity_id)
    ),
    t as (
      select
        coalesce(sum(income), 0)::bigint as income,
        coalesce(sum(expense), 0)::bigint as expense,
        (select coalesce(sum(cents) filter (where kind = 'guide'), 0)::bigint from pg) as pending_guide,
        (select coalesce(sum(cents) filter (where kind = 'promoter'), 0)::bigint from pg) as pending_promoter,
        (select coalesce(sum(cents), 0)::bigint from pg) as pending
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
      'pendingGuideCents', t.pending_guide,
      'pendingPromoterCents', t.pending_promoter,
      'pendingCents', t.pending,
      -- Parte de lo que entró que se llevaría lo por pagar, con tope en lo que quedó: salió + por pagar <= 100.
      'pendingPercent', case when t.income > 0 then least(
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
          'pendingCents', coalesce((
            select sum(pg.cents)::bigint from pg where date_trunc(v_unit, pg.entry_date::timestamp) = g.start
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

-- ─── Permisos de las RPC nuevas ───────────────────────────────────────────────────────────────────────
revoke execute on function public.register_payment(bigint, date, text, bigint, bigint, bigint, text, text, bigint) from public, anon;
revoke execute on function public.set_booking_commission(bigint, bigint) from public, anon;
revoke execute on function public.pay_promoter(bigint, date, date, text, bigint, text) from public, anon;
revoke execute on function public.void_promoter_payment(bigint, text) from public, anon;
revoke execute on function public.promoter_settlement(date) from public, anon;
revoke execute on function public.promoter_settlement_totals(date) from public, anon;
grant execute on function public.register_payment(bigint, date, text, bigint, bigint, bigint, text, text, bigint) to authenticated;
grant execute on function public.set_booking_commission(bigint, bigint) to authenticated;
grant execute on function public.pay_promoter(bigint, date, date, text, bigint, text) to authenticated;
grant execute on function public.void_promoter_payment(bigint, text) to authenticated;
grant execute on function public.promoter_settlement(date) to authenticated;
grant execute on function public.promoter_settlement_totals(date) to authenticated;
