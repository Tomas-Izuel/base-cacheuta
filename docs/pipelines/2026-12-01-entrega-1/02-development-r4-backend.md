# R4 backend · T17 Backend de guías

## Archivos
- `src/models/guides.model.ts` — única capa que habla con Postgres. Guías: lectura/escritura directa con la sesión (RLS admin + column grants). Conteos y pagos: solo RPC (`add_guide_count`, `update_guide_count`, `delete_guide_count`, `guide_settlement`, `pay_guide`, `void_guide_payment`). No existe función que borre un guía ni que edite/borre un pago.
- `src/controllers/guides.controller.ts` (lecturas, `server-only`): `listGuides`, `getGuideCounts`, `getSettlement`, `listGuidePayments`.
- `src/controllers/guides.actions.ts` (`'use server'`): `saveGuide`, `setGuideActive`, `addGuideCount`, `updateGuideCount`, `deleteGuideCount`, `payGuide`, `voidGuidePayment`. Firmas idénticas a 04-contracts R4.
- Nada tocado en `settings.*`, `types.ts` ni migraciones.

## Contratos (resumen; las firmas están en 04-contracts R4)
- `listGuides()` → `{ guides: (Guide & {userName})[], linkableUsers }`. Activos primero, luego nombre. `linkableUsers` = usuarios activos rol `guide`/`guide_lead` cuyo id no está en ningún `guides.user_id` (incluye el del guía que se edita solo si ya lo tiene vinculado: la vista debe sumarlo al selector al editar).
- `getGuideCounts(date)` → renglones del día de cualquier guía (también inactivos), `guides` solo activos, `activities` activas con tarifa > 0 (reusa `settings.model.listActivities`). Fecha inválida lanza `Error`: la página valida antes con `isCalendarDate`.
- `getSettlement(until)` → `GuideSettlement[]` del RPC (mismo chequeo de fecha).
- `listGuidePayments(guideId)` → últimos 50 por `paid_on desc, id desc`. **Devuelve `GuidePaymentRow` = `GuidePayment & { createdByName, voidedByName }`** (tipo exportado desde `guides.model.ts`, superset del contrato) porque T18 pide "quién lo cargó" y quién anuló. Si preferís que viva en `types.ts`, moverlo es trivial.
- Actions: `ActionResult`. Mapeo de errores:
  - `rate_not_set`, `activity_inactive` → `fieldErrors.activityId`; `guide_inactive` → `guideId`; `future_date` → `workDate`; `future_payment_date` → `paidOn` (además del `code`).
  - `count_closed`, `nothing_to_pay`, `payment_already_voided` → solo `message` + `code`.
  - `amount_changed` → `{ ok:false, message, code:'amount_changed', detail:{ amount } }` (amount = pendiente real en centavos, del `detail` del RPC).
  - Zod: `invalidInput` (campos por nombre del schema: `fullName`, `phone`, `userId`, `guideId`, `workDate`, `activityId`, `runs`, `paidOn`, `method`, `reason`). `updateGuideCount` con `runs` inválido → `fieldErrors.runs`.
  - `saveGuide`: `userId` debe ser usuario activo de rol `guide`/`guide_lead` ("Elegí un usuario activo con rol guía o jefe de guías." en `userId`); si ya está vinculado a otro guía, la violación única `guides_user_id_key` (23505) → "Ese usuario ya está vinculado a otro guía" en `userId` (sin pre-chequeo: lo garantiza la base de forma atómica). Id inexistente → "No encontramos ese guía. Recargá la página."

## Decisiones
- Las actions no reciben ni calculan tarifas ni totales: solo viaja `expectedCents`.
- No reutilicé `writeFailure` de `settings.actions.ts` (no exportable desde un archivo `'use server'` y no se debe tocar): acá hay una sola restricción que mapear, inline. `rpcFailure` = `failure()` + campo.
- `refresh()` se llama fuera del `try`, después de la escritura, en todas las mutaciones.
- Logs: solo `actorId`, `guideId`, `countId`, `paymentId`. Ni nombre ni teléfono.
- `p_notes` se castea `as string` en el modelo: los tipos generados no marcan el argumento como nullable; la base acepta null (queda `notes = null`, verificado).
- Todas las listas tienen tope (`limit`): guías/usuarios 200, renglones del día 500, pagos 50.

## Verificado a mano (stack local, ruta temporal ya borrada, datos restaurados)
Con el admin local: teléfono inválido → error en `phone`; `userId` basura → error en `userId`; usuario admin (rol no válido) → rechazado; editar con teléfono "(261) 555-0101" se normaliza; vincular `guide_lead` a guía 3 OK, el mismo usuario al guía 4 → "ya está vinculado" en `userId`; `listGuides` trae `userName` y `linkableUsers` baja/sube al vincular/desvincular; actividad sin tarifa → `rate_not_set` en `activityId`; fecha futura → `workDate`; guía inactivo → `guide_inactive` en `guideId`; `getGuideCounts` solo ofrece activos y actividades con tarifa; pagar con monto esperado errado → `amount_changed` con `detail.amount` y nada pagado; pagar bien → conteos cerrados; pagar de nuevo → `nothing_to_pay`; editar/borrar conteo cerrado → `count_closed`; anular sin motivo → error en `reason`; anular → pendiente reabierto, historial con `voidReason`/`voidedByName`; anular de nuevo → `payment_already_voided`; editar y borrar pendientes OK.
Nota del arnés: `refresh()` lanza fuera de una Server Action (la ruta temporal era un route handler), así que el resultado `ok:true` de las mutaciones no se vio directamente; el efecto en la base sí. `npm run typecheck` y `npm run lint` pasan.

## Cambios de esquema pedidos
Ninguno.

## Diferido / avisos para T18
- Al editar un guía con usuario vinculado, ese usuario no está en `linkableUsers`; la vista lo agrega con `guide.userId` + `guide.userName`.
- `listGuidePayments` no devuelve el nombre del guía ni teléfono (la vista ya tiene el guía).
