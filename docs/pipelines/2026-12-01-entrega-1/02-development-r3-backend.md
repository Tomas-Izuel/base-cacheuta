# R3 backend · T14 Pagos y comprobantes

## Archivos
- `src/services/storage/receipts.ts`: `receiptStorage` (`ReceiptStorage`: `upload(file) → path`, `signedUrl(path) → url de 60 s`). Cliente de sesión; la extensión sale del MIME ya validado; ruta `payments/<uuid>.<ext>`, `upsert: false`.
- `src/models/payments.model.ts`: `insertPayment(bookingId, data, receiptPath) → id` (RPC `register_payment`), `voidPaymentRow(paymentId, reason)` (RPC `void_payment`), `findReceiptPath(paymentId) → string | null`. No hay ninguna función que edite un monto ni borre un pago o archivo.
- `src/controllers/payments.actions.ts`: firmas exactas de `04-contracts.md` R3.
  - `registerPayment(bookingId, formData)`. Campos del FormData: `paidOn`, `method`, `accountId` ("" si no hay), `covered` (texto de plata), `hasDiscount` ("true" u "on"; ausente = false), `discountPercent`, `receipt` (File opcional; un File de 0 bytes cuenta como "sin archivo"), `notes`.
  - `voidPayment(paymentId, { reason })`, `getReceiptUrl(paymentId) → { url }`.

## Reglas y caminos de error
- Orden: `requireRole("admin")` → id → `paymentSchema` → subir archivo → RPC → `refresh()`. La action no calcula cobrado ni descuento: lo hace la base (`collected_cents` generada).
- `exceeds_balance` → `fieldErrors.covered` "El saldo es $ X. Cargá un monto igual o menor." (usa `detail.balance` en centavos y `formatMoney`). `account_required` → `fieldErrors.accountId`. `future_payment_date` → `fieldErrors.paidOn`. Los tres también traen `code`/`detail`. El esquema Zod ya atrapa la mayoría antes de llegar a la base.
- `booking_cancelled` y `payment_already_voided` vuelven como `message` + `code` sin campo.
- `getReceiptUrl`: pago inexistente o sin comprobante → "No encontramos ...". La URL no se guarda ni se loguea; logs solo con `actorId`, `bookingId`, `paymentId`.
- `refresh()` va fuera del `try`: un fallo al refrescar caché no se informa como pago fallido (el pago ya está commiteado).
- `shortcut:` archivo huérfano si el RPC falla después de subir (7.8), comentado en el código. Además no se pre-chequea que la reserva esté cancelada antes de subir (el caso previsible `booking_cancelled` también deja un huérfano); el frontend debería ocultar el formulario en reservas canceladas.
- Los argumentos nullable del RPC (`p_account_id`, `p_receipt_path`, `p_notes`) llevan `as number`/`as string` porque `database.types.ts` los genera no nulos; PostgREST manda `null` y la base lo acepta.

## Verificado a mano (local, ruta temporal ya borrada, datos de prueba y archivos del bucket borrados)
- Pago en efectivo, 10 % sobre $ 10.000: guardó cubierto 1.000.000, 10 %, cobrado 900.000.
- Monto sobre el saldo: error en `covered` con el saldo ($ 46.000).
- Transferencia sin cuenta, fecha futura y tipo de archivo inválido: error en `accountId`, `paidOn`, `receipt`.
- Transferencia con PNG: quedó en `payments/<uuid>.png` (sin el nombre original); URL firmada da 200 `image/png` y a los 62 s da 400 `InvalidJWT exp`.
- Anular: primera vez ok, segunda `payment_already_voided`; motivo vacío → `fieldErrors.reason`.
- `npm run typecheck` y `npm run lint` limpios.
- Nota de método: `refresh()` solo corre dentro de una Server Action real; en la ruta temporal tiró error después del commit, por eso se movió fuera del `try`. El camino real (action invocada desde un form) no se ejercitó.

## Pedidos al hilo principal
Ninguno de esquema.
