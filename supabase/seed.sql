-- Solo para la base local: un administrador con datos ficticios.
-- Ingreso: admin@base.local / cacheuta-local
-- En producción el primer administrador se crea a mano, una vez (00-architecture.md 7.3).

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-4111-8111-111111111111',
  'authenticated', 'authenticated', 'admin@base.local',
  extensions.crypt('cacheuta-local', extensions.gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(),
  '', '', '', ''
);

insert into auth.identities (
  id, user_id, provider_id, provider, identity_data, last_sign_in_at, created_at, updated_at
) values (
  gen_random_uuid(),
  '11111111-1111-4111-8111-111111111111',
  '11111111-1111-4111-8111-111111111111',
  'email',
  '{"sub":"11111111-1111-4111-8111-111111111111","email":"admin@base.local","email_verified":true}',
  now(), now(), now()
);

insert into public.app_users (id, email, full_name, role, must_change_password)
values ('11111111-1111-4111-8111-111111111111', 'admin@base.local', 'Administración local', 'admin', false);

-- Ajustes de ejemplo (ficticios: los reales los pasa la clienta).
insert into public.activities (name, price_cents, capacity, guide_rate_cents) values
  ('Rafting', 2800000, 24, 1500000),
  ('Cabalgata', 2450000, 12, 1200000),
  ('Trekking', 1500000, 15, 0),
  ('Rappel', 1800000, 8, 900000);

insert into public.extras (name, price_cents) values
  ('Transporte', 800000),
  ('Almuerzo', 1200000),
  ('Termas', 1500000);

insert into public.seasons (name, starts_on, ends_on) values ('Verano 2026-27', '2026-12-01', '2027-03-31');

insert into public.schedule_slots (season_id, activity_id, start_time)
select s.id, a.id, t.start_time::time
from public.seasons s
cross join public.activities a
cross join (values ('12:00'), ('14:30'), ('17:00')) as t (start_time)
where s.name = 'Verano 2026-27' and a.name in ('Rafting', 'Cabalgata');

insert into public.accounts (label, holder_name, alias) values ('Banco de ejemplo', 'Titular de ejemplo', 'base.ejemplo.local');

-- Guías de ejemplo (ficticios).
insert into public.guides (full_name, phone) values
  ('Guía Ejemplo Uno', '2615550201'),
  ('Guía Ejemplo Dos', '2615550202');
