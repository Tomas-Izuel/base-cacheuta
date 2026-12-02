# 02 · Desarrollo backend: anotar bajadas por guía (T2)

Fecha: 2026-12-02. Carril `backend`. Contra T1 ya aplicada (`set_guide_day_counts`, `guide_day_totals` ampliada).
Verificación: `pnpm typecheck` solo falla en vistas/página del carril frontend (esperado); `eslint` limpio en
`src/models`, `src/controllers`, `src/lib/errors.ts`. Sin tests.

## Archivos

- `src/models/types.ts`: `GuideDayLine`, `GuideDay` (`GuideCount` se queda, lo usa la liquidación).
- `src/models/guides.schema.ts`: `guideDayCountsSchema` / `GuideDayCountsInput` reemplazan a `guideCountSchema` / `GuideCountInput`.
- `src/models/guides.model.ts`: `setDayCounts(v): Promise<void>` (RPC `set_guide_day_counts`); `dayTotals(date)` devuelve
  `{guideId, runs, subtotalCents, activities: GuideDayLine[]}[]`. Eliminados `addCount`, `updateCountRuns`, `deleteCount`,
  `listCountsByDate`, `DAY_COUNTS_LIMIT`.
- `src/controllers/guides.controller.ts`: `getGuideCounts(date)` -> `{ guides: GuideDay[]; activities: {id, name, guideRateCents}[] }`.
- `src/controllers/guides.actions.ts`: `setGuideDayCounts(input): Promise<ActionResult>`. Eliminados `addGuideCount`,
  `updateGuideCount`, `deleteGuideCount`, `runsSchema` y de `FIELD_OF_CODE` `rate_not_set`, `activity_inactive`,
  `guide_inactive`, `future_date` (queda `future_payment_date`, de `payGuide`).
- `src/lib/errors.ts`: texto de `count_closed` reescrito. Sin códigos nuevos.

## Reglas y caminos de error

- Solo admin: `requireRole("admin")` en controller y action; `is_admin()` en la RPC.
- Zod: `guideId`, `workDate` (no futuro, hora argentina), `counts` (>= 1 elemento; `runs` entero 0..50 con un mensaje por regla).
  Errores con `invalidInput`: `counts.<i>.runs`, `counts.<i>.activityId`, `guideId`, `workDate`, `counts`.
- Errores de la RPC con actividad (`count_closed`, `activity_inactive`, `rate_not_set`): la action lee `detail.activityId`
  (ya parseado por `toDomainError`) y devuelve el mensaje en `fieldErrors["counts.<i>.runs"]`, `i` = posición en lo enviado.
  `guide_inactive`, `future_date`, `not_authorized`: solo `message` + `code`, sin `fieldErrors`.
- Contexto de log: `action`, `actorId`, `guideId`.
- Ninguna suma de plata en TypeScript. El controller solo junta: guías activos + desactivados con líneas ese día, orden
  `localeCompare(..., "es")`; sin nada = `runs` 0, `subtotalCents` 0, `lines` [].

## Decisiones

- Se reutilizó `failure()` (que ya devuelve `code` y `detail`) en vez de extender `rpcFailure`: la action nueva mapea por
  índice, no por código; `rpcFailure` queda para `payGuide` y `voidGuidePayment`.
- `counts: []` falla con "No hay actividades para anotar. Cargá la tarifa de las actividades en Ajustes." (clave `counts`,
  sin input propio; el diálogo no debería poder mandarlo vacío si hay actividades).

## Schema pedido al hilo principal

Ninguno.
