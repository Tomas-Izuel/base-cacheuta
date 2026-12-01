-- M2 · Configuración (entrega 1, R1): actividades, adicionales, temporadas, horarios y cuentas.
-- Ver docs/pipelines/2026-12-01-entrega-1/00-architecture.md 7.4 y 7.7.
-- Solo admin (is_admin) lee y escribe. Nada se borra salvo temporadas y horarios.
-- created_by queda fuera de los grants de columna: lo pone la base y no se puede falsear.

create table public.activities (
  id bigint generated always as identity primary key,
  name text not null check (length(btrim(name)) between 1 and 60),
  price_cents bigint not null check (price_cents >= 0),
  capacity integer not null check (capacity > 0),
  -- 0 = sin tarifa cargada: no se pueden cargar conteos de guías para esta actividad.
  guide_rate_cents bigint not null default 0 check (guide_rate_cents >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id)
);
create unique index activities_name_key on public.activities (lower(btrim(name)));

create table public.extras (
  id bigint generated always as identity primary key,
  name text not null check (length(btrim(name)) between 1 and 60),
  price_cents bigint not null check (price_cents >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id)
);
create unique index extras_name_key on public.extras (lower(btrim(name)));

create table public.seasons (
  id bigint generated always as identity primary key,
  name text not null check (length(btrim(name)) between 1 and 60),
  starts_on date not null,
  ends_on date not null,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id),
  constraint seasons_dates_check check (starts_on <= ends_on),
  -- Un día pertenece a una sola temporada: así la vista del día sabe qué plantilla usar.
  constraint seasons_no_overlap exclude using gist (daterange(starts_on, ends_on, '[]') with &&)
);

create table public.schedule_slots (
  id bigint generated always as identity primary key,
  -- Borrar una temporada borra su plantilla; las salidas ya creadas no dependen de esto.
  season_id bigint not null references public.seasons (id) on delete cascade,
  activity_id bigint not null references public.activities (id),
  start_time time not null,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id),
  constraint schedule_slots_unique unique (season_id, activity_id, start_time)
);
create index schedule_slots_activity_id_idx on public.schedule_slots (activity_id);

create table public.accounts (
  id bigint generated always as identity primary key,
  label text not null check (length(btrim(label)) between 1 and 60),
  holder_name text not null check (length(btrim(holder_name)) between 1 and 120),
  alias text check (alias ~ '^[a-z0-9.-]{6,20}$'),
  cbu text check (cbu ~ '^[0-9]{22}$'),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id),
  constraint accounts_alias_or_cbu check (alias is not null or cbu is not null)
);

alter table public.activities enable row level security;
alter table public.extras enable row level security;
alter table public.seasons enable row level security;
alter table public.schedule_slots enable row level security;
alter table public.accounts enable row level security;

create policy activities_admin on public.activities for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy extras_admin on public.extras for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy seasons_admin on public.seasons for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy schedule_slots_admin on public.schedule_slots for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy accounts_admin on public.accounts for all to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

grant select on public.activities, public.extras, public.seasons, public.schedule_slots, public.accounts to authenticated;
grant insert (name, price_cents, capacity, guide_rate_cents, active),
      update (name, price_cents, capacity, guide_rate_cents, active) on public.activities to authenticated;
grant insert (name, price_cents, active), update (name, price_cents, active) on public.extras to authenticated;
grant insert (name, starts_on, ends_on), update (name, starts_on, ends_on), delete on public.seasons to authenticated;
grant insert (season_id, activity_id, start_time), delete on public.schedule_slots to authenticated;
grant insert (label, holder_name, alias, cbu, active),
      update (label, holder_name, alias, cbu, active) on public.accounts to authenticated;
