# R2 frontend · T12 · Vista del día y reservas

Contratos consumidos (`04-contracts.md` R2, sin cambios): `getDay`, `getBookingFormData`, `getBooking`, `createBooking(input, force)`, `setBookingStatus(id, status, input, force)`. Tipos de `models/types.ts`; esquema `bookingSchema`.

## Archivos
- `src/views/day/day-view.tsx` (reescrito sobre `DaySchedule`; se borró `sample-day.ts` y los tipos locales). `src/app/(panel)/dia/[fecha]/page.tsx` llama a `getDay`; conserva `requireRole` e `isCalendarDate`.
- `src/views/bookings/new-booking-form.tsx` (client), `new-booking-view.tsx`, `booking-detail-view.tsx`, `booking-actions.tsx` (client).
- `src/app/(panel)/reservas/nueva/page.tsx`, `src/app/(panel)/reservas/[id]/page.tsx`.
- **Primitiva nueva** `src/views/shared/activity-pill.tsx` (`ActivityPill`, `activityTone`): el tono por actividad salía de day-view y lo necesita también el detalle (y el calendario, T19).

## Comportamiento
- Día: bloques por hora, dentro una tarjeta por actividad con "N de M lugares", barra y "excedido por N" en rojo. Cada reserva: titular (enlace estirado a la fila), teléfono `tel:` (por encima del enlace, 44 px), personas, adicionales, medios de pago, Debe/Pagado, badges. "Debe/Pagado" solo en pendiente, confirmada y realizada (en cancelada, vencida o no se presentó confundiría).
- Cifras de la banda, solo conteos (sin sumar plata): Salidas (con reservas), Pasajeros, Para revisar (por verificar + vencidas), **Con saldo** (cantidad de reservas con saldo). **"Falta cobrar" se quitó**: la RPC no da el total y no se suma plata en TS. 2×2 en celular, 4 en fila desde 1024 (cambia lo que dice DESIGN.md "Cifras de la banda").
- "Para resolver": salidas excedidas y reservas por verificar o vencidas; si no hay nada, **no se muestra** (la grilla pasa a una columna).
- Nueva reserva: llega con `fecha`, `actividad`, `hora` preseleccionados; horarios como botones grandes con "quedan N" de `getBookingFormData`; "Otro horario" abre un campo de hora (también si la hora de la URL no es de la actividad). Cambiar el día recarga la ocupación con `router.replace` sin perder lo escrito. Fecha inválida en la URL cae a hoy.
- Total en vivo: pasajeros × precio + adicionales con los precios del controller, y seña 30% con `depositCents` (única aritmética en el cliente; la reserva congela sus precios en la base). Aviso en vivo de lugares ("Quedan N… estás cargando M").
- `capacity_exceeded` (crear y reconfirmar/reactivar): diálogo "Quedan N lugares y estás cargando M. ¿Cargar igual?" con "Cargar igual" que reenvía con `force`. Para no mostrar además un cartel, la action envuelta devuelve `message: ""` (FormAlert no pinta vacío).
- Errores del servidor por campo (`extras.0.quantity`, etc.) caen en el mismo input vía `useActionForm`.
- Detalle `/reservas/[id]`: datos, total, seña, cubierto, saldo (oculto si está cancelada), nada de sumas en TS (adicionales como "cantidad × precio unitario"). Acciones por estado: por verificar/vencida → Confirmar o Cancelar; confirmada → Marcar realizada (primario), No se presentó, Cancelar; realizada/no se presentó → Deshacer; cancelada → Reactivar. Cancelar: diálogo con motivo opcional que avisa que la seña no se devuelve (y cuánto se cobró). `getBooking` null → `notFound()`. Título de página fijo, sin datos personales.
- **Pagos (T15)**: sección "Pagos" con un comentario `T15` y solo el estado vacío; el listado y el formulario los pone T15 ahí.

## Verificación
`npm run typecheck` y `npm run lint` limpios (backend T11 ya estaba). Navegador en :3100 con admin local: preselección desde un horario, total en vivo (3 personas + almuerzo = $ 120.000), 30 personas sobre cupo 24 → diálogo → forzar → detalle; cancelar con motivo; reactivar con diálogo de cupo; día con salida excedida y "Para resolver"; sin scroll horizontal en 500 px (mínimo de la ventana). Capturas en `.impeccable/review/t12-*.jpg`. Quedó la reserva de prueba #8 (Prueba Cupo) en la base local.

## Pendientes / notas
- `ConfirmDialog` pinta el botón de confirmar en primario aunque la acción sea Cancelar reserva: es la primitiva compartida, no la toqué (sugerencia: variante `destructive`).
- Las cancelaciones de salida y WhatsApp son de la entrega 2.
