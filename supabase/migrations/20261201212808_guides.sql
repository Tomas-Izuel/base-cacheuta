-- M5 · Guías, conteos y pagos a guías (entrega 1, R4). Ver 00-architecture.md 7.4, 7.7 y 7.11.
-- Un guía nunca se borra (se desactiva). Un conteo pendiente se corrige o se quita; uno pagado no.
-- Un pago a un guía se anula con motivo y reabre sus conteos.

create table public.guides (
  id bigint generated always as identity primary key,
  full_name text not null check (length(btrim(full_name)) between 1 and 120),
  phone text not null check (phone ~ '^\+?[0-9]{8,15}$'),
  -- Usuario del sistema de la persona (opcional): en la entrega 5 ve solo lo suyo.
  user_id uuid unique references public.app_users (id),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id)
);

create table public.guide_payments (
  id bigint generated always as identity primary key,
  guide_id bigint not null references public.guides (id),
  period_to date not null,
  paid_on date not null,
  method text not null check (method in ('cash', 'transfer')),
  -- Se escribe una vez, calculado por la base. Se guarda porque al anular los conteos se reabren.
  amount_cents bigint not null check (amount_cents > 0),
  notes text check (length(notes) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id),
  voided_at timestamptz,
  voided_by uuid references public.app_users (id),
  void_reason text,
  constraint guide_payments_void_together check (
    (voided_at is null) = (voided_by is null)
    and (voided_at is null) = (void_reason is null)
    and (void_reason is null or length(btrim(void_reason)) between 1 and 300)
  )
);
create index guide_payments_guide_id_idx on public.guide_payments (guide_id);

-- El renglón del cuaderno: sin índice único (lo de la tarde es otro renglón) y sin referencia a salidas.
create table public.guide_counts (
  id bigint generated always as identity primary key,
  guide_id bigint not null references public.guides (id),
  work_date date not null,
  activity_id bigint not null references public.activities (id),
  runs integer not null check (runs > 0),
  -- Tarifa congelada al cargar: cambiarla en ajustes no toca lo ya cargado.
  unit_rate_cents bigint not null check (unit_rate_cents > 0),
  -- La cuenta del renglón la hace la base, no la pantalla.
  subtotal_cents bigint generated always as (runs * unit_rate_cents) stored,
  -- null = pendiente; con valor = cerrado por ese pago.
  guide_payment_id bigint references public.guide_payments (id),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id)
);
create index guide_counts_guide_id_work_date_idx on public.guide_counts (guide_id, work_date);
create index guide_counts_guide_payment_id_idx on public.guide_counts (guide_payment_id);
create index guide_counts_activity_id_idx on public.guide_counts (activity_id);

alter table public.guides enable row level security;
alter table public.guide_payments enable row level security;
alter table public.guide_counts enable row level security;

create policy guides_admin on public.guides for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy guide_payments_admin_read on public.guide_payments for select to authenticated using ((select private.is_admin()));
create policy guide_counts_admin_read on public.guide_counts for select to authenticated using ((select private.is_admin()));

grant select on public.guides, public.guide_payments, public.guide_counts to authenticated;
grant insert (full_name, phone, user_id, active), update (full_name, phone, user_id, active) on public.guides to authenticated;

create function public.add_guide_count(p_guide_id bigint, p_work_date date, p_activity_id bigint, p_runs integer)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rate bigint;
  v_count_id bigint;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if not exists (select 1 from public.guides where id = p_guide_id and active) then raise exception 'guide_inactive'; end if;
  if p_work_date > (now() at time zone 'America/Argentina/Buenos_Aires')::date then raise exception 'future_date'; end if;

  select guide_rate_cents into v_rate from public.activities where id = p_activity_id and active;
  if not found then raise exception 'activity_inactive'; end if;
  if v_rate = 0 then raise exception 'rate_not_set'; end if;

  insert into public.guide_counts (guide_id, work_date, activity_id, runs, unit_rate_cents)
  values (p_guide_id, p_work_date, p_activity_id, p_runs, v_rate)
  returning id into v_count_id;
  return v_count_id;
end;
$$;

create function public.update_guide_count(p_count_id bigint, p_runs integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment_id bigint;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  select guide_payment_id into v_payment_id from public.guide_counts where id = p_count_id for update;
  if not found or v_payment_id is not null then raise exception 'count_closed'; end if;
  update public.guide_counts set runs = p_runs where id = p_count_id;
end;
$$;

create function public.delete_guide_count(p_count_id bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment_id bigint;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  select guide_payment_id into v_payment_id from public.guide_counts where id = p_count_id for update;
  if not found or v_payment_id is not null then raise exception 'count_closed'; end if;
  -- Un conteo pendiente todavía no es plata: se puede quitar.
  delete from public.guide_counts where id = p_count_id;
end;
$$;

-- Lo pendiente de cada guía hasta la fecha: activos, o inactivos con algo pendiente o con un pago de los
-- últimos 90 días (para poder verlo y anularlo sin reactivar al guía). Tipo GuideSettlement[].
create function public.guide_settlement(p_until date)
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
      'pendingCents', coalesce((
        select sum(c.subtotal_cents) from public.guide_counts c
        where c.guide_id = g.id and c.guide_payment_id is null and c.work_date <= p_until
      ), 0),
      'runsByActivity', coalesce((
        select jsonb_agg(jsonb_build_object(
          'activityId', r.activity_id, 'activityName', r.name, 'runs', r.runs, 'subtotalCents', r.subtotal
        ) order by r.name)
        from (
          select c.activity_id, a.name, sum(c.runs)::integer as runs, sum(c.subtotal_cents) as subtotal
          from public.guide_counts c join public.activities a on a.id = c.activity_id
          where c.guide_id = g.id and c.guide_payment_id is null and c.work_date <= p_until
          group by c.activity_id, a.name
        ) r
      ), '[]'::jsonb),
      'counts', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', c.id, 'guideId', c.guide_id, 'workDate', c.work_date, 'activityId', c.activity_id,
          'activityName', a.name, 'runs', c.runs, 'unitRateCents', c.unit_rate_cents,
          'subtotalCents', c.subtotal_cents, 'guidePaymentId', c.guide_payment_id
        ) order by c.work_date, c.id)
        from public.guide_counts c join public.activities a on a.id = c.activity_id
        where c.guide_id = g.id and c.guide_payment_id is null and c.work_date <= p_until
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

-- Paga todo lo pendiente hasta la fecha, en una transacción: calcula el monto, lo compara con el que vio
-- la pantalla, inserta el pago y cierra esos conteos.
create function public.pay_guide(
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
  v_amount bigint;
  v_ids bigint[];
  v_payment_id bigint;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if p_paid_on > (now() at time zone 'America/Argentina/Buenos_Aires')::date then raise exception 'future_payment_date'; end if;

  -- Candado sobre el guía: un conteo nuevo (su FK toma key share) espera a que termine el pago.
  perform 1 from public.guides where id = p_guide_id for update;
  if not found then raise exception 'nothing_to_pay'; end if;

  -- Candado sobre cada conteo pendiente: una corrección o un borrado en curso termina antes, y se paga
  -- y se cierra exactamente lo que se sumó (por id, no volviendo a evaluar el filtro).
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

  insert into public.guide_payments (guide_id, period_to, paid_on, method, amount_cents, notes)
  values (p_guide_id, p_period_to, p_paid_on, p_method, v_amount, p_notes)
  returning id into v_payment_id;

  update public.guide_counts set guide_payment_id = v_payment_id where id = any (v_ids);

  return v_payment_id;
end;
$$;

create function public.void_guide_payment(p_payment_id bigint, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_voided_at timestamptz;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  select voided_at into v_voided_at from public.guide_payments where id = p_payment_id for update;
  if not found or v_voided_at is not null then raise exception 'payment_already_voided'; end if;

  update public.guide_payments
  set voided_at = now(), voided_by = auth.uid(), void_reason = btrim(p_reason)
  where id = p_payment_id;

  -- Sus conteos vuelven a estar pendientes; el pago anulado conserva su monto.
  update public.guide_counts set guide_payment_id = null where guide_payment_id = p_payment_id;
end;
$$;

-- Totales del cuaderno de un día, por guía (bajadas y plata). Las sumas las hace la base.
create function public.guide_day_totals(p_date date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('guideId', guide_id, 'runs', runs, 'subtotalCents', subtotal))
    from (
      select guide_id, sum(runs)::integer as runs, sum(subtotal_cents) as subtotal
      from public.guide_counts where work_date = p_date group by guide_id
    ) t
  ), '[]'::jsonb);
end;
$$;

revoke execute on function public.add_guide_count(bigint, date, bigint, integer) from public, anon;
revoke execute on function public.update_guide_count(bigint, integer) from public, anon;
revoke execute on function public.delete_guide_count(bigint) from public, anon;
revoke execute on function public.guide_settlement(date) from public, anon;
revoke execute on function public.pay_guide(bigint, date, date, text, bigint, text) from public, anon;
revoke execute on function public.void_guide_payment(bigint, text) from public, anon;
revoke execute on function public.guide_day_totals(date) from public, anon;
grant execute on function public.add_guide_count(bigint, date, bigint, integer) to authenticated;
grant execute on function public.update_guide_count(bigint, integer) to authenticated;
grant execute on function public.delete_guide_count(bigint) to authenticated;
grant execute on function public.guide_settlement(date) to authenticated;
grant execute on function public.pay_guide(bigint, date, date, text, bigint, text) to authenticated;
grant execute on function public.void_guide_payment(bigint, text) to authenticated;
grant execute on function public.guide_day_totals(date) to authenticated;
