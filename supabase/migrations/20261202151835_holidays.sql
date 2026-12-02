-- Feriados del calendario (2026-12-02). Solo admin. Nada se borra a mano: un feriado se oculta (active = false).
-- La fila oculta de un importado es lo que impide que vuelva al re-importar.
create table public.holidays (
  id bigint generated always as identity primary key,
  date date not null check (date between date '2000-01-01' and date '2100-12-31'),
  name text not null check (length(btrim(name)) between 1 and 120),
  -- Solo la RPC de importación lo pone en true: queda fuera de los grants de columna.
  imported boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id),
  constraint holidays_date_key unique (date)
);

alter table public.holidays enable row level security;

create policy holidays_select on public.holidays for select to authenticated
  using ((select private.is_admin()));
create policy holidays_insert on public.holidays for insert to authenticated
  with check ((select private.is_admin()));
create policy holidays_update on public.holidays for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

grant select on public.holidays to authenticated;
-- La fecha no se edita, imported no se toca desde afuera, y no hay delete: se oculta.
grant insert (date, name), update (name, active) on public.holidays to authenticated;

-- Trae (o vuelve a traer) los feriados de un año; la corre una tarea programada el 1 de cada mes. Atómico: saca los importados que la fuente ya no publica
-- (un feriado trasladado cambia de fecha) y agrega los nuevos. No toca nombres editados, ocultos ni cargados a mano.
create function public.import_holidays(p_year integer, p_rows jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_removed integer;
  v_added integer;
begin
  -- Solo la tarea programada mensual, con la clave de servicio. El coalesce cierra el caso sin claim de rol
  -- (sin él, la comparación da NULL y el if no corta).
  if coalesce((select auth.jwt() ->> 'role'), '') <> 'service_role' then
    raise exception 'not_authorized';
  end if;
  if jsonb_typeof(p_rows) is distinct from 'array'
     or jsonb_array_length(p_rows) not between 1 and 100
     or exists (
       select 1 from jsonb_to_recordset(p_rows) as r(date date, name text)
       where r.date is null or extract(year from r.date) <> p_year
          or length(btrim(coalesce(r.name, ''))) not between 1 and 120
     )
  then raise exception 'invalid_holidays'; end if;

  delete from public.holidays h
  where h.imported
    and h.date >= make_date(p_year, 1, 1) and h.date < make_date(p_year + 1, 1, 1)
    and not exists (select 1 from jsonb_to_recordset(p_rows) as r(date date) where r.date = h.date);
  get diagnostics v_removed = row_count;

  insert into public.holidays (date, name, imported)
  select distinct on (r.date) r.date, btrim(r.name), true
  from jsonb_to_recordset(p_rows) as r(date date, name text)
  order by r.date
  on conflict (date) do nothing;
  get diagnostics v_added = row_count;

  return jsonb_build_object('added', v_added, 'removed', v_removed);
end;
$$;

revoke execute on function public.import_holidays(integer, jsonb) from public, anon;
grant execute on function public.import_holidays(integer, jsonb) to service_role;
