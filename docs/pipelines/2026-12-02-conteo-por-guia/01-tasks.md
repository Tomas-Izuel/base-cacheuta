# 01 · Tareas: anotar bajadas por guía

Ver `00-plan.md`. Nadie escribe tests. Verificación de cada tarea: `pnpm typecheck` y `pnpm lint`
(el repo usa **pnpm**, nunca npm). Los agentes de desarrollo no escriben migraciones ni tocan
`src/lib/database.types.ts`.

Orden: **T1 → (T2 backend ∥ T3 frontend)**. Todo va en un mismo commit: la migración elimina RPC que el
código actual llama.

---

## T1 · Migración `guide_day_counts` (carril `schema`, **hilo principal**)

Skills: `supabase:supabase`, `supabase:supabase-postgres-best-practices`.
Archivo: migración nueva con `supabase migration new guide_day_counts`. Después `pnpm db:types`.

Contenido: el SQL de `00-plan.md` sección 6, completo:

1. `create function public.set_guide_day_counts(bigint, date, jsonb)` + `revoke` de `public, anon` +
   `grant` a `authenticated`.
2. `create or replace function public.guide_day_totals(date)` con la forma nueva (misma firma).
3. `drop function` de `add_guide_count`, `update_guide_count`, `delete_guide_count`.

Sin índice único, sin migración de datos (decisión 5.1 del plan; en local hay 0 pendientes).

Aceptación, probada a mano en local antes de commitear:

| Caso | Resultado |
|---|---|
| Guía sin nada, `[{rafting:3},{cabalgata:2}]` | Dos renglones pendientes con la tarifa actual |
| Mismo guía, `[{rafting:5},{cabalgata:2}]` | Rafting pasa a 5 con la **misma** tarifa congelada; cabalgata no se escribe |
| `[{rafting:0}]` | Se borra el renglón pendiente de rafting; cabalgata intacta |
| Rafting con 2 pagadas, `[{rafting:5}]` | Renglón pendiente de 3; las pagadas intactas |
| Rafting con 2 pagadas, `[{rafting:1}]` | `count_closed` con `detail` `{activityId, paidRuns: 2}`; no se escribe nada (tampoco las otras actividades del mismo llamado) |
| Guía desactivado: bajar o poner 0 | Funciona |
| Guía desactivado: subir | `guide_inactive` |
| Actividad desactivada o con tarifa 0: subir | `activity_inactive` / `rate_not_set` con `detail.activityId` |
| Fecha de mañana (hora argentina) | `future_date` |
| Usuario no admin, o `anon` | `not_authorized` / sin permiso de `execute` |
| Pagar 2 de rafting, anotar total 5, anular el pago | La anulación funciona; quedan dos renglones pendientes (2 y 3); `guide_day_totals` los muestra como una línea de 5 |
| Después, `[{rafting:4}]` | Un solo renglón pendiente de 4 |
| `guide_day_totals` | Por guía: `runs`, `subtotalCents`, y `activities[]` con `runs`, `paidRuns`, `subtotalCents`, `pendingCents`, `pendingRateCents` |

No hacer: tocar `pay_guide`, `void_guide_payment`, `guide_settlement` ni la tabla.

---

## T2 · Backend (carril `backend`, `senior-backend-engineer`)

Skills: `supabase:supabase`, `ponytail`.
Depende de: T1 (tipos regenerados).

**Archivos propios**: `src/models/guides.schema.ts`, `src/models/guides.model.ts`, `src/models/types.ts`,
`src/controllers/guides.controller.ts`, `src/controllers/guides.actions.ts`, `src/lib/errors.ts`.
**No tocar**: `src/views/**`, `src/app/**`, `supabase/**`, `src/lib/database.types.ts`.

### Contratos (descritos, no código)

`src/models/types.ts`, tipos nuevos:

- `GuideDayLine`: `activityId`, `activityName`, `runs` (total del día), `paidRuns`, `subtotalCents`,
  `pendingCents`, `pendingRateCents` (`number | null`: tarifa congelada del pendiente; null si no hay).
- `GuideDay`: `guideId`, `fullName`, `active`, `runs`, `subtotalCents`, `lines: GuideDayLine[]`.

`GuideCount` se queda (lo usa la liquidación).

`src/models/guides.schema.ts`: `guideDayCountsSchema` reemplaza a `guideCountSchema`
(y `GuideDayCountsInput` a `GuideCountInput`):

- `guideId`: `selectedId("Elegí el guía.")`.
- `workDate`: el `pastOrTodayDate` que ya tenía `guideCountSchema`, con sus dos mensajes.
- `counts`: arreglo de al menos un elemento, cada uno `activityId` (`selectedId`) y `runs`:
  `wholeNumber(<mensaje>, 0)` con `.max(50, <mensaje>)`. Mensajes en español que digan qué hacer, por
  ejemplo "Ingresá cuántas bajadas hizo en el día; 0 si no hizo ninguna." y "Revisá la cantidad: no pueden
  ser más de 50 bajadas de una actividad en un día.". Reusar los helpers de `fields.schema.ts`; no crear
  otros.

`src/models/guides.model.ts`:

- Nueva `setDayCounts(v)` → RPC `set_guide_day_counts` (`p_guide_id`, `p_work_date`, `p_counts` como
  arreglo de `{ activityId, runs }`). Devuelve `void`; los errores suben tal cual.
- `dayTotals(date)` pasa a devolver, por guía, `guideId`, `runs`, `subtotalCents` y `activities`
  (`GuideDayLine[]`).
- Se eliminan `addCount`, `updateCountRuns`, `deleteCount`, `listCountsByDate` y la constante
  `DAY_COUNTS_LIMIT`.

`src/controllers/guides.controller.ts`, `getGuideCounts(date)` devuelve:

- `guides: GuideDay[]`: los guías activos más los desactivados que tengan líneas ese día, todos juntos por
  nombre (`localeCompare` con `"es"`). Los que no tienen nada: `runs` 0, `subtotalCents` 0, `lines` vacío.
  Los totales vienen de la RPC; el controller solo junta, no suma.
- `activities`: como hoy (activas con tarifa mayor a 0, por nombre): `id`, `name`, `guideRateCents`.

`src/controllers/guides.actions.ts`:

- Nueva `setGuideDayCounts(input: GuideDayCountsInput): Promise<ActionResult>`: `requireRole("admin")`,
  `safeParse` (errores con `invalidInput`, que ya arma `counts.<i>.runs`), `setDayCounts`, `refresh()`.
- Errores de la RPC: si el `detail` trae `activityId` (`count_closed`, `activity_inactive`,
  `rate_not_set`), devolver el mensaje en `fieldErrors` bajo `counts.<i>.runs`, con `i` = posición de esa
  actividad en lo enviado. El resto (`guide_inactive`, `future_date`, `not_authorized`) sin `fieldErrors`:
  el diálogo no tiene esos campos y el mensaje se perdería.
- Se eliminan `addGuideCount`, `updateGuideCount`, `deleteGuideCount`, `runsSchema` y, de
  `FIELD_OF_CODE`, las entradas `rate_not_set`, `activity_inactive`, `guide_inactive`, `future_date`
  (queda `future_payment_date`, que usa `payGuide`).
- El contexto de `failure` lleva solo ids (`action`, `actorId`, `guideId`).

`src/lib/errors.ts`: reescribir el texto de `count_closed` para el caso nuevo, por ejemplo "Esas bajadas ya
están pagadas: no pueden ser menos. Para corregirlas, anulá el pago en Liquidación.". No agregar códigos.

### Aceptación

- Solo admin: otro rol no pasa de `requireRole`.
- Ninguna suma de plata en TypeScript: totales y subtotales salen de `guide_day_totals`.
- Un día futuro (hora argentina) se rechaza en Zod con su mensaje.
- `grep` de los nombres eliminados no devuelve nada en `src/` (salvo vistas que borra T3).
- `pnpm typecheck` y `pnpm lint` limpios en sus archivos.

No hacer: tests, migraciones, tocar la liquidación, agregar paginación u opciones nuevas.

---

## T3 · Frontend (carril `frontend`, `frontend-react-craftsman`)

Skills: `impeccable` (hereda `DESIGN.md` y la dirección ya decidida; no se rediseña), `ponytail`.
Depende de: los contratos de T2 (puede arrancar en paralelo).

**Archivos propios**: `src/views/guides/count-view.tsx` (se reescribe el cuerpo),
`src/views/guides/day-counts-dialog.tsx` (nuevo); **se borran** `src/views/guides/add-count-form.tsx` y
`src/views/guides/count-row.tsx`.
**No tocar**: `src/models/**`, `src/controllers/**`, `src/app/**`, `src/views/shared/**` (el
`QuantityStepper` ya acepta `min` y `max`), `src/views/guides/guide-row.tsx` (es de Ajustes), la
liquidación.

### Qué construir (plan 7.1)

`count-view.tsx` (sigue siendo Server Component, cero fetch). `CountViewData` pasa a ser `date`, `today`,
`guides: GuideDay[]`, `activities`. Se conservan `GuidesNav`, el encabezado con el día y la navegación
entre días.

- Una tarjeta por elemento de `guides`, en el orden que llega. Reusar el armado actual de la tarjeta
  (`surface`, `HolderAvatar`, chip "Desactivado").
- Subtítulo: "N bajadas · $X" con `Money` (valores del servidor) o "Sin bajadas anotadas".
- Botón que abre el editor: "Anotar bajadas" sin líneas, "Corregir" con líneas. No se muestra si no habría
  ninguna fila para editar (guía sin líneas y sin actividades ofrecidas).
- Una línea por `GuideDayLine`, solo lectura: `ActivityPill`, "N bajadas" (singular con 1), `Money` del
  subtotal, chip "Pagado" si `paidRuns === runs`, o "N pagadas" si `0 < paidRuns < runs`.
- Vacíos: los dos `EmptyState` actuales (sin guías activos y sin líneas; sin actividades con tarifa). Se
  elimina el de "Usá la barra de arriba".

`day-counts-dialog.tsx` (cliente): `FormDialog` + `DialogForm` + `useActionForm` con
`guideDayCountsSchema` y la action `setGuideDayCounts`. No crear otro diálogo ni otro hook.

- Título "Bajadas de <nombre>"; descripción con el día (`formatDayLong`).
- Filas: las `activities` ofrecidas, por nombre, más las líneas del guía cuya actividad ya no se ofrece.
  Valor inicial = `runs` de la línea, o 0.
- Cada fila: `FormField` + `Controller` en `counts.<i>.runs` (patrón de `extras.${i}.quantity` en
  `new-booking-form.tsx`), con `ActivityPill`, la tarifa que aplica (`pendingRateCents ?? guideRateCents`,
  "por bajada"), "N ya pagadas" si `paidRuns > 0`, y `QuantityStepper` con `min = paidRuns` y
  `max = 50`. Si el guía está desactivado o la actividad ya no se ofrece, `max` = el total actual.
- Total en vivo "N bajadas · $X" arriba de los botones, con `useWatch`. Fórmula de la vista previa por
  fila: número sin cambios → `subtotalCents` de la línea; cambiado →
  `(subtotalCents − pendingCents) + (runs − paidRuns) × tarifa`. Es lo único que se calcula en el cliente.
- Botón "Guardar bajadas"; al guardar: `toast.success`, cerrar. La página se refresca sola.
- El error de cada fila va bajo su stepper (mensaje de Zod o del servidor, con `aria-describedby` y
  `aria-invalid` que ya da `FormField`); el error general, en el `FormAlert` de `DialogForm`.

### Aceptación

- Cargar a un guía tres actividades es abrir un diálogo y guardar una vez.
- Reabrir muestra lo cargado; subir o bajar y guardar deja una sola línea por actividad.
- Con bajadas pagadas, el stepper no baja de ese número con los botones, y la leyenda lo explica.
- El diálogo entra en un celular de 360 px sin scroll horizontal; los objetivos táctiles son los del
  stepper actual.
- Ningún import de `@/models/*.model` ni de `@supabase/*` en las vistas (el esquema Zod y los tipos sí).
- No quedan referencias a `AddCountForm`, `CountRow`, `addGuideCount`, `updateGuideCount`,
  `deleteGuideCount`.
- `pnpm typecheck` y `pnpm lint` limpios una vez que T2 terminó.

No hacer: tests, selector de guía aparte, edición en línea, reordenar tarjetas según lo cargado, cartel de
"cambió la tarifa", cambios en `src/views/shared/`.
