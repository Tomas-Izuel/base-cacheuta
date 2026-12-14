# 02 · Desarrollo backend: promos y su desempeño (T2, partes A y B)

Fecha: 2026-12-14. Carril `backend`. Sin tests. `pnpm typecheck` y `pnpm lint`: limpios en `src/models`,
`src/controllers` y `src/lib` (el frontend trabaja en paralelo en `src/views` y `src/app`).

## Desvíos de contrato

Ninguno de nombres ni de formas. Detalles que el frontend tiene que saber:

- `promoSchema` es una **unión discriminada por `pricing`** (no un objeto con un `superRefine`): los mensajes y rutas
  son los del contrato. `z.input` es una unión: con `person`, `maxPassengers` es `unknown` y sale `null`.
  `price` y `maxPassengers` entran como texto del input (`money` / `wholeNumber` coaccionan).
- `bookingSchema.promoId` y `activityId` entran como `unknown` (como ya pasaba con `activityId`); `""` / `null` /
  `undefined` = sin promo. `times` tiene `default([])`. Salida: unión `PlainBookingData` (`promoId: null`,
  `activityId`, `startTime`) o `PromoBookingData` (`promoId: number`, `times`), exportadas de `bookings.schema.ts`.
- `cancelBookingSchema.wholePack` es `z.boolean().default(false)`: si el frontend no lo manda, es `false`.
- `DomainErrorCode` incluye `in_use` con un texto genérico de respaldo; las actions lo reemplazan por el de la causa.
- `fetchBooking` ahora hace dos rondas (resumen + adicionales + `booking_pack` en paralelo; después los pagos), porque los
  ids del pack salen de `booking_pack`. Para una reserva común, los pagos son `in (id)`.

## Qué se hizo, por archivo

| Archivo | Cambio |
|---|---|
| `src/models/types.ts` | `Promo`, `BookingPack`, `PromoPerformance`; `BookingDetail` suma `promoName`, `activityCents`, `listCents`, `pack`; `BookingExtra.fromPromo`; `DayBooking.promoName`. |
| `src/lib/errors.ts` | `promo_inactive`, `promo_mismatch`, `promo_passengers_exceeded`, `invalid_promo`, `in_use` (textos del contrato). |
| `src/models/settings.schema.ts` | `promoSchema`, `PromoInput`. |
| `src/models/settings.model.ts` | `listPromos` (renglones y nombres embebidos, orden por nombre), `savePromoRow` (RPC `save_promo`), `deletePromoRow`, `deleteActivityRow`; `"promos"` en `ActiveTable`. El borrado de temporada, promo y actividad comparten `deleteById` (sin chequeo previo: la FK decide). |
| `src/controllers/settings.controller.ts` | `listPromos()` con `requireRole("admin")`. |
| `src/controllers/settings.actions.ts` | `savePromo`, `setPromoActive`, `deletePromo`, `deleteActivity`; `deleteSeason` pasa por el mismo helper `remove`. `idSchema` y `notFound` locales reemplazados por los de `action-result.ts`. |
| `src/models/bookings.schema.ts` | `bookingSchema` con `promoId` y `times`; `cancelBookingSchema.wholePack`. |
| `src/models/bookings.model.ts` | `insertPromoBooking` (RPC `create_promo_booking`), `cancelPack` (RPC `cancel_pack`), `fetchBooking` con pack y pagos de todo el pack. |
| `src/controllers/bookings.controller.ts` | `getBookingFormData().promos`: activas con todas sus actividades y adicionales activos. |
| `src/controllers/bookings.actions.ts` | `createBooking` rutea por `promoId`; `setBookingStatus` cancela el pack con `wholePack`. |
| `src/models/finance.model.ts` / `finance.controller.ts` | `promoPerformance(period)` por la RPC; `getPromoPerformance(query)` devuelve `{ period, promos }` con `resolvePeriod`. |

## Reglas y caminos de error

- Toda action y lectura nueva llama a `requireRole("admin")` antes de validar o tocar la base.
- **Borrado** (`deletePromo`, `deleteActivity`, `deleteSeason`): `delete` con la sesión; un 23503 se traduce por nombre de
  restricción (entradas sin `field` en `CONSTRAINT_ERRORS`) y vuelve `{ ok: false, message, code: "in_use" }`, sin
  `fieldErrors`. Fila inexistente: `notFound`. Otro error: genérico y log con ids.
  - `bookings_promo_id_fkey`, `departures_activity_id_fkey`, `guide_counts_activity_id_fkey`, `expenses_activity_id_fkey`,
    `promo_activities_activity_id_fkey`, con los textos de la tabla del contrato.
- **Guardar promo**: `promos_name_key` → "Ya hay una promo con ese nombre." bajo `name`. `invalid_promo` (también un id
  que ya no existe) vuelve como mensaje del formulario, con `code: "invalid_promo"`.
- **`createBooking` con promo**: `promo_inactive` y `promo_mismatch` bajo `promoId`; `promo_passengers_exceeded` bajo
  `passengers` con "Esta promo es para hasta N personas. Cargá menos o elegí sin promo." (N = `detail.max`); `activity_inactive`
  e `invalid_extra`, mensaje del formulario; `capacity_exceeded` con `code` y `detail { capacity, occupied, requested,
  activityId, startTime }` (con `force` se crea). Sin promo: idéntico a antes.
- **`setBookingStatus`** al cancelar con `wholePack`: una sola llamada a `cancel_pack`. `wholePack` se ignora al no cancelar.
- **Sin plata en TypeScript**: precios, reparto, sumas del pack, comisión y desempeño salen de la base; TS solo mapea.
- Logs: solo ids (`actorId`, `promoId`, `id`, `date`); nada de titulares, teléfonos ni mails.

## Cambios de esquema pedidos al hilo principal

Ninguno. `register_payment` se llama igual (`payments.*` no se tocó).

## No se hizo

`covered_must_be_positive` no se mapea (el formulario ya lo valida). Sin CSV de promos ni titulares en el desempeño.
