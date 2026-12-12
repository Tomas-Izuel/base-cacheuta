-- Deshace supabase/seeds/heavy.sql: borra solo lo que ese script insertó (todo lo que tenga id mayor que las marcas
-- guardadas en el esquema seed_heavy) y después borra ese esquema. No toca supabase/seed.sql, users, app_users ni auth.
--   docker exec -i supabase_db_base psql -U postgres -v ON_ERROR_STOP=1 < supabase/seeds/heavy-undo.sql
-- Si después de correr el seed alguien cargó a mano algo colgado de una salida o un guía del seed, el borrado
-- falla por clave foránea (no borra nada) y hay que sacar eso primero. Las secuencias no se rebobinan.

begin;

select
  (select max_id from seed_heavy.marks where tbl = 'activities') as m_activities,
  (select max_id from seed_heavy.marks where tbl = 'extras') as m_extras,
  (select max_id from seed_heavy.marks where tbl = 'accounts') as m_accounts,
  (select max_id from seed_heavy.marks where tbl = 'seasons') as m_seasons,
  (select max_id from seed_heavy.marks where tbl = 'schedule_slots') as m_slots,
  (select max_id from seed_heavy.marks where tbl = 'holidays') as m_holidays,
  (select max_id from seed_heavy.marks where tbl = 'guides') as m_guides,
  (select max_id from seed_heavy.marks where tbl = 'departures') as m_departures,
  (select max_id from seed_heavy.marks where tbl = 'bookings') as m_bookings,
  (select max_id from seed_heavy.marks where tbl = 'payments') as m_payments,
  (select max_id from seed_heavy.marks where tbl = 'expenses') as m_expenses,
  (select max_id from seed_heavy.marks where tbl = 'guide_counts') as m_counts,
  (select max_id from seed_heavy.marks where tbl = 'guide_payments') as m_gpayments
\gset

delete from public.guide_counts where id > :m_counts;
delete from public.guide_payments where id > :m_gpayments;
delete from public.expenses where id > :m_expenses;
delete from public.payments where id > :m_payments or booking_id > :m_bookings;
delete from public.booking_extras where booking_id > :m_bookings;
delete from public.bookings where id > :m_bookings;
delete from public.departures where id > :m_departures;
delete from public.schedule_slots where id > :m_slots;
delete from public.seasons where id > :m_seasons;
delete from public.holidays where id > :m_holidays;
delete from public.guides where id > :m_guides and user_id is null;
delete from public.accounts where id > :m_accounts;
delete from public.extras where id > :m_extras;
delete from public.activities where id > :m_activities;

drop schema seed_heavy cascade;

commit;
