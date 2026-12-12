-- Datos ficticios de un verano movido (~250 a 400 reservas por mes, de 1 a 12 personas cada una) para ver cómo
-- responden las pantallas con volumen realista.
-- SOLO base local. Todos los nombres y teléfonos son inventados.
--
-- Cómo correrlo (desde la raíz del repo; necesita la base local levantada):
--   docker exec -i supabase_db_base psql -U postgres -v ON_ERROR_STOP=1 < supabase/seeds/heavy.sql
--
-- Cómo deshacerlo (borra solo lo que insertó este script y deja los datos de supabase/seed.sql):
--   docker exec -i supabase_db_base psql -U postgres -v ON_ERROR_STOP=1 < supabase/seeds/heavy-undo.sql
-- Alternativa total: `supabase db reset` (recrea todo desde migraciones + supabase/seed.sql; borra también lo que
-- hayas cargado a mano). `config.jsonc` solo carga ./seed.sql, así que este archivo NUNCA corre solo en un reset.
--
-- Cómo se reconoce lo propio: al empezar guarda, por tabla, el mayor id existente en el esquema `seed_heavy`
-- (marcas). El undo borra todo lo que tenga id mayor. Por eso, además, corre una sola vez: si el esquema
-- `seed_heavy` ya existe, falla de entrada ("already exists") sin tocar nada; hay que correr el undo antes.
-- No toca users, app_users ni auth. No agrega columnas ni usa RPCs (inserta directo, respetando los CHECK).
-- Determinístico: setseed fija la forma de los datos (las fechas relativas a "hoy" se mueven con el calendario).
-- Plata en centavos. No se cargan comprobantes (receipt_path queda null: no hay archivos en el bucket).

\set admin '11111111-1111-4111-8111-111111111111'

begin;

-- Nadie escribe mientras tanto: los ids quedan contiguos y las marcas son exactas.
lock table public.activities, public.extras, public.seasons, public.schedule_slots, public.accounts,
  public.departures, public.bookings, public.booking_extras, public.payments, public.expenses,
  public.guides, public.guide_counts, public.guide_payments, public.holidays
  in share row exclusive mode;

create schema seed_heavy;

select
  (select coalesce(max(id), 0) from public.activities) as m_activities,
  (select coalesce(max(id), 0) from public.extras) as m_extras,
  (select coalesce(max(id), 0) from public.accounts) as m_accounts,
  (select coalesce(max(id), 0) from public.seasons) as m_seasons,
  (select coalesce(max(id), 0) from public.schedule_slots) as m_slots,
  (select coalesce(max(id), 0) from public.holidays) as m_holidays,
  (select coalesce(max(id), 0) from public.guides) as m_guides,
  (select coalesce(max(id), 0) from public.departures) as m_departures,
  (select coalesce(max(id), 0) from public.bookings) as m_bookings,
  (select coalesce(max(id), 0) from public.payments) as m_payments,
  (select coalesce(max(id), 0) from public.expenses) as m_expenses,
  (select coalesce(max(id), 0) from public.guide_counts) as m_counts,
  (select coalesce(max(id), 0) from public.guide_payments) as m_gpayments,
  (now() at time zone 'America/Argentina/Buenos_Aires')::date as today
\gset

create table seed_heavy.marks (tbl text primary key, max_id bigint not null);
insert into seed_heavy.marks values
  ('activities', :m_activities), ('extras', :m_extras), ('accounts', :m_accounts), ('seasons', :m_seasons),
  ('schedule_slots', :m_slots), ('holidays', :m_holidays), ('guides', :m_guides), ('departures', :m_departures),
  ('bookings', :m_bookings), ('payments', :m_payments), ('expenses', :m_expenses), ('guide_counts', :m_counts),
  ('guide_payments', :m_gpayments);

select setseed(0.4242);

-- Generadores de gente y textos inventados (viven solo en esta sesión).
create function pg_temp.pick(a text[]) returns text language sql volatile as
$$ select a[1 + floor(random() * array_length(a, 1))::int] $$;

create function pg_temp.first_name() returns text language sql volatile as
$$ select pg_temp.pick(array['Lucas','Martina','Mateo','Sofía','Benjamín','Valentina','Joaquín','Camila','Santiago','Julieta',
  'Tomás','Agustina','Nicolás','Florencia','Franco','Lucía','Emiliano','Milagros','Facundo','Abril','Bruno','Carolina',
  'Ezequiel','Daniela','Gonzalo','Paula','Ignacio','Rocío','Maximiliano','Natalia','Lautaro','Micaela','Federico','Brenda',
  'Ramiro','Ailén','Bautista','Candela','Leandro','Romina']) $$;

create function pg_temp.last_name() returns text language sql volatile as
$$ select pg_temp.pick(array['Acosta','Benítez','Castro','Domínguez','Escobar','Fernández','Giménez','Herrera','Ibarra','Juárez',
  'Luna','Medina','Núñez','Ojeda','Paz','Quiroga','Ramos','Sosa','Torres','Vega','Aguirre','Bravo','Correa','Díaz','Flores',
  'Godoy','Ledesma','Moyano','Navarro','Ortiz','Peralta','Rojas','Silva','Toledo','Vera','Ybarra','Zapata','Molina',
  'Cabrera','Suárez']) $$;

create function pg_temp.phone() returns text language sql volatile as
$$ select '2615' || lpad(floor(random() * 1000000)::int::text, 6, '0') $$;

create function pg_temp.expense_detail(cat text) returns text language sql volatile as
$$ select case cat
  when 'sueldos' then pg_temp.pick(array['Sueldo personal de base','Adelanto de sueldo administración','Sueldo encargado de caballos','Aguinaldo parcial'])
  when 'termas' then pg_temp.pick(array['Entradas termas grupo','Reserva termas','Termas pasajeros del día'])
  when 'comida' then pg_temp.pick(array['Almuerzos del día','Carne y verdura','Provisiones para almuerzos','Panadería','Bebidas'])
  when 'alquiler' then pg_temp.pick(array['Alquiler del predio','Alquiler de equipos'])
  when 'transporte' then pg_temp.pick(array['Traslado de pasajeros','Combi contratada','Remís'])
  when 'nafta' then pg_temp.pick(array['Nafta combis','Nafta camioneta','Gasoil'])
  when 'servicios' then pg_temp.pick(array['Luz','Internet','Agua','Gas','Seguro de actividades'])
  else pg_temp.pick(array['Reparación de equipos de rafting','Compra de cascos','Mantenimiento de caballos','Botiquín','Publicidad','Limpieza','Papelería'])
end $$;

------------------------------------------------------------------------------------------------------------
-- 1. Ajustes: actividades, adicionales, cuentas, temporadas, horarios, feriados a mano
------------------------------------------------------------------------------------------------------------
-- Las que ya existen por nombre se reusan (no se tocan precios ni tarifas). Trekking sigue sin tarifa de guía.
insert into public.activities (name, price_cents, capacity, guide_rate_cents, created_by) values
  ('Kayak', 2200000, 16, 1100000, :'admin'),
  ('Tirolesa', 2000000, 10, 1000000, :'admin')
on conflict do nothing;

insert into public.extras (name, price_cents, created_by) values
  ('Fotos y video', 600000, :'admin'),
  ('Merienda', 700000, :'admin'),
  ('Alquiler de equipo', 500000, :'admin')
on conflict do nothing;

insert into public.accounts (label, holder_name, alias, created_by) values
  ('Mercado Pago (ejemplo)', 'Titular de ejemplo dos', 'base.mp.ejemplo', :'admin'),
  ('Banco Provincia (ejemplo)', 'Titular de ejemplo tres', 'base.prov.ejemplo', :'admin');

-- Noviembre no tiene temporada en el seed base (arranca el 1/12): se agrega para que la agenda tenga horarios.
insert into public.seasons (name, starts_on, ends_on, created_by)
values ('Primavera 2026', date '2026-11-01', date '2026-11-30', :'admin');

-- 3 a 5 horarios por actividad, en las dos temporadas (suma a los 12:00/14:30/17:00 que ya existen).
insert into public.schedule_slots (season_id, activity_id, start_time, created_by)
select se.id, a.id, v.t::time, :'admin'
from public.seasons se
join (values
  ('Rafting','10:00'),('Rafting','12:00'),('Rafting','14:30'),('Rafting','17:00'),
  ('Cabalgata','12:00'),('Cabalgata','14:30'),('Cabalgata','17:00'),
  ('Trekking','09:00'),('Trekking','11:00'),('Trekking','15:00'),
  ('Rappel','10:00'),('Rappel','12:00'),('Rappel','15:00'),('Rappel','17:00'),
  ('Kayak','10:00'),('Kayak','12:30'),('Kayak','16:00'),
  ('Tirolesa','11:00'),('Tirolesa','14:00'),('Tirolesa','16:30')
) as v (act, t) on true
join public.activities a on lower(a.name) = lower(v.act)
where se.name in ('Primavera 2026', 'Verano 2026-27')
on conflict do nothing;

insert into public.holidays (date, name, created_by) values
  (date '2026-12-07', 'Día no laborable (ejemplo)', :'admin'),
  (date '2027-01-02', 'Fin de semana largo (ejemplo)', :'admin')
on conflict do nothing;

------------------------------------------------------------------------------------------------------------
-- 2. Guías: 8 nuevos (1 inactivo) + los que ya hay
------------------------------------------------------------------------------------------------------------
insert into public.guides (full_name, phone, active, created_at, created_by)
select pg_temp.first_name() || ' ' || pg_temp.last_name(), pg_temp.phone(), i <> 5,
  timestamptz '2026-10-15 12:00-03' + i * interval '1 day', :'admin'
from generate_series(1, 8) i;

------------------------------------------------------------------------------------------------------------
-- 3. Reservas por día y salidas
------------------------------------------------------------------------------------------------------------
-- Por día: cantidad de reservas (más en fines de semana y feriados, enero y fin de año fuertes, el futuro algo más
-- vacío), repartidas entre los horarios con pesos al azar (algunos horarios se llenan, otros quedan vacíos).
-- La salida existe solo si tiene al menos una reserva (como en la app: se crea con la primera).
create temp table t_bk on commit drop as
with days as materialized (
  select dd.date,
    round(
      (case when dd.date < date '2026-12-01' then 6.7 when dd.date < date '2026-12-20' then 9.6
            when dd.date < date '2027-01-01' then 13.4 else 14.5 end)
      * (case when h.id is not null then 1.7
              else (case extract(isodow from dd.date) when 6 then 1.9 when 7 then 1.5 when 5 then 1.1
                                                       when 3 then .7 when 4 then .7 else .6 end) end)
      * (case when dd.date > :'today'::date then 1 - .35 * least(1, (dd.date - :'today'::date) / 45.0) else 1 end)
      * (0.65 + random() * 0.7)
    )::int as n
  from (select d::date as date from generate_series(timestamp '2026-11-01', timestamp '2027-01-15', interval '1 day') d) dd
  left join public.holidays h on h.date = dd.date and h.active
),
slots as materialized (
  select dd.date, s.activity_id, s.start_time, a.capacity, a.price_cents,
    (case a.name when 'Rafting' then 1.5 when 'Cabalgata' then 1.1 when 'Trekking' then .7 when 'Rappel' then .8
                 when 'Kayak' then .8 else .9 end)
    * (case when s.start_time < time '10:00' then .6 when s.start_time < time '13:30' then 1.2
            when s.start_time < time '16:00' then 1.0 else .6 end)
    * (0.3 + power(random(), 2) * 1.7) as w
  from days dd
  join public.seasons se on dd.date between se.starts_on and se.ends_on
  join public.schedule_slots s on s.season_id = se.id
  join public.activities a on a.id = s.activity_id and a.active
),
cum as (
  select slots.*,
    coalesce(sum(w) over (partition by date order by activity_id, start_time rows between unbounded preceding and 1 preceding), 0)
      / sum(w) over (partition by date) as lo,
    sum(w) over (partition by date order by activity_id, start_time) / sum(w) over (partition by date) as hi
  from slots
),
picks as materialized (
  select dd.date, g.i, random() as r, random() as o, random() as rp
  from days dd cross join lateral generate_series(1, dd.n) g (i)
),
joined as (
  select p.date, c.activity_id, c.start_time, c.capacity, c.price_cents, p.o,
    case when rp < .12 then 1 when rp < .38 then 2 when rp < .62 then 3 when rp < .80 then 4 when rp < .90 then 5
         when rp < .94 then 6 when rp < .96 then 7 when rp < .97 then 8 when rp < .985 then 10 else 12 end as p0
  from picks p join cum c on c.date = p.date and p.r * 0.999999 >= c.lo and p.r * 0.999999 < c.hi
),
clip as (
  select j.*,
    coalesce(sum(p0) over (partition by date, activity_id, start_time order by o rows between unbounded preceding and 1 preceding), 0) as prev
  from joined j
)
-- La que no entra se recorta al lugar que queda; el 20% pasa igual (administración puede pasarse con aviso).
select date, activity_id, start_time, price_cents,
  ((date + start_time) at time zone 'America/Argentina/Buenos_Aires') as dep_ts, pax
from (
  select clip.*, case when prev + p0 <= capacity then p0 when random() < .2 then p0
                      when capacity - prev >= 1 then (capacity - prev)::int end as pax
  from clip
) x
where pax is not null;

-- No se les cargan reservas a salidas que ya existen (las del seed base).
delete from t_bk b where exists (
  select 1 from public.departures d where d.activity_id = b.activity_id and d.date = b.date and d.start_time = b.start_time
);

insert into public.departures (activity_id, date, start_time, created_at, created_by)
select activity_id, date, start_time, least(now(), min(dep_ts) - interval '10 days'), :'admin'
from t_bk
group by activity_id, date, start_time
order by date, start_time, activity_id;

------------------------------------------------------------------------------------------------------------
-- 4. Reservas
------------------------------------------------------------------------------------------------------------
-- Reservas que ocupan cupo (las de t_bk) más "gemelas" que no ocupan (canceladas y pendientes vencidas, ~14%).
insert into public.bookings (
  departure_id, holder_name, holder_phone, holder_email, passengers, unit_price_cents, status, hold_expires_at,
  notes, cancelled_at, cancelled_by, cancel_reason, created_at, created_by
)
with occ as materialized (
  select d.id as dep_id, t.date, t.start_time, t.activity_id, t.price_cents, t.dep_ts, 'occ'::text as kind, t.pax
  from t_bk t
  join public.departures d
    on d.id > :m_departures and d.activity_id = t.activity_id and d.date = t.date and d.start_time = t.start_time
),
tw as materialized (
  select dep_id, date, start_time, activity_id, price_cents, dep_ts, 'twin'::text as kind, 1 + floor(random() * 4)::int as pax
  from occ where random() < .14
),
b2 as materialized (
  select u.*, random() as u1, random() as u2, random() as u3, random() as u4,
    pg_temp.first_name() as fn, pg_temp.last_name() as ln
  from (select * from occ union all select * from tw) u
),
b3 as (
  select b2.*,
    case when kind = 'occ' then
           case when dep_ts <= now() then (case when u1 < .93 then 'done' else 'no_show' end)
                else (case when u1 < .90 then 'confirmed' else 'pending' end) end
         else (case when u1 < .62 then 'cancelled' else 'pending_expired' end) end as st,
    least(-ln(1.0 - u4) * 9 + 0.1, 55) * interval '1 day' as lead_d
  from b2
),
b4 as (
  select b3.*,
    case st
      -- por verificar y todavía retenida: la cargaron en las últimas 48 horas
      when 'pending' then now() - interval '1 hour' - u2 * interval '45 hours'
      -- vencida: pasaron más de 48 horas desde que se cargó
      when 'pending_expired' then least(dep_ts - interval '2 days' - lead_d, now() - interval '50 hours' - u3 * interval '15 days')
      else case when dep_ts - lead_d > now() - interval '30 minutes' then now() - interval '1 hour' - power(u3, 1.5) * interval '35 days'
                else dep_ts - lead_d end
    end as created
  from b3
)
select
  dep_id,
  fn || ' ' || ln,
  pg_temp.phone(),
  case when random() < .4 then lower(regexp_replace(translate(fn || ln, 'ÁÉÍÓÚáéíóúñÑ', 'AEIOUaeiounN'), '[^a-zA-Z]', '', 'g'))
         || floor(random() * 100)::int || '@example.com' end,
  pax,
  -- el precio se congela al crear: lo cargado antes del 1/12 salió 10% más barato
  case when created < timestamptz '2026-12-01 00:00-03' then (round(price_cents * 0.9 / 10000) * 10000)::bigint else price_cents end,
  case st when 'pending_expired' then 'pending' else st end,
  case when st in ('pending', 'pending_expired') then created + interval '48 hours' end,
  case when random() < .08 then pg_temp.pick(array['Llegan 15 minutos tarde','Cumpleaños del titular','Viajan con niños','Piden factura','Necesitan transporte desde Mendoza']) end,
  case when st = 'cancelled' then created + greatest((least(dep_ts, now()) - created) * u3, interval '1 minute') end,
  case when st = 'cancelled' then :'admin'::uuid end,
  case when st = 'cancelled' then pg_temp.pick(array['Cambio de planes','Mal clima','Se enfermó el titular','No llegan a la fecha','Reprogramó con otra fecha']) end,
  created,
  :'admin'::uuid
from b4;

-- Adicionales: ~45% de las reservas llevan alguno, con la cantidad entre 1 y los pasajeros.
insert into public.booking_extras (booking_id, extra_id, quantity, unit_price_cents)
select b.id, e.id,
  case when random() < .6 then b.passengers else 1 + floor(random() * b.passengers)::int end,
  e.price_cents
from public.bookings b
cross join public.extras e
where b.id > :m_bookings and e.active
  -- "+ b.id * 0": sin referenciar a b, Postgres evalúa el random() una vez por adicional (en el scan de extras) y no por reserva.
  and random() + b.id * 0 < (case e.name when 'Transporte' then .22 when 'Almuerzo' then .28 when 'Termas' then .10
                              when 'Fotos y video' then .12 when 'Merienda' then .08 else .07 end);

------------------------------------------------------------------------------------------------------------
-- 5. Pagos
------------------------------------------------------------------------------------------------------------
-- Perfil por estado: hechas casi todas pagas, no se presentó/cancelada con la seña, futuras con seña o parcial.
create temp table t_pr on commit drop as
with t_b as materialized (
  select s.id, s.effective_status as st, s.total_cents as tot, s.deposit_cents as dep, s.created_at, s.date,
    random() as u, random() as u2, random() as u3
  from public.booking_summaries s where s.id > :m_bookings
),
p as (
  select t_b.*,
    case st
      when 'done' then case when u < .50 then 'full1' when u < .88 then 'full2' when u < .96 then 'sena' else 'partial' end
      when 'no_show' then case when u < .85 then 'sena' else 'none' end
      when 'cancelled' then case when u < .85 then 'sena' else 'none' end
      when 'confirmed' then case when u < .15 then 'full1' when u < .80 then 'sena' when u < .88 then 'partial' else 'none' end
      when 'pending' then case when u < .15 then 'sena' else 'none' end
      else 'none' end as prof,
    least(:'today'::date, (created_at at time zone 'America/Argentina/Buenos_Aires')::date + floor(u2 * 3)::int) as d1
  from t_b
)
select id as booking_id, d1 as paid_on, case prof when 'full1' then tot else dep end as covered
from p where prof <> 'none'
union all
select id, greatest(d1, least(:'today'::date, date)), tot - dep from p where prof = 'full2'
union all
select id, least(:'today'::date, d1 + 1 + floor(u3 * 10)::int),
  least(tot - dep, greatest(10000, (round((tot - dep) * (0.2 + u3 * 0.6) / 10000) * 10000)::bigint))
from p where prof = 'partial';

insert into public.payments (
  booking_id, paid_on, method, account_id, covered_cents, discount_cents, created_at, created_by,
  voided_at, voided_by, void_reason
)
with q1 as materialized (
  select t.*, random() as um, random() as ua, random() as ud, random() as uv, random() as ut,
    (select array_agg(id order by id) from public.accounts where active) as accs
  from t_pr t
),
q2 as (
  select q1.*,
    case when um < .55 then 'transfer' when um < .85 then 'cash' else 'card' end as method,
    least(now() - interval '1 minute',
          ((paid_on + time '08:00') at time zone 'America/Argentina/Buenos_Aires') + ut * interval '10 hours') as created
  from q1
)
select booking_id, paid_on, method,
  -- transferencia exige cuenta destino; efectivo y tarjeta no llevan
  case when method = 'transfer' then accs[1 + case when ua < .5 then 0 when ua < .8 then 1 else 2 end] end,
  covered,
  case when ud < .10 then (covered * (array[5, 10, 10, 15, 20])[1 + floor(random() * 5)::int] + 50) / 100 else 0 end,
  created, :'admin'::uuid,
  case when uv < .02 then least(now(), created + (1 + ut * 40) * interval '1 hour') end,
  case when uv < .02 then :'admin'::uuid end,
  case when uv < .02 then pg_temp.pick(array['Se cargó dos veces','Monto mal cargado','La transferencia no llegó','Medio de pago equivocado']) end
from q2;

-- Un pago anulado suele tener su reemplazo corregido (60%): se anula, no se borra.
insert into public.payments (booking_id, paid_on, method, account_id, covered_cents, discount_cents, created_at, created_by)
select booking_id, paid_on, method, account_id, covered_cents, discount_cents, voided_at, :'admin'::uuid
from public.payments
where id > :m_payments and voided_at is not null and random() < .6;

------------------------------------------------------------------------------------------------------------
-- 6. Egresos: ~55 por mes entre el 1/9 y hoy
------------------------------------------------------------------------------------------------------------
insert into public.expenses (
  spent_on, category, amount_cents, detail, activity_id, created_at, created_by, voided_at, voided_by, void_reason
)
with e1 as materialized (
  select g.i, random() as r, random() as r2, random() as r3, random() as r4, random() as r5,
    :'today'::date - floor(random() * (:'today'::date - date '2026-09-01'))::int as spent_on,
    (select array_agg(id order by id) from public.activities where name in ('Rafting','Cabalgata','Trekking','Rappel','Kayak','Tirolesa')) as acts
  from generate_series(1, 170) g (i)
),
e2 as (
  select e1.*,
    case when r < .15 then 'sueldos' when r < .29 then 'termas' when r < .49 then 'comida' when r < .505 then 'alquiler'
         when r < .62 then 'transporte' when r < .76 then 'nafta' when r < .84 then 'servicios' else 'otros' end as category
  from e1
)
select spent_on, category,
  (round((case category
      when 'sueldos' then 8000000 + r2 * 37000000 when 'termas' then 3000000 + r2 * 15000000
      when 'comida' then 600000 + r2 * 8400000 when 'alquiler' then 25000000 + r2 * 10000000
      when 'transporte' then 2000000 + r2 * 13000000 when 'nafta' then 1000000 + r2 * 5000000
      when 'servicios' then 1500000 + r2 * 10500000 else 500000 + r2 * 7500000 end) / 10000) * 10000)::bigint,
  case when category = 'otros' or r3 < .75 then pg_temp.expense_detail(category) end,
  case when category in ('termas', 'comida', 'transporte', 'nafta') and r4 < .55 or category = 'sueldos' and r4 < .25
       then acts[1 + floor(r5 * array_length(acts, 1))::int] end,
  least(now(), ((spent_on + time '09:00') at time zone 'America/Argentina/Buenos_Aires') + r5 * interval '8 hours'),
  :'admin'::uuid,
  case when r4 > .97 then least(now(), ((spent_on + time '18:00') at time zone 'America/Argentina/Buenos_Aires') + r5 * interval '30 hours') end,
  case when r4 > .97 then :'admin'::uuid end,
  case when r4 > .97 then pg_temp.pick(array['Se cargó dos veces','Monto mal cargado','Gasto cargado a otro mes']) end
from e2;

------------------------------------------------------------------------------------------------------------
-- 7. Guías: bajadas por día y liquidaciones semanales
------------------------------------------------------------------------------------------------------------
-- Bajadas del día = una por cada ~4 personas de cada salida realizada, repartidas entre los guías que ese día
-- trabajan y están habilitados para la actividad (determinístico por hash). Los inactivos solo en la primera quincena.
insert into public.guide_counts (guide_id, work_date, activity_id, runs, unit_rate_cents, created_at, created_by)
with act_days as (
  select d.date, d.activity_id, sum(ceil(s.occ / 4.0))::int as runs
  from public.departures d
  join (
    select departure_id, sum(passengers) as occ from public.bookings
    where status = 'done' and id > :m_bookings group by departure_id
  ) s on s.departure_id = d.id
  join public.activities a on a.id = d.activity_id and a.active and a.guide_rate_cents > 0
  where d.id > :m_departures and d.date < :'today'::date
  group by d.date, d.activity_id
),
elig as (
  select g.id as guide_id, ad.date, ad.activity_id,
    row_number() over (partition by ad.date, ad.activity_id order by md5(g.id::text || ad.date::text || ad.activity_id::text)) as rn,
    count(*) over (partition by ad.date, ad.activity_id) as n
  from public.guides g
  join act_days ad on true
  where g.user_id is null and g.id <> 5
    and (g.active or (g.id > :m_guides and ad.date < date '2026-11-15'))
    and get_byte(decode(md5(g.id::text || '-' || ad.date::text), 'hex'), 0) < 192
    and get_byte(decode(md5(g.id::text || '-a' || ad.activity_id::text), 'hex'), 0) < 140
),
runs as (
  select ad.date, ad.activity_id, k
  from act_days ad cross join lateral generate_series(1, ad.runs) k
),
assigned as (
  select e.guide_id, r.date, r.activity_id, count(*)::int as runs
  from runs r join elig e on e.date = r.date and e.activity_id = r.activity_id and e.rn = 1 + ((r.k - 1) % e.n)
  group by e.guide_id, r.date, r.activity_id
)
select a.guide_id, a.date, a.activity_id, a.runs,
  -- tarifa congelada: lo trabajado antes del 1/12 se pagó 10% menos
  case when a.date < date '2026-12-01' then (round(act.guide_rate_cents * 0.9 / 10000) * 10000)::bigint else act.guide_rate_cents end,
  ((a.date + time '21:00') at time zone 'America/Argentina/Buenos_Aires') + random() * interval '2 hours',
  :'admin'::uuid
from assigned a join public.activities act on act.id = a.activity_id;

-- Liquidación semanal (viernes de corte, se paga el sábado): cierra todo lo pendiente hasta el corte de cada guía,
-- salvo ~12% que se saltea y queda para la semana siguiente. Los últimos ~5 días quedan pendientes.
do $$
declare
  v_to date;
  v_today date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
  v_counts bigint := (select max_id from seed_heavy.marks where tbl = 'guide_counts');
  v_gp bigint := (select max_id from seed_heavy.marks where tbl = 'guide_payments');
  v_void bigint;
begin
  for v_to in select d::date from generate_series(date '2026-11-06', v_today - 5, interval '7 days') d loop
    with pending as materialized (
      select guide_id, sum(subtotal_cents)::bigint as amt
      from public.guide_counts
      where id > v_counts and guide_payment_id is null and work_date <= v_to
      group by guide_id
      having sum(subtotal_cents) > 0 and random() > .12
    ),
    ins as (
      insert into public.guide_payments (guide_id, period_to, paid_on, method, amount_cents, created_at, created_by)
      select guide_id, v_to, v_to + 1, case when random() < .7 then 'cash' else 'transfer' end, amt,
        ((v_to + 1 + time '10:00') at time zone 'America/Argentina/Buenos_Aires') + random() * interval '3 hours',
        '11111111-1111-4111-8111-111111111111'
      from pending
      returning id, guide_id
    )
    update public.guide_counts c set guide_payment_id = ins.id
    from ins
    where c.guide_id = ins.guide_id and c.id > v_counts and c.guide_payment_id is null and c.work_date <= v_to;
  end loop;

  -- Un pago anulado: conserva su monto y reabre sus conteos (como void_guide_payment).
  select id into v_void from public.guide_payments
  where id > v_gp and period_to = date '2026-11-20' order by guide_id limit 1;
  if v_void is not null then
    update public.guide_payments
    set voided_at = now(), voided_by = '11111111-1111-4111-8111-111111111111',
        void_reason = 'Se pagó de más, se vuelve a liquidar'
    where id = v_void;
    update public.guide_counts set guide_payment_id = null where guide_payment_id = v_void;
  end if;
end
$$;

analyze public.departures, public.bookings, public.booking_extras, public.payments, public.expenses,
  public.guides, public.guide_counts, public.guide_payments, public.schedule_slots;

commit;

select 'activities' as tabla, count(*) as filas from public.activities
union all select 'extras', count(*) from public.extras
union all select 'accounts', count(*) from public.accounts
union all select 'seasons', count(*) from public.seasons
union all select 'schedule_slots', count(*) from public.schedule_slots
union all select 'holidays', count(*) from public.holidays
union all select 'guides', count(*) from public.guides
union all select 'departures', count(*) from public.departures
union all select 'bookings', count(*) from public.bookings
union all select 'booking_extras', count(*) from public.booking_extras
union all select 'payments', count(*) from public.payments
union all select 'expenses', count(*) from public.expenses
union all select 'guide_counts', count(*) from public.guide_counts
union all select 'guide_payments', count(*) from public.guide_payments;
