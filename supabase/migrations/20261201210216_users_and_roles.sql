-- M1 · Usuarios y roles (entrega 1, R0). Ver docs/pipelines/2026-12-01-entrega-1/00-architecture.md 7.3, 7.6 y 7.7.

-- Seguro por defecto: nada nuevo en public queda expuesto a anon ni a authenticated sin un grant explícito.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
-- El execute a PUBLIC es global en Postgres: un revoke por esquema no lo saca.
alter default privileges revoke execute on functions from public;

-- Ayudantes que usan las políticas. No está expuesto por la Data API.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.app_users (
  id uuid primary key references auth.users (id),
  email text not null check (email = lower(btrim(email)) and email like '%_@_%'),
  full_name text not null check (length(btrim(full_name)) between 1 and 120),
  role text not null check (role in ('admin', 'guide_lead', 'guide')),
  must_change_password boolean not null default true,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid references public.app_users (id)
);

create unique index app_users_email_key on public.app_users (email);

alter table public.app_users enable row level security;

-- Verdadero solo para un admin activo que ya cambió la contraseña temporal:
-- así la base también hace cumplir el cambio obligatorio del primer ingreso.
create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.app_users u
    where u.id = (select auth.uid())
      and u.role = 'admin'
      and u.active
      and not u.must_change_password
  );
$$;

revoke execute on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

create policy app_users_select on public.app_users
  for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

revoke all on public.app_users from anon, authenticated;
grant select on public.app_users to authenticated;
grant select, insert, update on public.app_users to service_role;

-- Cierra todas las sesiones de un usuario (restablecer contraseña, desactivar). Solo el servidor.
create function public.revoke_user_sessions(p_user_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from auth.sessions where user_id = p_user_id;
$$;

revoke execute on function public.revoke_user_sessions(uuid) from public, anon, authenticated;
grant execute on function public.revoke_user_sessions(uuid) to service_role;
