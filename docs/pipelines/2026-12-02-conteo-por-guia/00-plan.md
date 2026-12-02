# 00 · Plan: anotar bajadas por guía

Fecha: 2026-12-02. Entrega 1 (vence 2026-12-10). Estado: **propuesta, falta aprobación**.

## 1. Problema y contexto

Pedido: "estaría bien que se puedan apilar bajadas de un mismo guía, cambiar la UI del guía y permitir
cargar todas las bajadas de ese guía en el día".

Hoy `/guias/conteo/[fecha]` tiene una barra (guía, actividad, bajadas, Agregar) que inserta **un renglón
por envío**. Cargar el día de un guía con tres actividades son tres envíos, y si a la tarde hizo dos
bajadas más de rafting queda un segundo renglón de rafting. La oficina piensa al revés: "Fulano hoy hizo
5 de rafting y 2 de cabalgata".

Restricciones: MVC, plata en centavos enteros, sumas en RPC (en TypeScript solo la vista previa), lo
pagado no se toca, Zod con mensaje por regla, sin tests, ponytail. Usuarios de más de 50 años, PC e iPad.

## 2. Alcance

Entra en la entrega 1 ("conteo diario de bajadas"): es la misma pantalla, mejor resuelta. No cambia
`CLAUDE.md`: el conteo sigue siendo guía + actividad + cantidad, sin depender de las salidas, con la
tarifa congelada.

Fuera, a propósito:

- Orden de actividades propio de cada guía, o "actividades habituales". No hay columna de orden; se usa
  el orden por nombre que ya usa toda la app.
- Cargar varios guías a la vez (grilla guía × actividad). Con cuatro actividades y un puñado de guías, un
  guía por vez alcanza.
- Aviso de "cambió la tarifa" (ver 5.3: no hace falta).
- Tocar la liquidación (`guide_settlement`, `pay_guide`, `void_guide_payment`). No se modifican.

## 3. Lo que hay (hallazgos)

- `guide_counts` no tiene clave única. `add_guide_count` inserta siempre; `update_guide_count` y
  `delete_guide_count` trabajan por id de renglón y solo sobre pendientes.
- `pay_guide` toma `for update` la fila del guía y después cada conteo pendiente; `add_guide_count` espera
  por la FK. `void_guide_payment` **reabre** los conteos (`guide_payment_id = null`) sin tomar el candado
  del guía.
- Lecturas del día: `listCountsByDate` (renglones por PostgREST) + RPC `guide_day_totals` (totales por guía).
- Llamadores de lo que se reemplaza (grep completo): `addGuideCount` solo en `add-count-form.tsx`;
  `updateGuideCount` y `deleteGuideCount` solo en `count-row.tsx`; `listCountsByDate` y `dayTotals` solo en
  `guides.controller.ts`; `guideCountSchema` solo en esos mismos archivos. La liquidación no usa nada de esto.
- `guide-row.tsx` es la fila de Ajustes → Guías: **no tiene que ver** con esta pantalla y no se toca.
- Ya existen y se reusan: `FormDialog` + `DialogForm` (9 diálogos los usan; montan el contenido al abrir),
  `useActionForm`, `QuantityStepper` (acepta `min` y `max`), `HolderAvatar`, `ActivityPill`, `Money`,
  `EmptyState`. Campos anidados con RHF: patrón de `extras.${i}.quantity` en `new-booking-form.tsx`, y
  `invalidInput` ya arma rutas completas.
- **Datos locales** (solo lectura, `psql`): `guide_counts` tiene 2 filas, las dos pagadas, de actividades
  distintas. Cero pendientes y cero duplicados. No hay base de producción todavía.

Herramientas: skills `supabase:supabase` y `supabase:supabase-postgres-best-practices` cargadas. No
consulté el changelog de Supabase ni Context7: el cambio es plpgsql plano y patrones de RHF que ya están
en el repo.

## 4. Objeciones a la dirección propuesta

La dirección es buena. Tres ajustes, uno de fondo:

### 4.1 El índice único parcial rompe "anular un pago" — no lo recomiendo

Un índice único `(guide_id, work_date, activity_id) where guide_payment_id is null` parece la invariante
obvia, pero `void_guide_payment` reabre conteos. Caso real: miércoles al mediodía se le paga a un guía,
incluidas las 2 de rafting de esa mañana; a la tarde se le anotan 3 más (renglón pendiente); después se
anula el pago. Las 2 pagadas vuelven a pendientes y chocan con las 3: violación de único y el pago **no
se puede anular**.

Para sostener el índice, anular tendría que fusionar renglones. Si las tarifas congeladas difieren, la
fusión cambia plata sin que nadie lo pida, y volver a pagar ya no da el monto del pago anulado. Anular
tiene que devolver exactamente lo que había.

### 4.2 El número que se carga es el total del día, no "lo pendiente"

Propuesta original: el stepper edita solo la parte pendiente. Mejor: el stepper muestra **el total del día
de esa actividad** (lo que dice el cuaderno), con mínimo = lo ya pagado y la leyenda "2 ya pagadas". La
base calcula pendiente = total − pagado.

- Para la persona: no hay que restar de cabeza.
- Para la concurrencia: es inmune a la pantalla vieja. Si mientras el diálogo está abierto alguien paga
  esas bajadas, "pendiente = 3" las duplicaría; "total = 3" da el resultado correcto solo. Lo mismo si
  se anula un pago en el medio. No hace falta un parámetro `expected` como en `pay_guide`.

### 4.3 No hace falta selector de guía

La lista de guías activos **es** el selector: una tarjeta por guía, siempre en orden alfabético, con su
botón. Un select arriba sería un segundo camino a lo mismo.

## 5. Decisiones

### 5.1 Unicidad: opciones

| | A · Sin índice, fusión al guardar (**recomendada**) | B · Índice único parcial + fusión al anular |
|---|---|---|
| Invariante en Postgres | No hay invariante dura; la RPC deja un solo renglón pendiente por actividad cada vez que guarda | Sí |
| Anular un pago | No se toca, devuelve exactamente lo pagado | Hay que reescribir `void_guide_payment` para fusionar; con tarifas distintas cambia plata |
| Migración de datos | Ninguna | Fusionar duplicados antes del índice (hoy no hay) |
| Carrera anular ↔ guardar | Tolerada: a lo sumo quedan dos renglones, los totales dan bien | Error 23505 salvo que anular también tome el candado del guía |
| Costo | Una RPC nueva, una lectura ampliada | Lo mismo + reescribir una RPC de plata ya revisada |

Con A, la única forma de que queden dos renglones pendientes de la misma actividad y día es anular un
pago (o datos viejos). La pantalla del día los muestra sumados en una línea, y se funden en uno la
próxima vez que se cambie esa cantidad. En la liquidación ("Ver el detalle por día") se verían como dos
líneas hasta entonces: es verdad y es raro; no se toca.

### 5.2 RPC atómica `set_guide_day_counts`

Una transacción por guía y día. Recibe los totales del día por actividad; lo que no viene en la lista no
se toca.

- 0 (o igual a lo pagado) = no queda renglón pendiente.
- Total menor que lo pagado: error `count_closed` con la actividad en `detail`.
- **Si el total no cambió, no escribe nada**: guardar sin tocar una actividad nunca mueve plata.
- Subir exige guía activo, actividad activa y tarifa cargada; bajar o quitar se puede siempre (así se
  corrige a un guía desactivado, como hoy).
- Trabaja por id sobre los renglones que leyó, igual que `pay_guide`, para no llevarse puesto un conteo
  que una anulación reabra en el medio.

### 5.3 Tarifa: se conserva la congelada

Coincido con el instinto. Si ya hay un renglón pendiente, conserva su tarifa; solo un renglón nuevo toma
la tarifa actual. Es lo que hace hoy `update_guide_count` y lo que dice `CLAUDE.md` ("el conteo congela
la tarifa con la que se cargó"). Re-congelar al editar haría que corregir un número viejo le cambie el
precio a todas las bajadas de ese renglón.

Qué mostrar si la tarifa cambió entre cargas: **nada extra**. El editor muestra por actividad la tarifa
que se va a aplicar (la congelada si hay pendiente, la actual si no) y eso es exactamente lo que se
guarda. Sin cartel de aviso.

Caso límite aceptado: dos renglones pendientes con tarifas distintas (solo tras anular un pago). Al
cambiar esa cantidad se funden con la tarifa del más viejo; la vista previa ya lo muestra antes de
guardar. Sin tocar la cantidad, quedan como están.

### 5.4 Concurrencia con `pay_guide`

La RPC toma `for update` la fila del guía, primer paso, igual que `pay_guide`: los dos se serializan y
ninguno ve la mitad del otro. Mismo orden de candados (guía, después conteos), sin riesgo de deadlock.
Si el pago entra primero, el guardado posterior calcula contra lo ya pagado (4.2). Si el guardado entra
primero, `pay_guide` suma lo nuevo y, si no coincide con lo que vio la pantalla de pago, ya devuelve
`amount_changed`.

### 5.5 Borrar un conteo pendiente sigue estando bien

`CLAUDE.md` prohíbe borrar plata: pagos y reservas. Un conteo pendiente es un renglón del cuaderno, no un
pago; la migración original ya lo dice ("un conteo pendiente se corrige o se quita; uno pagado no"). Poner
una actividad en 0 borra su renglón pendiente. Lo pagado no se borra ni se edita nunca: solo se reabre
anulando el pago.

### 5.6 Lectura del día: se amplía `guide_day_totals`

Las sumas por guía y actividad (total, pagadas, pendiente, subtotal) las hace la base. Se reemplaza el
cuerpo de `guide_day_totals(p_date)` (misma firma, mismos grants) para que devuelva además las líneas por
actividad, y se elimina `listCountsByDate`: una sola lectura en vez de dos.

### 5.7 Qué se elimina (DRY)

- RPC: `add_guide_count`, `update_guide_count`, `delete_guide_count`.
- Modelo: `addCount`, `updateCountRuns`, `deleteCount`, `listCountsByDate`.
- Actions: `addGuideCount`, `updateGuideCount`, `deleteGuideCount`, `runsSchema`, y las entradas de
  `FIELD_OF_CODE` que solo servían a esos formularios (`rate_not_set`, `activity_inactive`,
  `guide_inactive`, `future_date`).
- Esquema: `guideCountSchema` y `GuideCountInput` (los reemplaza `guideDayCountsSchema`).
- Vistas: `add-count-form.tsx` y `count-row.tsx` enteros (barra de carga, "Corregir", "Quitar" y su
  `ConfirmDialog`).

El tipo `GuideCount` se queda: lo usa la liquidación.

## 6. SQL de la migración (la escribe el hilo principal)

`supabase migration new guide_day_counts`. Sin tabla nueva, sin índice, sin migración de datos.

```sql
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
```

Notas para quien la escriba:

- Es especificación sin ejecutar: probarla en local antes de commitear (caso nuevo, subir, bajar, poner 0,
  total menor que lo pagado, guía inactivo bajando y subiendo, y anular un pago con pendiente del mismo
  día). Después `supabase db advisors` y `pnpm db:types`.
- `invalid_counts` no se agrega a `MESSAGES`: Zod lo ataja antes; si llega, cae en el mensaje genérico.
- Sin índice nuevo: la lectura por `work_date` ya se hacía así y la tabla son unos miles de filas por
  temporada.

## 7. Arquitectura

| Capa | Qué cambia |
|---|---|
| Postgres | `set_guide_day_counts` nueva; `guide_day_totals` ampliada; se van tres RPC |
| `src/models` | `guideDayCountsSchema`; `setDayCounts`; `dayTotals` con el tipo nuevo; tipos en `types.ts` |
| `src/controllers` | `getGuideCounts` arma una tarjeta por guía; action `setGuideDayCounts` |
| `src/views/guides` | `count-view.tsx` (tarjetas) y `day-counts-dialog.tsx` (editor) |
| `src/app` | Sin cambios: la página ya llama al controller y pasa `data` |

### 7.1 Pantalla

Igual en PC, iPad y celular: una columna de tarjetas, una por guía.

- **Lista**: todos los guías activos, por nombre, siempre en el mismo lugar (no se reordenan al cargar).
  Al final de ese mismo orden alfabético entran los desactivados que tengan bajadas ese día, con el chip
  "Desactivado" que ya existe.
- **Tarjeta**: avatar, nombre, "N bajadas · $X" (de la base) o "Sin bajadas anotadas", y un botón: "Anotar
  bajadas" si no tiene nada, "Corregir" si ya tiene. Debajo, una línea por actividad, solo lectura:
  pastilla de la actividad, "N bajadas", subtotal, y chip "Pagado" (todas pagadas) o "2 pagadas" (parte).
- **Editor**: `FormDialog` + `DialogForm`, los que ya usan los otros diálogos. Elegido sobre la tarjeta
  expandida (estado nuevo y saltos de layout con varias tarjetas) y sobre el `Sheet` (el de cobrar tiene
  lógica propia de lado/abajo que no está compartida). Título: "Bajadas de <nombre>". Descripción: el día.
  Una fila por actividad activa con tarifa, por nombre: pastilla, "$ tarifa por bajada", "2 ya pagadas" si
  corresponde, y el `QuantityStepper` con el total del día (`min` = pagadas, `max` = 50). Al pie, antes
  de los botones, el total en vivo "N bajadas · $X". Botones: Cancelar y "Guardar bajadas".
- Actividades que el guía tiene anotadas ese día pero ya no se ofrecen (desactivadas o sin tarifa), y
  todas las filas de un guía desactivado: aparecen con `max` = su total actual, así solo se pueden bajar.
- **Vacíos**: sin guías activos ni bajadas, el `EmptyState` actual que manda a Ajustes → Guías. Sin
  actividades con tarifa, el `EmptyState` actual que manda a Actividades, arriba de la lista. Un día sin
  nada cargado no necesita cartel: la lista de guías con "Sin bajadas anotadas" y su botón ya es la
  invitación. Se va el texto "Usá la barra de arriba".
- **Vista previa** (lo único que se calcula en TypeScript): por fila, si el número no cambió, el subtotal
  que mandó la base; si cambió, plata pagada + (total − pagadas) × tarifa de la fila. Al guardar, la
  página se refresca y todo lo que se ve vuelve a ser de la base.

### 7.2 Errores

- Zod, bajo cada stepper: más de 50, o no es un número entero.
- `count_closed`, `activity_inactive`, `rate_not_set` traen la actividad: la action los devuelve en
  `counts.<i>.runs` y aparecen bajo ese stepper.
- `guide_inactive`, `future_date`, `not_authorized`: arriba del formulario (`FormAlert`). Importante: hoy
  `FIELD_OF_CODE` los manda a campos (`guideId`, `workDate`) que en el diálogo no existen; si no se sacan
  de ahí, el mensaje se pierde.

## 8. Transversal

- **Rol**: `requireRole("admin")` en la página (ya está), en el controller y en la action; `is_admin()`
  dentro de la RPC; `execute` revocado a `public` y `anon`.
- **Plata**: centavos enteros; subtotales por columna generada; nada pagado se modifica.
- **Fechas**: "hoy" en hora argentina, en Zod (`pastOrTodayDate`) y en la RPC.
- **Datos personales**: el contexto de error de la action lleva solo ids, como hoy.
- **Revalidación**: `refresh()` después de guardar, como el resto de las actions de guías.

## 9. Riesgos

- **Fecha**: faltan 8 días para la entrega 1 y esto reemplaza una pantalla que ya funciona. Es chico (una
  RPC, una lectura, un diálogo, y se borra más de lo que se agrega), pero toca plata de guías: la migración
  hay que probarla a mano en local, sobre todo "anular un pago con bajadas nuevas del mismo día". Si la
  entrega aprieta, esto se puede dejar para después del 10 sin romper nada: la pantalla actual sirve.
- **Despliegue**: la migración elimina RPC que el código viejo llama. Migración, backend y frontend van en
  el mismo commit.
- **Typecheck entre carriles**: backend y frontend trabajan en paralelo contra el contrato de
  `01-tasks.md`; el typecheck completo cierra recién con los dos terminados.

## 10. Preguntas abiertas

Ninguna que bloquee.
