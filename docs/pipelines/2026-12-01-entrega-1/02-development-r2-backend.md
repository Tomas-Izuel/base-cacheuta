# R2 backend · T11 · Reservas, día y calendario

Firmas exactas de `04-contracts.md` R2, sin cambios. Todo empieza con `requireRole('admin')`.

## Archivos
- `src/models/schedule.model.ts`: `fetchDay(date)` (RPC `day_schedule`), `fetchCalendar(from, to)` (RPC `calendar_range`). El jsonb ya tiene la forma de `DaySchedule` / `CalendarDay[]`.
- `src/models/bookings.model.ts`: `fetchBooking(id)` (vista `booking_summaries` + `booking_extras` + `payments`, en paralelo), `insertBooking(v, force)` (RPC `create_booking`), `updateBookingStatus(id, status, reason, force)` (RPC `set_booking_status`).
- `src/controllers/schedule.controller.ts`: `getDay`, `getCalendar`.
- `src/controllers/bookings.controller.ts`: `getBookingFormData`, `getBooking`.
- `src/controllers/bookings.actions.ts`: `createBooking`, `setBookingStatus`.

## Reglas y caminos de error (T11)
- **Fechas inválidas**: `getDay`, `getCalendar` y `getBookingFormData` llaman a `notFound()` desde el controller (corta el render; la página no tiene que atajar nada). `getCalendar` acepta solo `YYYY-MM` válido y pide el mes completo en una RPC (`addMonths`/`addDays` de `dates.ts`, sin `new Date()` propio). `getBooking` devuelve `null` si el id no es entero positivo o no existe (la página llama a `notFound()`).
- **Cupo**: `createBooking` sin `force` sobre salida llena devuelve `{ ok:false, code:'capacity_exceeded', detail:{capacity,occupied,requested}, message }` y no crea nada (la RPC corta antes del insert); con `force` crea. Igual en `setBookingStatus` al reconfirmar una reserva cancelada/vencida (verificado: ocupa 12 de 12, reconfirmar 3 devuelve `capacity_exceeded`).
- **Transiciones**: `invalid_transition` sale por `toDomainError` (verificado: `done` dos veces). Un `status` fuera del enum o un id inválido devuelve "No encontramos esa reserva".
- **Motivo**: solo se lee al cancelar (`cancelBookingSchema`); en otros estados se ignora.
- **Precios**: la action nunca los recibe; la RPC congela el de la actividad y el de cada adicional. Fechas pasadas se pueden cargar.
- **Sin sumas en TS**: totales, saldos, seña y estado de pago salen de la vista; ocupación de la RPC.
- **Logs**: `failure()` con `{action, actorId, id/activityId, date, status}`; nada de nombres ni teléfonos.
- `refresh()` después de cada mutación exitosa. Nota: tira error si se llama fuera de una Server Action (no sirve probar las actions desde un route handler sin atajarlo).

## Formato de `fieldErrors` en `createBooking` (importante para el form)
Clave = ruta completa del issue de Zod unida por puntos, en vez de `z.flattenError` (que junta todo bajo `extras`):
- Campos planos: `activityId`, `date`, `startTime`, `holderName`, `holderPhone`, `holderEmail`, `passengers`, `notes`.
- Adicionales: `extras.<i>.extraId`, `extras.<i>.quantity` (ej. `"extras.0.quantity"`: "No puede ser para más personas que las que van (1)."). `i` = posición en el array enviado.
Verificado: `{"extras.1.extraId":[...],"extras.1.quantity":[...],"extras.0.quantity":[...]}`. `setBookingStatus` usa el mismo armado para `reason`.

## `getBooking`
`BookingDetail` completo: extras (`name` de `extras`), pagos ordenados por `created_at, id` con `accountLabel` (join a `accounts`), `hasReceipt = receipt_path !== null` (la ruta nunca sale del modelo), `createdByName` (join a `app_users` por `payments_created_by_fkey`), anulados incluidos con `voidedAt`/`voidReason`. Verificado con pagos de prueba (transferencia 10% + efectivo): cubierto/cobrado/saldo/estado de pago coherentes con la vista. T14 solo agrega actions de pago.

## Verificación
`npm run typecheck` y `npm run lint` limpios. A mano contra el stack local con una ruta temporal (ya borrada): formulario (activas, slots con ocupación), fecha/mes inválidos → 404, errores por campo, crear, cupo lleno, `force`, detalle, transiciones (done, reconfirmar, cancelar con motivo, `invalid_transition`, `capacity_exceeded`), día, calendario (mes sin reservas → `[]`). Filas de prueba (reservas, adicionales, pagos, salida) borradas con SQL local.

## Pedidos / pendientes
- Ninguno al esquema.
- Sugerencia: pasar el armado de `invalidBooking` (rutas completas) a `invalidInput` de `action-result.ts`: es compatible con los esquemas planos y evitaría duplicarlo en T14/T17 si usan arrays. No lo toqué (no es mío).
- Las RPC `create_booking`/`set_booking_status` tipan `p_holder_email`, `p_notes`, `p_reason` como `string` no nulo; se pasa `null` con un cast comentado (la base los acepta).
