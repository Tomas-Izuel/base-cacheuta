-- M3 · Salidas y reservas (entrega 1, R2). Ver 00-architecture.md 7.4, 7.5 y 7.6.
-- Lectura solo para admin; toda escritura pasa por las RPC de abajo (SECURITY DEFINER + is_admin()).

create table public.departures (
  id bigint generated always as identity primary key,
  activity_id bigint not null references public.activities (id),
  date date not null,
  -- Hora de pared argentina: una salida no es un instante UTC.
  start_time time not null,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id),
  constraint departures_unique unique (activity_id, date, start_time)
);
create index departures_date_idx on public.departures (date);

create table public.bookings (
  id bigint generated always as identity primary key,
  departure_id bigint not null references public.departures (id),
  holder_name text not null check (length(btrim(holder_name)) between 1 and 120),
  holder_phone text not null check (holder_phone ~ '^\+?[0-9]{8,15}$'),
  holder_email text check (holder_email = lower(btrim(holder_email)) and holder_email like '%_@_%'),
  passengers integer not null check (passengers > 0),
  -- Precio por persona congelado al crear: cambiar la lista no toca reservas existentes.
  unit_price_cents bigint not null check (unit_price_cents >= 0),
  status text not null check (status in ('pending', 'confirmed', 'done', 'cancelled', 'no_show')),
  hold_expires_at timestamptz,
  notes text check (length(notes) <= 500),
  cancelled_at timestamptz,
  cancelled_by uuid references public.app_users (id),
  cancel_reason text check (length(cancel_reason) <= 300),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id),
  constraint bookings_pending_hold check (status <> 'pending' or hold_expires_at is not null),
  constraint bookings_cancelled_at check (status <> 'cancelled' or cancelled_at is not null)
);
create index bookings_departure_id_idx on public.bookings (departure_id);

create table public.booking_extras (
  booking_id bigint not null references public.bookings (id),
  extra_id bigint not null references public.extras (id),
  quantity integer not null check (quantity > 0),
  unit_price_cents bigint not null check (unit_price_cents >= 0),
  primary key (booking_id, extra_id)
);
create index booking_extras_extra_id_idx on public.booking_extras (extra_id);

alter table public.departures enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_extras enable row level security;

create policy departures_admin_read on public.departures for select to authenticated using ((select private.is_admin()));
create policy bookings_admin_read on public.bookings for select to authenticated using ((select private.is_admin()));
create policy booking_extras_admin_read on public.booking_extras for select to authenticated using ((select private.is_admin()));

grant select on public.departures, public.bookings, public.booking_extras to authenticated;

-- Única definición de "ocupa cupo": confirmada, realizada, no se presentó, o pendiente con retención vigente.
create function private.booking_occupies(p_status text, p_hold_expires_at timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_status in ('confirmed', 'done', 'no_show') or (p_status = 'pending' and p_hold_expires_at > now());
$$;

-- Seña: 30% del total, redondeada al centavo con la mitad hacia arriba (espejo en src/lib/money.ts).
create function private.deposit_cents(p_total_cents bigint)
returns bigint
language sql
immutable
set search_path = ''
as $$
  select (p_total_cents * 30 + 50) / 100;
$$;

revoke execute on function private.booking_occupies(text, timestamptz) from public, anon;
revoke execute on function private.deposit_cents(bigint) from public, anon;
grant execute on function private.booking_occupies(text, timestamptz) to authenticated;
grant execute on function private.deposit_cents(bigint) to authenticated;

-- La reserva con sus totales. En M3 todavía no hay pagos: cubierto y cobrado valen 0; M4 la reemplaza.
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
  0::bigint as covered_cents,
  0::bigint as collected_cents,
  t.total_cents as balance_cents,
  private.deposit_cents(t.total_cents) as deposit_cents,
  case when t.total_cents = 0 then 'paid' else 'unpaid' end as payment_status,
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
) t;

grant select on public.booking_summaries to authenticated;

-- Crea la salida si no existe (con la primera reserva), chequea cupo con candado y crea la reserva confirmada.
create function public.create_booking(
  p_activity_id bigint,
  p_date date,
  p_start_time time,
  p_holder_name text,
  p_holder_phone text,
  p_holder_email text,
  p_passengers integer,
  p_extras jsonb,
  p_notes text,
  p_force boolean default false
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_activity public.activities;
  v_departure_id bigint;
  v_occupied integer;
  v_booking_id bigint;
  v_extras jsonb := coalesce(p_extras, '[]'::jsonb);
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  select * into v_activity from public.activities where id = p_activity_id;
  if not found or not v_activity.active then raise exception 'activity_inactive'; end if;

  -- Cada adicional activo, una sola vez, con cantidad entre 1 y los pasajeros.
  if exists (
    select 1
    from jsonb_to_recordset(v_extras) as x (extra_id bigint, quantity integer)
    left join public.extras e on e.id = x.extra_id and e.active
    where e.id is null or x.quantity is null or x.quantity < 1 or x.quantity > p_passengers
  ) or (
    select count(*) <> count(distinct x.extra_id) from jsonb_to_recordset(v_extras) as x (extra_id bigint)
  ) then
    raise exception 'invalid_extra';
  end if;

  insert into public.departures (activity_id, date, start_time)
  values (p_activity_id, p_date, p_start_time)
  on conflict (activity_id, date, start_time) do nothing;

  -- Candado sobre la salida antes de contar: dos cargas simultáneas no pueden pasarse del cupo.
  select id into v_departure_id
  from public.departures
  where activity_id = p_activity_id and date = p_date and start_time = p_start_time
  for update;

  select coalesce(sum(passengers), 0) into v_occupied
  from public.bookings
  where departure_id = v_departure_id and private.booking_occupies(status, hold_expires_at);

  if v_occupied + p_passengers > v_activity.capacity and not p_force then
    raise exception 'capacity_exceeded' using detail = jsonb_build_object(
      'capacity', v_activity.capacity, 'occupied', v_occupied, 'requested', p_passengers
    )::text;
  end if;

  insert into public.bookings (
    departure_id, holder_name, holder_phone, holder_email, passengers, unit_price_cents, status, notes
  ) values (
    v_departure_id, p_holder_name, p_holder_phone, p_holder_email, p_passengers, v_activity.price_cents,
    'confirmed', p_notes
  )
  returning id into v_booking_id;

  insert into public.booking_extras (booking_id, extra_id, quantity, unit_price_cents)
  select v_booking_id, x.extra_id, x.quantity, e.price_cents
  from jsonb_to_recordset(v_extras) as x (extra_id bigint, quantity integer)
  join public.extras e on e.id = x.extra_id;

  return v_booking_id;
end;
$$;

-- Único camino de escritura del estado. Transiciones de 7.5; vuelve a chequear cupo cuando la reserva
-- recupera lugar (pendiente vencida o cancelada → confirmada).
create function public.set_booking_status(
  p_booking_id bigint,
  p_status text,
  p_reason text default null,
  p_force boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_departure_id bigint;
  v_booking public.bookings;
  v_capacity integer;
  v_occupied integer;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  select departure_id into v_departure_id from public.bookings where id = p_booking_id;
  if not found then raise exception 'invalid_transition'; end if;

  -- Orden fijo de candados: salida, después reserva.
  perform 1 from public.departures where id = v_departure_id for update;
  select * into v_booking from public.bookings where id = p_booking_id for update;

  if not (
    (v_booking.status = 'pending' and p_status in ('confirmed', 'cancelled'))
    or (v_booking.status = 'confirmed' and p_status in ('done', 'no_show', 'cancelled'))
    or (v_booking.status in ('done', 'no_show') and p_status = 'confirmed')
    or (v_booking.status = 'cancelled' and p_status = 'confirmed')
  ) then
    raise exception 'invalid_transition';
  end if;

  if p_status = 'confirmed'
    and not private.booking_occupies(v_booking.status, v_booking.hold_expires_at)
    and not p_force
  then
    select a.capacity into v_capacity
    from public.departures d join public.activities a on a.id = d.activity_id
    where d.id = v_departure_id;

    select coalesce(sum(passengers), 0) into v_occupied
    from public.bookings
    where departure_id = v_departure_id and id <> p_booking_id and private.booking_occupies(status, hold_expires_at);

    if v_occupied + v_booking.passengers > v_capacity then
      raise exception 'capacity_exceeded' using detail = jsonb_build_object(
        'capacity', v_capacity, 'occupied', v_occupied, 'requested', v_booking.passengers
      )::text;
    end if;
  end if;

  update public.bookings set
    status = p_status,
    cancelled_at = case when p_status = 'cancelled' then now() end,
    cancelled_by = case when p_status = 'cancelled' then auth.uid() end,
    cancel_reason = case when p_status = 'cancelled' then nullif(btrim(p_reason), '') end
  where id = p_booking_id;
end;
$$;

-- Vista del día: horarios de la plantilla de la temporada (actividades activas) unidos a las salidas
-- que ya existen ese día. Devuelve el tipo DaySchedule de src/models/types.ts.
create function public.day_schedule(p_date date)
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
          'paymentMethods', '[]'::jsonb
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

-- Calendario: por día y actividad, pasajeros que ocupan y cantidad de reservas. Tipo CalendarDay[].
create function public.calendar_range(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if p_to < p_from or p_to - p_from > 61 then raise exception 'invalid_range'; end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object('date', g.date, 'activities', g.activities) order by g.date)
    from (
      select per.date, jsonb_agg(jsonb_build_object(
        'activityId', per.activity_id, 'activityName', per.name,
        'occupied', per.occupied, 'bookings', per.bookings
      ) order by per.name) as activities
      from (
        select d.date, a.id as activity_id, a.name, sum(b.passengers)::integer as occupied, count(*)::integer as bookings
        from public.departures d
        join public.activities a on a.id = d.activity_id
        join public.bookings b on b.departure_id = d.id
        where d.date between p_from and p_to and private.booking_occupies(b.status, b.hold_expires_at)
        group by d.date, a.id, a.name
      ) per
      group by per.date
    ) g
  ), '[]'::jsonb);
end;
$$;

revoke execute on function public.create_booking(bigint, date, time, text, text, text, integer, jsonb, text, boolean) from public, anon;
revoke execute on function public.set_booking_status(bigint, text, text, boolean) from public, anon;
revoke execute on function public.day_schedule(date) from public, anon;
revoke execute on function public.calendar_range(date, date) from public, anon;
grant execute on function public.create_booking(bigint, date, time, text, text, text, integer, jsonb, text, boolean) to authenticated;
grant execute on function public.set_booking_status(bigint, text, text, boolean) to authenticated;
grant execute on function public.day_schedule(date) to authenticated;
grant execute on function public.calendar_range(date, date) to authenticated;
