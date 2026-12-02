-- La vista del día como agenda (rediseño 2026-12-02): cada salida trae lo que falta cobrar y el día sus totales, sumados por la base.
-- Personas y salidas siguen la regla única de cupo (private.booking_occupies, que incluye "no se presentó");
-- lo que falta cobrar deja afuera canceladas, vencidas y las que no se presentaron.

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

-- Cada día del calendario trae sus totales (reservas y personas) para el número del minicalendario.
create or replace function public.calendar_range(p_from date, p_to date)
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
    select jsonb_agg(jsonb_build_object('date', g.date, 'bookings', g.bookings, 'occupied', g.occupied, 'activities', g.activities) order by g.date)
    from (
      select per.date, jsonb_agg(jsonb_build_object(
        'activityId', per.activity_id, 'activityName', per.name,
        'occupied', per.occupied, 'bookings', per.bookings
      ) order by per.name) as activities,
      sum(per.bookings)::integer as bookings, sum(per.occupied)::integer as occupied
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
