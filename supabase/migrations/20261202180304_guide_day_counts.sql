-- Anotar bajadas por guía: se cargan los totales del día de un guía, de todas sus actividades, en una
-- transacción. Reemplaza a add/update/delete_guide_count. Sin índice único de pendientes: anular un pago
-- reabre conteos y tiene que devolver exactamente lo que había.

-- p_counts: [{"activityId": 1, "runs": 5}, ...]. runs = total del día de esa actividad (pagadas incluidas).
-- Lo que no viene no se toca. Lo pagado no se toca nunca.
create function public.set_guide_day_counts(p_guide_id bigint, p_work_date date, p_counts jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_guide_active boolean;
  v_item record;
  v_paid integer;
  v_pending integer;
  v_ids bigint[];
  v_keep_id bigint;
  v_target integer;
  v_rate bigint;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if p_work_date > (now() at time zone 'America/Argentina/Buenos_Aires')::date then raise exception 'future_date'; end if;

  -- Mismo candado que pay_guide: un pago y una carga del mismo guía nunca se pisan.
  select active into v_guide_active from public.guides where id = p_guide_id for update;
  if not found then raise exception 'guide_inactive'; end if;

  if jsonb_typeof(p_counts) is distinct from 'array' then raise exception 'invalid_counts'; end if;
  if exists (
    select 1 from jsonb_to_recordset(p_counts) as x("activityId" bigint, runs integer)
    where x."activityId" is null or x.runs is null or x.runs not between 0 and 50
  ) or (
    select count(*) <> count(distinct x."activityId")
    from jsonb_to_recordset(p_counts) as x("activityId" bigint, runs integer)
  ) then
    raise exception 'invalid_counts';
  end if;

  for v_item in
    select x."activityId" as activity_id, x.runs
    from jsonb_to_recordset(p_counts) as x("activityId" bigint, runs integer)
    order by x."activityId"
  loop
    select
      coalesce(sum(c.runs) filter (where c.guide_payment_id is not null), 0),
      coalesce(sum(c.runs) filter (where c.guide_payment_id is null), 0),
      coalesce(array_agg(c.id) filter (where c.guide_payment_id is null), '{}'),
      min(c.id) filter (where c.guide_payment_id is null)
    into v_paid, v_pending, v_ids, v_keep_id
    from public.guide_counts c
    where c.guide_id = p_guide_id and c.work_date = p_work_date and c.activity_id = v_item.activity_id;

    v_target := v_item.runs - v_paid;
    if v_target < 0 then
      raise exception 'count_closed'
        using detail = jsonb_build_object('activityId', v_item.activity_id, 'paidRuns', v_paid)::text;
    end if;
    -- Sin cambio no se escribe: guardar sin tocar una actividad nunca mueve plata.
    continue when v_target = v_pending;

    if v_target > v_pending then
      if not v_guide_active then raise exception 'guide_inactive'; end if;
      select guide_rate_cents into v_rate from public.activities where id = v_item.activity_id and active;
      if not found then
        raise exception 'activity_inactive' using detail = jsonb_build_object('activityId', v_item.activity_id)::text;
      end if;
      if v_rate = 0 then
        raise exception 'rate_not_set' using detail = jsonb_build_object('activityId', v_item.activity_id)::text;
      end if;
    end if;

    -- Siempre por id (los leídos arriba): una anulación que reabra conteos en el medio no se pierde.
    if v_target = 0 then
      delete from public.guide_counts where id = any (v_ids);
    elsif v_keep_id is null then
      insert into public.guide_counts (guide_id, work_date, activity_id, runs, unit_rate_cents)
      values (p_guide_id, p_work_date, v_item.activity_id, v_target, v_rate);
    else
      -- Queda un solo renglón pendiente, el más viejo, con su tarifa congelada.
      update public.guide_counts set runs = v_target where id = v_keep_id;
      delete from public.guide_counts where id = any (v_ids) and id <> v_keep_id;
    end if;
  end loop;
end;
$$;

revoke execute on function public.set_guide_day_counts(bigint, date, jsonb) from public, anon;
grant execute on function public.set_guide_day_counts(bigint, date, jsonb) to authenticated;

-- El cuaderno de un día: por guía, sus totales y una línea por actividad (pagadas y pendientes sumadas).
-- pendingRateCents = tarifa del renglón pendiente más viejo (la que conserva set_guide_day_counts); null si no hay.
-- Misma firma que antes: conserva los grants.
create or replace function public.guide_day_totals(p_date date)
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
      'guideId', t.guide_id, 'runs', t.runs, 'subtotalCents', t.subtotal, 'activities', t.activities
    ))
    from (
      select a.guide_id, sum(a.runs)::integer as runs, sum(a.subtotal) as subtotal,
        jsonb_agg(jsonb_build_object(
          'activityId', a.activity_id, 'activityName', a.name, 'runs', a.runs, 'paidRuns', a.paid_runs,
          'subtotalCents', a.subtotal, 'pendingCents', a.pending_cents, 'pendingRateCents', a.pending_rate
        ) order by a.name, a.activity_id) as activities
      from (
        select c.guide_id, c.activity_id, act.name,
          sum(c.runs)::integer as runs,
          coalesce(sum(c.runs) filter (where c.guide_payment_id is not null), 0)::integer as paid_runs,
          sum(c.subtotal_cents) as subtotal,
          coalesce(sum(c.subtotal_cents) filter (where c.guide_payment_id is null), 0) as pending_cents,
          (array_agg(c.unit_rate_cents order by c.id) filter (where c.guide_payment_id is null))[1] as pending_rate
        from public.guide_counts c join public.activities act on act.id = c.activity_id
        where c.work_date = p_date
        group by c.guide_id, c.activity_id, act.name
      ) a
      group by a.guide_id
    ) t
  ), '[]'::jsonb);
end;
$$;

drop function public.add_guide_count(bigint, date, bigint, integer);
drop function public.update_guide_count(bigint, integer);
drop function public.delete_guide_count(bigint);
