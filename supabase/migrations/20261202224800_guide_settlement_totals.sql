-- Totales de la liquidación hasta una fecha: lo que falta pagar, las bajadas y cuántos guías tienen algo pendiente.
-- Mismo criterio que `guide_settlement` (conteos sin pago con fecha <= p_until), para que la fila de totales de la
-- tabla no sume plata en TypeScript.
create function public.guide_settlement_totals(p_until date)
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
      'pendingCents', coalesce(sum(c.subtotal_cents), 0),
      'runs', coalesce(sum(c.runs), 0)::integer,
      'guidesOwed', count(distinct c.guide_id) filter (where c.subtotal_cents > 0)
    )
    from public.guide_counts c
    where c.guide_payment_id is null and c.work_date <= p_until
  );
end;
$$;

revoke execute on function public.guide_settlement_totals(date) from public, anon;
grant execute on function public.guide_settlement_totals(date) to authenticated;
