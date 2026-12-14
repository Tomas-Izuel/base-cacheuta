-- Promos: packs de actividades y adicionales con un solo precio, reservas enlazadas en un pack, cobro por
-- pack y desempeño. Borrado de promos y actividades sin uso. Ver docs/pipelines/2026-12-14-promos/00-plan.md 6.1.

-- ─── A. Catálogo ──────────────────────────────────────────────────────────────────────────────────────

create table public.promos (
  id bigint generated always as identity primary key,
  name text not null check (length(btrim(name)) between 1 and 60),
  pricing text not null check (pricing in ('group', 'person')),
  -- Total del grupo (group) o precio por persona (person). Se reparte entre los renglones al reservar.
  price_cents bigint not null check (price_cents >= 0),
  max_passengers integer check (max_passengers between 1 and 999),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id),
  constraint promos_group_max check ((pricing = 'group') = (max_passengers is not null))
);
create unique index promos_name_key on public.promos (lower(btrim(name)));

-- Qué incluye la promo. Sin precio: el precio es uno solo, el de la promo.
create table public.promo_activities (
  promo_id bigint not null references public.promos (id) on delete cascade,
  activity_id bigint not null references public.activities (id) on delete restrict,
  primary key (promo_id, activity_id)
);
create index promo_activities_activity_id_idx on public.promo_activities (activity_id);

create table public.promo_extras (
  promo_id bigint not null references public.promos (id) on delete cascade,
  extra_id bigint not null references public.extras (id) on delete restrict,
  primary key (promo_id, extra_id)
);
create index promo_extras_extra_id_idx on public.promo_extras (extra_id);

alter table public.promos enable row level security;
alter table public.promo_activities enable row level security;
alter table public.promo_extras enable row level security;

create policy promos_admin on public.promos for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy promo_activities_admin_read on public.promo_activities for select to authenticated
  using ((select private.is_admin()));
create policy promo_extras_admin_read on public.promo_extras for select to authenticated
  using ((select private.is_admin()));

-- Se crea y edita solo por save_promo; directo, solo activar/desactivar y borrar (la FK decide si se puede).
grant select, delete on public.promos to authenticated;
grant update (active) on public.promos to authenticated;
grant select on public.promo_activities, public.promo_extras to authenticated;

-- Crea (p_id null) o reemplaza una promo con sus renglones, en una transacción. No toca `active`.
create function public.save_promo(
  p_id bigint,
  p_name text,
  p_pricing text,
  p_price_cents bigint,
  p_max_passengers integer,
  p_activity_ids bigint[],
  p_extra_ids bigint[]
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
  v_extra_ids bigint[] := coalesce(p_extra_ids, '{}');
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  -- Al menos una actividad; ids existentes y sin repetir (contar distintos existentes los cubre a los dos).
  if p_price_cents is null or p_price_cents < 0
    or coalesce(cardinality(p_activity_ids), 0) = 0
    or (select count(*) from public.activities where id = any (p_activity_ids)) <> cardinality(p_activity_ids)
    or (select count(*) from public.extras where id = any (v_extra_ids)) <> cardinality(v_extra_ids)
  then
    raise exception 'invalid_promo';
  end if;

  if p_id is null then
    insert into public.promos (name, pricing, price_cents, max_passengers)
    values (btrim(p_name), p_pricing, p_price_cents, case when p_pricing = 'group' then p_max_passengers end)
    returning id into v_id;
  else
    update public.promos set
      name = btrim(p_name),
      pricing = p_pricing,
      price_cents = p_price_cents,
      max_passengers = case when p_pricing = 'group' then p_max_passengers end
    where id = p_id
    returning id into v_id;
    if v_id is null then raise exception 'invalid_promo'; end if;

    delete from public.promo_activities where promo_id = v_id;
    delete from public.promo_extras where promo_id = v_id;
  end if;

  insert into public.promo_activities (promo_id, activity_id) select v_id, unnest(p_activity_ids);
  insert into public.promo_extras (promo_id, extra_id) select v_id, unnest(v_extra_ids);

  return v_id;
end;
$$;

-- ─── B. Borrado ───────────────────────────────────────────────────────────────────────────────────────
-- Se borra solo lo que nunca se usó: lo decide la FK (restrict), no un chequeo previo. Los horarios de
-- plantilla son configuración sin historia y se van con la actividad, como se van con su temporada.

alter table public.schedule_slots
  drop constraint schedule_slots_activity_id_fkey,
  add constraint schedule_slots_activity_id_fkey
    foreign key (activity_id) references public.activities (id) on delete cascade;
alter table public.departures
  drop constraint departures_activity_id_fkey,
  add constraint departures_activity_id_fkey
    foreign key (activity_id) references public.activities (id) on delete restrict;
alter table public.guide_counts
  drop constraint guide_counts_activity_id_fkey,
  add constraint guide_counts_activity_id_fkey
    foreign key (activity_id) references public.activities (id) on delete restrict;
alter table public.expenses
  drop constraint expenses_activity_id_fkey,
  add constraint expenses_activity_id_fkey
    foreign key (activity_id) references public.activities (id) on delete restrict;

grant delete on public.activities to authenticated;

-- ─── C. Reservas ──────────────────────────────────────────────────────────────────────────────────────

-- pack_id apunta a la reserva principal (la que sale primero), que se apunta a sí misma.
-- coalesce(pack_id, id) es la clave del pack para toda reserva: una común es un pack de una.
alter table public.bookings
  add column promo_id bigint references public.promos (id) on delete restrict,
  add column pack_id bigint references public.bookings (id),
  -- Lo que esa reserva habría costado a precio de lista ese día. Solo con promo.
  add column list_cents bigint check (list_cents >= 0),
  add constraint bookings_promo_together check (
    (promo_id is null) = (pack_id is null) and (promo_id is null) = (list_cents is null)
  );

-- Única definición del subtotal de la actividad: total de la reserva y base de la comisión en %.
alter table public.bookings
  add column activity_cents bigint generated always as (
    case when promo_id is not null then unit_price_cents else passengers * unit_price_cents end
  ) stored;

comment on column public.bookings.unit_price_cents is
  'Sin promo: precio de lista por persona. Con promo: la parte del precio de la promo para todo el grupo.';

create index bookings_pack_id_idx on public.bookings (pack_id) where pack_id is not null;
create index bookings_promo_id_idx on public.bookings (promo_id) where promo_id is not null;

alter table public.booking_extras add column from_promo boolean not null default false;

-- Igual que antes; el total sale de activity_cents, la comisión es la de la reserva principal del pack,
-- y al final las columnas de la promo.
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
  b.created_by,
  m.promoter_id,
  pr.full_name as promoter_name,
  m.commission_cents,
  m.commission_on,
  m.promoter_payment_id is not null as commission_settled,
  b.promo_id,
  po.name as promo_name,
  b.pack_id,
  b.activity_cents,
  b.list_cents
from public.bookings b
join public.departures d on d.id = b.departure_id
join public.activities a on a.id = d.activity_id
join public.bookings m on m.id = coalesce(b.pack_id, b.id)
left join public.promoters pr on pr.id = m.promoter_id
left join public.promos po on po.id = b.promo_id
cross join lateral (
  select b.activity_cents
    + coalesce((select sum(e.quantity * e.unit_price_cents) from public.booking_extras e where e.booking_id = b.id), 0)::bigint
    as total_cents
) t
cross join lateral (
  select coalesce(sum(pa.covered_cents), 0)::bigint as covered_cents, coalesce(sum(pa.collected_cents), 0)::bigint as collected_cents
  from public.payments pa
  where pa.booking_id = b.id and pa.voided_at is null
) p;

-- Alta con promo: una reserva confirmada por actividad, enlazadas en un pack. El precio de la promo se
-- reparte en proporción a la lista vigente (método acumulado en bigint: la suma da exacto). Devuelve el id
-- de la reserva principal. create_booking sigue siendo el alta sin promo.
create function public.create_promo_booking(
  p_promo_id bigint,
  p_date date,
  p_times jsonb,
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
  v_promo public.promos;
  v_times jsonb := coalesce(p_times, '[]'::jsonb);
  v_extras jsonb := coalesce(p_extras, '[]'::jsonb);
  v_amount bigint;     -- P: lo que se reparte
  v_weight bigint;     -- W: suma de pesos a lista
  v_divisor bigint;    -- W, o la cantidad de actividades si toda la lista está en 0
  v_main_id bigint;
  v_main_extras_list bigint;
  v_booking_id bigint;
  r record;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  select * into v_promo from public.promos where id = p_promo_id;
  if not found or not v_promo.active then raise exception 'promo_inactive'; end if;

  -- p_times trae exactamente las actividades de la promo, una vez cada una, con hora.
  if not exists (select 1 from public.promo_activities where promo_id = p_promo_id)
    or (select count(*) from jsonb_to_recordset(v_times) as t (activity_id bigint))
      <> (select count(*) from public.promo_activities where promo_id = p_promo_id)
    or (select count(distinct t.activity_id) from jsonb_to_recordset(v_times) as t (activity_id bigint))
      <> (select count(*) from jsonb_to_recordset(v_times) as t (activity_id bigint))
    or exists (
      select 1
      from jsonb_to_recordset(v_times) as t (activity_id bigint, start_time time)
      left join public.promo_activities pa on pa.promo_id = p_promo_id and pa.activity_id = t.activity_id
      where pa.activity_id is null or t.start_time is null
    )
  then
    raise exception 'promo_mismatch';
  end if;

  if exists (
    select 1 from public.promo_activities pa join public.activities a on a.id = pa.activity_id
    where pa.promo_id = p_promo_id and not a.active
  ) then
    raise exception 'activity_inactive';
  end if;

  if exists (
    select 1 from public.promo_extras pe join public.extras e on e.id = pe.extra_id
    where pe.promo_id = p_promo_id and not e.active
  ) then
    raise exception 'invalid_extra';
  end if;

  if v_promo.pricing = 'group' and p_passengers > v_promo.max_passengers then
    raise exception 'promo_passengers_exceeded' using detail = jsonb_build_object('max', v_promo.max_passengers)::text;
  end if;

  -- Sueltos: como create_booking, y ninguno puede ser de la promo.
  if exists (
    select 1
    from jsonb_to_recordset(v_extras) as x (extra_id bigint, quantity integer)
    left join public.extras e on e.id = x.extra_id and e.active
    left join public.promo_extras pe on pe.promo_id = p_promo_id and pe.extra_id = x.extra_id
    where e.id is null or pe.extra_id is not null or x.quantity is null or x.quantity < 1 or x.quantity > p_passengers
  ) or (
    select count(*) <> count(distinct x.extra_id) from jsonb_to_recordset(v_extras) as x (extra_id bigint)
  ) then
    raise exception 'invalid_extra';
  end if;

  insert into public.departures (activity_id, date, start_time)
  select t.activity_id, p_date, t.start_time from jsonb_to_recordset(v_times) as t (activity_id bigint, start_time time)
  on conflict (activity_id, date, start_time) do nothing;

  -- Orden fijo de candados: salidas por id. Dos cargas simultáneas no pueden pasarse del cupo.
  perform 1
  from public.departures d
  join jsonb_to_recordset(v_times) as t (activity_id bigint, start_time time)
    on d.activity_id = t.activity_id and d.start_time = t.start_time
  where d.date = p_date
  order by d.id
  for update of d;

  if not p_force then
    select a.id as activity_id, a.capacity, to_char(d.start_time, 'HH24:MI') as start_time, o.occupied into r
    from jsonb_to_recordset(v_times) as t (activity_id bigint, start_time time)
    join public.departures d on d.activity_id = t.activity_id and d.date = p_date and d.start_time = t.start_time
    join public.activities a on a.id = d.activity_id
    cross join lateral (
      select coalesce(sum(b.passengers), 0)::integer as occupied
      from public.bookings b
      where b.departure_id = d.id and private.booking_occupies(b.status, b.hold_expires_at)
    ) o
    where o.occupied + p_passengers > a.capacity
    order by d.start_time, a.id
    limit 1;

    if found then
      raise exception 'capacity_exceeded' using detail = jsonb_build_object(
        'capacity', r.capacity, 'occupied', r.occupied, 'requested', p_passengers,
        'activityId', r.activity_id, 'startTime', r.start_time
      )::text;
    end if;
  end if;

  v_amount := case when v_promo.pricing = 'person' then v_promo.price_cents * p_passengers else v_promo.price_cents end;

  select coalesce(sum(p_passengers * x.price_cents), 0) into v_weight
  from (
    select a.price_cents from public.promo_activities pa join public.activities a on a.id = pa.activity_id
    where pa.promo_id = p_promo_id
    union all
    select e.price_cents from public.promo_extras pe join public.extras e on e.id = pe.extra_id
    where pe.promo_id = p_promo_id
  ) x;
  v_divisor := case
    when v_weight > 0 then v_weight
    else (select count(*) from public.promo_activities where promo_id = p_promo_id)
  end;

  -- Lo que la principal suma a lista además de su actividad: adicionales de la promo y sueltos.
  select
    coalesce((
      select sum(p_passengers * e.price_cents)
      from public.promo_extras pe join public.extras e on e.id = pe.extra_id
      where pe.promo_id = p_promo_id
    ), 0)
    + coalesce((
      select sum(x.quantity * e.price_cents)
      from jsonb_to_recordset(v_extras) as x (extra_id bigint, quantity integer)
      join public.extras e on e.id = x.extra_id
    ), 0)
  into v_main_extras_list;

  -- Renglones en orden fijo: actividades por hora (empate: id), después adicionales de la promo por id.
  -- parte_i = ⌊P·acum_i/W⌋ − ⌊P·acum_(i−1)/W⌋. Con toda la lista en 0: peso 1 por actividad, 0 por adicional.
  -- shortcut: P·acum en bigint desborda con grupos enormes (≈250 personas a $ 100.000) y la reserva falla sin
  -- guardar nada; pasar a numeric con div() si alguna vez hace falta.
  for r in
    with lines as (
      select 0 as kind, a.id as ref_id, d.id as departure_id, d.start_time, a.price_cents as list_unit
      from jsonb_to_recordset(v_times) as t (activity_id bigint, start_time time)
      join public.activities a on a.id = t.activity_id
      join public.departures d on d.activity_id = a.id and d.date = p_date and d.start_time = t.start_time
      union all
      select 1, e.id, null, null, e.price_cents
      from public.promo_extras pe join public.extras e on e.id = pe.extra_id
      where pe.promo_id = p_promo_id
    ), weighted as (
      select lines.*,
        case when v_weight > 0 then p_passengers * list_unit else (kind = 0)::integer end::bigint as weight
      from lines
    )
    select weighted.*,
      v_amount * (sum(weight) over w)::bigint / v_divisor - v_amount * ((sum(weight) over w)::bigint - weight) / v_divisor as share
    from weighted
    window w as (order by kind, start_time, ref_id rows between unbounded preceding and current row)
    order by kind, start_time, ref_id
  loop
    if r.kind = 0 then
      v_booking_id := nextval(pg_get_serial_sequence('public.bookings', 'id'));
      v_main_id := coalesce(v_main_id, v_booking_id);

      insert into public.bookings (
        id, departure_id, holder_name, holder_phone, holder_email, passengers, unit_price_cents, status, notes,
        promo_id, pack_id, list_cents
      ) overriding system value values (
        v_booking_id, r.departure_id, p_holder_name, p_holder_phone, p_holder_email, p_passengers, r.share,
        'confirmed', p_notes, p_promo_id, v_main_id,
        p_passengers * r.list_unit + case when v_booking_id = v_main_id then v_main_extras_list else 0 end
      );
    else
      insert into public.booking_extras (booking_id, extra_id, quantity, unit_price_cents, from_promo)
      values (v_main_id, r.ref_id, 1, r.share, true);
    end if;
  end loop;

  insert into public.booking_extras (booking_id, extra_id, quantity, unit_price_cents)
  select v_main_id, x.extra_id, x.quantity, e.price_cents
  from jsonb_to_recordset(v_extras) as x (extra_id bigint, quantity integer)
  join public.extras e on e.id = x.extra_id;

  return v_main_id;
end;
$$;

-- Cancela las reservas del pack que estén por verificar o confirmadas. Mismo orden de candados que el
-- cobro (salidas por id, después reservas por id) antes de pasar por set_booking_status.
create function public.cancel_pack(p_booking_id bigint, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key bigint;
  r record;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  select coalesce(pack_id, id) into v_key from public.bookings where id = p_booking_id;
  if not found then raise exception 'invalid_transition'; end if;

  perform 1 from public.departures
  where id in (select departure_id from public.bookings where id = v_key or pack_id = v_key)
  order by id
  for update;
  perform 1 from public.bookings where id = v_key or pack_id = v_key order by id for update;

  for r in
    select id from public.bookings
    where (id = v_key or pack_id = v_key) and status in ('pending', 'confirmed')
    order by id
  loop
    perform public.set_booking_status(r.id, 'cancelled', p_reason);
  end loop;
end;
$$;

-- El pack de una reserva con promo (tipo BookingPack), null sin promo. Las sumas no cuentan las canceladas;
-- la lista de reservas las trae a todas.
create function public.booking_pack(p_booking_id bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_key bigint;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  select pack_id into v_key from public.bookings where id = p_booking_id;
  if v_key is null then return null; end if;

  return (
    select jsonb_build_object(
      'promoId', po.id,
      'promoName', po.name,
      'totalCents', coalesce(sum(s.total_cents) filter (where s.status <> 'cancelled'), 0),
      'coveredCents', coalesce(sum(s.covered_cents) filter (where s.status <> 'cancelled'), 0),
      'collectedCents', coalesce(sum(s.collected_cents) filter (where s.status <> 'cancelled'), 0),
      'balanceCents', coalesce(sum(s.balance_cents) filter (where s.status <> 'cancelled'), 0),
      'depositCents', coalesce(sum(s.deposit_cents) filter (where s.status <> 'cancelled'), 0),
      -- La seña es por reserva: lo que falta se suma reserva por reserva, no se resta sobre el total.
      'depositOwedCents', coalesce(sum(greatest(s.deposit_cents - s.covered_cents, 0)) filter (where s.status <> 'cancelled'), 0),
      'listCents', coalesce(sum(s.list_cents) filter (where s.status <> 'cancelled'), 0),
      'bookings', jsonb_agg(jsonb_build_object(
        'id', s.id,
        'activityId', s.activity_id,
        'activityName', s.activity_name,
        'date', s.date,
        'startTime', to_char(s.start_time, 'HH24:MI'),
        'effectiveStatus', s.effective_status,
        'totalCents', s.total_cents,
        'balanceCents', s.balance_cents
      ) order by s.date, s.start_time, s.id)
    )
    from public.booking_summaries s
    join public.promos po on po.id = s.promo_id
    where s.pack_id = v_key
    group by po.id, po.name
  );
end;
$$;

-- Vista del día: igual que antes, y cada reserva suma promoName. Misma firma, conserva los grants.
create or replace function public.day_schedule(p_date date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  return jsonb_build_object(
    'date', p_date,
    -- Totales del encabezado: personas y salidas con reservas vigentes.
    'occupied', coalesce((select sum(s.passengers) from public.booking_summaries s where s.date = p_date and s.occupies), 0),
    'departures', (select count(distinct s.departure_id) from public.booking_summaries s where s.date = p_date and s.occupies),
    -- Lo que falta cobrar del día (para "Hoy"): la misma regla que el `owedCents` de cada salida.
    'owedCents', coalesce((
      select sum(s.balance_cents) from public.booking_summaries s
      where s.date = p_date and s.effective_status not in ('cancelled', 'expired', 'no_show')
    ), 0),
    -- Personas por horario, para la cabecera de cada columna de la agenda.
    'times', coalesce((
      select jsonb_agg(jsonb_build_object('startTime', t.start_time, 'occupied', t.occupied) order by t.start_time)
      from (
        select to_char(d.start_time, 'HH24:MI') as start_time, sum(s.passengers)::integer as occupied
        from public.booking_summaries s join public.departures d on d.id = s.departure_id
        where s.date = p_date and s.occupies
        group by d.start_time
      ) t
    ), '[]'::jsonb),
    'slots', coalesce((
    select jsonb_agg(jsonb_build_object(
      'activityId', a.id,
      'activityName', a.name,
      'startTime', to_char(k.start_time, 'HH24:MI'),
      'departureId', d.id,
      'capacity', a.capacity,
      'occupied', coalesce((
        select sum(s.passengers) from public.booking_summaries s where s.departure_id = d.id and s.occupies
      ), 0),
      'owedCents', coalesce((
        select sum(s.balance_cents) from public.booking_summaries s
        where s.departure_id = d.id and s.effective_status not in ('cancelled', 'expired', 'no_show')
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
          'promoName', s.promo_name,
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

-- ─── D. Cobro y comisión ──────────────────────────────────────────────────────────────────────────────

-- Porcentaje: sobre la suma de activity_cents del pack (sin adicionales, antes del descuento). Para una
-- reserva común es personas × precio, como antes. Quien llama pasa la reserva principal y ya la bloqueó.
create or replace function private.set_commission(p_booking_id bigint, p_promoter_id bigint, p_on date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mode text;
  v_value bigint;
  v_base bigint;
begin
  select commission_mode, commission_value into v_mode, v_value
  from public.promoters where id = p_promoter_id and active;
  if not found then raise exception 'promoter_inactive'; end if;

  select coalesce(sum(activity_cents), 0) into v_base
  from public.bookings where id = p_booking_id or pack_id = p_booking_id;

  update public.bookings
  set promoter_id = p_promoter_id,
    commission_cents = case when v_mode = 'fixed' then v_value else (v_base * v_value + 50) / 100 end,
    commission_on = p_on
  where id = p_booking_id;
end;
$$;

-- Cobra el pack de la reserva (una común es un pack de una): un monto y un comprobante, repartidos en un
-- pago por reserva. Primero lo que le falta a cada una para su seña, después los saldos, por día, hora e id.
-- El descuento se reparte en proporción a lo cubierto (método acumulado). Misma firma, conserva los grants.
create or replace function public.register_payment(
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
  v_key bigint;
  v_status text;
  v_promoter_id bigint;
  v_balance bigint;
  v_discount bigint := coalesce(p_discount_cents, 0);
  v_payment_id bigint;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  select coalesce(pack_id, id) into v_key from public.bookings where id = p_booking_id;
  if not found then raise exception 'booking_cancelled'; end if;

  -- Orden fijo de candados: salidas del pack por id, después sus reservas por id.
  perform 1 from public.departures
  where id in (select departure_id from public.bookings where id = v_key or pack_id = v_key)
  order by id
  for update;
  perform 1 from public.bookings where id = v_key or pack_id = v_key order by id for update;

  select status into v_status from public.bookings where id = p_booking_id;
  if v_status = 'cancelled' then raise exception 'booking_cancelled'; end if;
  select promoter_id into v_promoter_id from public.bookings where id = v_key;

  if p_paid_on > (now() at time zone 'America/Argentina/Buenos_Aires')::date then
    raise exception 'future_payment_date';
  end if;

  if (p_method = 'transfer' and p_account_id is null)
    or (p_method = 'cash' and p_account_id is not null)
    or (p_account_id is not null and not exists (select 1 from public.accounts where id = p_account_id and active))
  then
    raise exception 'account_required';
  end if;

  -- El formulario ya lo exige; acá evita repartir por cero.
  if coalesce(p_covered_cents, 0) <= 0 then raise exception 'covered_must_be_positive'; end if;
  if v_discount not between 0 and p_covered_cents then raise exception 'invalid_discount'; end if;

  select coalesce(sum(balance_cents), 0) into v_balance
  from public.booking_summaries
  where (id = v_key or pack_id = v_key) and status <> 'cancelled';
  if p_covered_cents > v_balance then
    raise exception 'exceeds_balance' using detail = jsonb_build_object('balance', v_balance)::text;
  end if;

  with s as (
    select id, date, start_time, balance_cents, greatest(deposit_cents - covered_cents, 0) as need
    from public.booking_summaries
    where (id = v_key or pack_id = v_key) and status <> 'cancelled'
  ), deposit_pass as (
    select s.*, least(need, greatest(p_covered_cents - coalesce((sum(need) over prior)::bigint, 0), 0)) as first_part
    from s
    window prior as (order by date, start_time, id rows between unbounded preceding and 1 preceding)
  ), balance_room as (
    select deposit_pass.*, balance_cents - first_part as room, p_covered_cents - (sum(first_part) over ())::bigint as left_over
    from deposit_pass
  ), parts as (
    select id, date, start_time,
      first_part + least(room, greatest(left_over - coalesce((sum(room) over prior)::bigint, 0), 0)) as part
    from balance_room
    window prior as (order by date, start_time, id rows between unbounded preceding and 1 preceding)
  ), discounted as (
    select id, part,
      v_discount * (sum(part) over upto)::bigint / p_covered_cents - v_discount * ((sum(part) over upto)::bigint - part) / p_covered_cents as discount
    from parts
    window upto as (order by date, start_time, id rows between unbounded preceding and current row)
  ), inserted as (
    insert into public.payments (
      booking_id, paid_on, method, account_id, covered_cents, discount_cents, receipt_path, notes
    )
    select id, p_paid_on, p_method, p_account_id, part, discount, p_receipt_path, p_notes
    from discounted
    where part > 0
    returning id
  )
  select min(id) into v_payment_id from inserted;

  -- La comisión es del pack y vive en la principal; nace entera con el primer pago que la marca.
  if p_promoter_id is not null then
    if v_promoter_id is not null then raise exception 'commission_already_set'; end if;
    perform private.set_commission(v_key, p_promoter_id, p_paid_on);
  end if;

  return v_payment_id;
end;
$$;

-- Igual que antes, pero sobre la reserva principal del pack: se puede llamar con cualquiera de sus reservas.
create or replace function public.set_booking_commission(p_booking_id bigint, p_promoter_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key bigint;
  v_settled bigint;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  select coalesce(pack_id, id) into v_key from public.bookings where id = p_booking_id;
  if not found then raise exception 'invalid_transition'; end if;

  select promoter_payment_id into v_settled from public.bookings where id = v_key for update;
  if v_settled is not null then raise exception 'commission_settled'; end if;

  if p_promoter_id is null then
    update public.bookings set promoter_id = null, commission_cents = null, commission_on = null where id = v_key;
    return;
  end if;

  if not exists (
    select 1 from public.payments pa join public.bookings b on b.id = pa.booking_id
    where (b.id = v_key or b.pack_id = v_key) and pa.voided_at is null
  ) then
    raise exception 'commission_needs_payment';
  end if;

  perform private.set_commission(v_key, p_promoter_id, (now() at time zone 'America/Argentina/Buenos_Aires')::date);
end;
$$;

-- ─── E. Desempeño ─────────────────────────────────────────────────────────────────────────────────────

-- Por promo (tipo PromoPerformance[]): las reservas de la promo no canceladas con salida en el período, y
-- la comparación de personas en sus actividades con promo, sin ella y en el período anterior del mismo largo.
create function public.promo_performance(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_prev_from date;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 731 then raise exception 'invalid_range'; end if;
  v_prev_from := p_from - (p_to - p_from + 1);

  return coalesce((
    with sold as (
      select s.promo_id, s.pack_id, s.passengers, s.total_cents, s.list_cents, s.collected_cents
      from public.booking_summaries s
      where s.promo_id is not null and s.status <> 'cancelled' and s.date between p_from and p_to
    )
    select jsonb_agg(jsonb_build_object(
      'promoId', po.id,
      'promoName', po.name,
      'active', po.active,
      'pricing', po.pricing,
      'priceCents', po.price_cents,
      'maxPassengers', po.max_passengers,
      'activityNames', coalesce((
        select jsonb_agg(a.name order by a.name)
        from public.promo_activities pa join public.activities a on a.id = pa.activity_id
        where pa.promo_id = po.id
      ), '[]'::jsonb),
      'packs', m.packs,
      'passengers', pp.passengers,
      'soldCents', m.sold,
      'listCents', m.list,
      'discountCents', m.list - m.sold,
      'discountPercent', case when m.list > 0 then round((m.list - m.sold) * 100.0 / m.list)::integer end,
      'collectedCents', m.collected,
      'commissionCents', c.commission,
      'resultCents', m.collected - c.commission,
      'withPromo', cmp.with_promo,
      'withoutPromo', cmp.without_promo,
      'previousPassengers', cmp.previous
    ) order by po.name)
    from public.promos po
    cross join lateral (
      select count(distinct sold.pack_id)::integer as packs,
        coalesce(sum(sold.total_cents), 0)::bigint as sold,
        coalesce(sum(sold.list_cents), 0)::bigint as list,
        coalesce(sum(sold.collected_cents), 0)::bigint as collected
      from sold where sold.promo_id = po.id
    ) m
    -- Personas una vez por pack, no por actividad.
    cross join lateral (
      select coalesce(sum(x.passengers), 0)::integer as passengers
      from (select max(sold.passengers) as passengers from sold where sold.promo_id = po.id group by sold.pack_id) x
    ) pp
    cross join lateral (
      select coalesce(sum(b.commission_cents), 0)::bigint as commission
      from public.bookings b
      where b.id in (select sold.pack_id from sold where sold.promo_id = po.id)
    ) c
    cross join lateral (
      select
        coalesce(sum(b.passengers) filter (where d.date >= p_from and b.promo_id = po.id), 0)::integer as with_promo,
        coalesce(sum(b.passengers) filter (where d.date >= p_from and b.promo_id is distinct from po.id), 0)::integer as without_promo,
        coalesce(sum(b.passengers) filter (where d.date < p_from), 0)::integer as previous
      from public.bookings b
      join public.departures d on d.id = b.departure_id
      where d.activity_id in (select pa.activity_id from public.promo_activities pa where pa.promo_id = po.id)
        and d.date between v_prev_from and p_to
        and private.booking_occupies(b.status, b.hold_expires_at)
    ) cmp
    where po.active or exists (
      select 1 from public.bookings b join public.departures d on d.id = b.departure_id
      where b.promo_id = po.id and d.date between v_prev_from and p_to
    )
  ), '[]'::jsonb);
end;
$$;

-- ─── Permisos ─────────────────────────────────────────────────────────────────────────────────────────

revoke execute on function public.save_promo(bigint, text, text, bigint, integer, bigint[], bigint[]) from public, anon;
revoke execute on function public.create_promo_booking(bigint, date, jsonb, text, text, text, integer, jsonb, text, boolean) from public, anon;
revoke execute on function public.cancel_pack(bigint, text) from public, anon;
revoke execute on function public.booking_pack(bigint) from public, anon;
revoke execute on function public.promo_performance(date, date) from public, anon;
grant execute on function public.save_promo(bigint, text, text, bigint, integer, bigint[], bigint[]) to authenticated;
grant execute on function public.create_promo_booking(bigint, date, jsonb, text, text, text, integer, jsonb, text, boolean) to authenticated;
grant execute on function public.cancel_pack(bigint, text) to authenticated;
grant execute on function public.booking_pack(bigint) to authenticated;
grant execute on function public.promo_performance(date, date) to authenticated;
