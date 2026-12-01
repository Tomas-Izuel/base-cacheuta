-- M4 · Pagos y comprobantes (entrega 1, R3). Ver 00-architecture.md 7.4, 7.6, 7.7 y 7.8.
-- Nada de plata se borra: un pago se anula con motivo. Escritura solo por RPC.

create table public.payments (
  id bigint generated always as identity primary key,
  booking_id bigint not null references public.bookings (id),
  paid_on date not null,
  method text not null check (method in ('transfer', 'cash', 'card')),
  account_id bigint references public.accounts (id),
  -- Cuánto baja el saldo. El ingreso es lo cobrado: lo cubierto menos el descuento.
  covered_cents bigint not null check (covered_cents > 0),
  discount_percent integer not null default 0 check (discount_percent between 0 and 100),
  collected_cents bigint generated always as (covered_cents - (covered_cents * discount_percent + 50) / 100) stored,
  -- Ruta generada en el servidor, sin nombre original ni datos de la persona.
  receipt_path text check (receipt_path ~ '^payments/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$'),
  notes text check (length(notes) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id),
  voided_at timestamptz,
  voided_by uuid references public.app_users (id),
  void_reason text,
  -- Transferencia exige cuenta destino; efectivo no tiene.
  constraint payments_account_by_method check (
    (method <> 'transfer' or account_id is not null) and (method <> 'cash' or account_id is null)
  ),
  constraint payments_void_together check (
    (voided_at is null) = (voided_by is null)
    and (voided_at is null) = (void_reason is null)
    and (void_reason is null or length(btrim(void_reason)) between 1 and 300)
  )
);
create index payments_booking_id_idx on public.payments (booking_id);
create index payments_account_id_idx on public.payments (account_id);

alter table public.payments enable row level security;
create policy payments_admin_read on public.payments for select to authenticated using ((select private.is_admin()));
grant select on public.payments to authenticated;

-- Comprobantes: admin sube y lee; nadie actualiza ni borra.
create policy receipts_admin_read on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and (select private.is_admin()));
create policy receipts_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and (select private.is_admin()));

-- Mismas columnas que en M3; ahora cubierto, cobrado, saldo y estado de pago salen de los pagos no anulados.
create or replace view public.booking_summaries with (security_invoker = true) as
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
  b.created_by
from public.bookings b
join public.departures d on d.id = b.departure_id
join public.activities a on a.id = d.activity_id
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

create function public.register_payment(
  p_booking_id bigint,
  p_paid_on date,
  p_method text,
  p_account_id bigint,
  p_covered_cents bigint,
  p_discount_percent integer,
  p_receipt_path text,
  p_notes text
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_departure_id bigint;
  v_status text;
  v_balance bigint;
  v_payment_id bigint;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  select departure_id into v_departure_id from public.bookings where id = p_booking_id;
  if not found then raise exception 'booking_cancelled'; end if;

  -- Orden fijo de candados: salida, después reserva. Dos pagos a la vez no pueden pasarse del saldo.
  perform 1 from public.departures where id = v_departure_id for update;
  select status into v_status from public.bookings where id = p_booking_id for update;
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

  select balance_cents into v_balance from public.booking_summaries where id = p_booking_id;
  if p_covered_cents > v_balance then
    raise exception 'exceeds_balance' using detail = jsonb_build_object('balance', v_balance)::text;
  end if;

  insert into public.payments (
    booking_id, paid_on, method, account_id, covered_cents, discount_percent, receipt_path, notes
  ) values (
    p_booking_id, p_paid_on, p_method, p_account_id, p_covered_cents, coalesce(p_discount_percent, 0),
    p_receipt_path, p_notes
  )
  returning id into v_payment_id;

  return v_payment_id;
end;
$$;

create function public.void_payment(p_payment_id bigint, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_voided_at timestamptz;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  select voided_at into v_voided_at from public.payments where id = p_payment_id for update;
  if not found or v_voided_at is not null then raise exception 'payment_already_voided'; end if;

  update public.payments
  set voided_at = now(), voided_by = auth.uid(), void_reason = btrim(p_reason)
  where id = p_payment_id;
end;
$$;

-- Igual que en M3, pero con los medios de pago reales de cada reserva.
create or replace function public.day_schedule(p_date date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  return jsonb_build_object('date', p_date, 'slots', coalesce((
    select jsonb_agg(jsonb_build_object(
      'activityId', a.id,
      'activityName', a.name,
      'startTime', to_char(k.start_time, 'HH24:MI'),
      'departureId', d.id,
      'capacity', a.capacity,
      'occupied', coalesce((
        select sum(s.passengers) from public.booking_summaries s where s.departure_id = d.id and s.occupies
      ), 0),
      'bookings', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', s.id,
          'holderName', s.holder_name,
          'holderPhone', s.holder_phone,
          'passengers', s.passengers,
          'effectiveStatus', s.effective_status,
          'paymentStatus', s.payment_status,
          'totalCents', s.total_cents,
          'balanceCents', s.balance_cents,
          'extras', coalesce((
            select jsonb_agg(e.name order by e.name)
            from public.booking_extras be join public.extras e on e.id = be.extra_id
            where be.booking_id = s.id
          ), '[]'::jsonb),
          'paymentMethods', coalesce((
            select jsonb_agg(distinct pa.method)
            from public.payments pa
            where pa.booking_id = s.id and pa.voided_at is null
          ), '[]'::jsonb)
        ) order by s.status = 'cancelled', s.created_at)
        from public.booking_summaries s
        where s.departure_id = d.id
      ), '[]'::jsonb)
    ) order by k.start_time, a.name)
    from (
      select ss.activity_id, ss.start_time
      from public.schedule_slots ss
      join public.seasons se on se.id = ss.season_id
      join public.activities sa on sa.id = ss.activity_id
      where p_date between se.starts_on and se.ends_on and sa.active
      union
      select dd.activity_id, dd.start_time from public.departures dd where dd.date = p_date
    ) k
    join public.activities a on a.id = k.activity_id
    left join public.departures d on d.activity_id = k.activity_id and d.date = p_date and d.start_time = k.start_time
  ), '[]'::jsonb));
end;
$$;

revoke execute on function public.register_payment(bigint, date, text, bigint, bigint, integer, text, text) from public, anon;
revoke execute on function public.void_payment(bigint, text) from public, anon;
grant execute on function public.register_payment(bigint, date, text, bigint, bigint, integer, text, text) to authenticated;
grant execute on function public.void_payment(bigint, text) to authenticated;
