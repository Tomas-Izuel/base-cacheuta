-- El folletero se marca al crear la reserva, no al cobrar. La comisión queda congelada en ese momento, pero
-- recién se debe con el primer pago: hasta entonces commission_on es null, y como la liquidación, el pago al
-- folletero y el balance filtran por esa fecha, no la cuentan.
-- Compatible con la versión anterior de la app: register_payment sigue aceptando p_promoter_id.

alter table public.bookings
  drop constraint bookings_commission_together,
  add constraint bookings_commission_together check (
    (promoter_id is null) = (commission_cents is null) and (commission_on is null or promoter_id is not null)
  ),
  drop constraint bookings_commission_payment,
  add constraint bookings_commission_payment check (promoter_payment_id is null or commission_on is not null);

-- Con el primer pago del pack (una común es un pack de una) la comisión marcada al reservar pasa a deberse.
create function private.start_commission()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.bookings
  set commission_on = new.paid_on
  where id = (select coalesce(b.pack_id, b.id) from public.bookings b where b.id = new.booking_id)
    and promoter_id is not null and commission_on is null;
  return null;
end;
$$;
revoke execute on function private.start_commission() from public;

create trigger payments_start_commission after insert on public.payments
for each row execute function private.start_commission();

-- Las altas de siempre pasan a private; las públicas las llaman y marcan el folletero en la misma transacción.
alter function public.create_booking(bigint, date, time, text, text, text, integer, jsonb, text, boolean) set schema private;
alter function public.create_promo_booking(bigint, date, jsonb, text, text, text, integer, jsonb, text, boolean) set schema private;
revoke execute on function private.create_booking(bigint, date, time, text, text, text, integer, jsonb, text, boolean) from authenticated;
revoke execute on function private.create_promo_booking(bigint, date, jsonb, text, text, text, integer, jsonb, text, boolean) from authenticated;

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
  p_force boolean default false,
  p_promoter_id bigint default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
begin
  -- El permiso lo verifica la función privada, antes que nada.
  v_id := private.create_booking(
    p_activity_id, p_date, p_start_time, p_holder_name, p_holder_phone, p_holder_email, p_passengers, p_extras, p_notes, p_force
  );
  if p_promoter_id is not null then perform private.set_commission(v_id, p_promoter_id, null); end if;
  return v_id;
end;
$$;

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
  p_force boolean default false,
  p_promoter_id bigint default null
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
begin
  -- El permiso lo verifica la función privada, antes que nada. Devuelve la principal, donde vive la comisión.
  v_id := private.create_promo_booking(
    p_promo_id, p_date, p_times, p_holder_name, p_holder_phone, p_holder_email, p_passengers, p_extras, p_notes, p_force
  );
  if p_promoter_id is not null then perform private.set_commission(v_id, p_promoter_id, null); end if;
  return v_id;
end;
$$;

revoke execute on function public.create_booking(bigint, date, time, text, text, text, integer, jsonb, text, boolean, bigint) from public, anon;
revoke execute on function public.create_promo_booking(bigint, date, jsonb, text, text, text, integer, jsonb, text, boolean, bigint) from public, anon;
grant execute on function public.create_booking(bigint, date, time, text, text, text, integer, jsonb, text, boolean, bigint) to authenticated;
grant execute on function public.create_promo_booking(bigint, date, jsonb, text, text, text, integer, jsonb, text, boolean, bigint) to authenticated;

-- Corregir la comisión desde el detalle ya no exige un pago: sin ninguno, queda marcada y se debe con el primero.
create or replace function public.set_booking_commission(p_booking_id bigint, p_promoter_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key bigint;
  v_settled bigint;
  v_on date;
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

  -- Ya nacida (aunque después se haya anulado el pago) o con un pago vigente: se debe desde hoy.
  if exists (
    select 1 from public.bookings b
    where (b.id = v_key or b.pack_id = v_key)
      and (b.commission_on is not null or exists (select 1 from public.payments pa where pa.booking_id = b.id and pa.voided_at is null))
  ) then
    v_on := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  end if;

  perform private.set_commission(v_key, p_promoter_id, v_on);
end;
$$;

-- Igual que antes, pero sin las comisiones que todavía no se deben (packs sin ningún pago).
create or replace function public.promo_performance(p_from date, p_to date)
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
        and b.commission_on is not null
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
