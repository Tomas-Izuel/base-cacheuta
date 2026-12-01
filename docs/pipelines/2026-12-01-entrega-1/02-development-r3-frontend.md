# R3 frontend · T15 Frontend de pagos

## Archivos
- `src/views/payments/payment-form.tsx` (client): formulario "Cargar un pago". `useActionForm` con `paymentSchema`; arma el `FormData` (`paidOn`, `method`, `accountId` "" si no hay, `covered`, `hasDiscount` "true"/"false", `discountPercent`, `receipt`, `notes`) y llama `registerPayment(bookingId, formData)`.
- `src/views/payments/payment-list.tsx` (client): lista de pagos, "Ver comprobante" y "Anular pago".
- `src/views/bookings/booking-detail-view.tsx`: recibe `accounts`; la tarjeta "Plata" muestra Total, Cobrado, (Cubierto con descuentos si difiere), Saldo y la línea de seña; secciones "Pagos" y "Cargar un pago".
- `src/app/(panel)/reservas/[id]/page.tsx`: `Promise.all([getBooking, listAccounts])`, pasa solo las cuentas activas.
- `src/views/shared/confirm-dialog.tsx`: opción `destructive` (botón rojo). Usada por "Anular pago" y "Cancelar reserva" (`booking-actions.tsx`).
- Vista del día: no se tocó, ya muestra estado de pago y medios (`paymentMethods`).

## Comportamiento
- Seña: "Seña de $ X: cubierta" (cubierto >= seña) o "faltan $ Y"; oculta en reservas canceladas.
- Formulario oculto en reservas canceladas (evita comprobantes huérfanos). Con saldo 0 se reemplaza por un texto que explica cómo corregir (anular y recargar).
- Fecha por defecto hoy (`todayInArgentina`), "cuánto cubre" precargado con el saldo, medio en botones grandes sin valor por defecto (hay que elegir), cuenta solo para transferencia (obligatoria) y tarjeta (opcional, "Sin cuenta"); efectivo no muestra cuenta.
- Descuento: casilla + porcentaje; en vivo "Descuento: $ X" y "A cobrar: $ Y" con `discountCents` (única aritmética del cliente, más `covered - discount`).
- Comprobante: tipo y 3 MB se validan al elegir el archivo (mensaje del esquema debajo del campo).
- `fieldErrors` del servidor (`covered`, `accountId`, `paidOn`, `receipt`) salen bajo su input vía `useActionForm`.
- El formulario se remonta con `key={saldo-cantidad de pagos}` para que "cuánto cubre" vuelva a precargar el saldo nuevo y se limpie el archivo.
- Ver comprobante: abre la pestaña antes del `await` (Safari/iPad bloquea las posteriores), pide `getReceiptUrl` y navega la pestaña a la URL firmada sin guardarla.
- Anular: diálogo con motivo obligatorio (validado con `voidPaymentSchema`, y `fieldErrors.reason` del servidor), texto que dice que el pago no se borra. El anulado queda tachado con insignia "Anulado" y motivo.

## Pendientes / notas
- **Autor de la anulación**: `Payment` no trae `voidedByName`, no se muestra (cross-lane: agregarlo al modelo/`getBooking` si se quiere).
- Anular está disponible también en reservas canceladas (la regla real es de la base).
- Verificado en navegador (localhost:3100): saldo excedido (error en `covered`), efectivo 10% sobre $ 100.000 (descuento $ 10.000, cobrado $ 90.000), transferencia con PNG, Ver comprobante abre la URL firmada, anular sin motivo (error) y con motivo (tachado), seña pasa de "faltan" a "cubierta". Ancho de celular verificado con un iframe de 390 px (la ventana no se pudo redimensionar). Capturas en `.impeccable/review/t15-*.png`.
- Datos de prueba: la reserva #8 quedó con un pago anulado y una transferencia de $ 200.000.
- `npm run typecheck` y `npm run lint` limpios. Sin tests.
