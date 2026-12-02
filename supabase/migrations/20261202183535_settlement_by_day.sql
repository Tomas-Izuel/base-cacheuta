-- Liquidación como hoja del cuaderno: el detalle pendiente viene agrupado por día y, adentro, por actividad
-- (renglones de la misma actividad y día sumados). Reemplaza la lista de renglones `counts`.
-- Misma firma: conserva los grants. Tipo GuideSettlement[].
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
