# 02 · Backend (T2)

Estado: hecho. `pnpm lint` limpio en `src/lib`, `src/models`, `src/controllers`. `pnpm typecheck`: sin errores en
archivos de backend; los que quedan están todos en `src/views/**` (frontend, a medio hacer).

## Cambios al contrato de 01-tasks.md (aditivos)

- `payments.schema.ts` **exporta `resolveDiscount(mode, text, covered)` y `DISCOUNT_MODES`**: devuelve `{ cents }` o
  `{ error }` con el mensaje por regla. Es la única cuenta del descuento (usa `discountCents()` de `money.ts`): la vista
  previa en vivo del formulario puede llamarla en vez de duplicar las tres reglas. El `transform` del esquema la usa igual.
- `discountMode` y `discountValue` del esquema son `string` (no enum): un valor viejo en el campo oculto no traba el guardado.
  `hasDiscount` sigue en la salida del `transform` (como antes); `discountMode`, `discountValue` y `hasCommission` no salen.
- Salida de `paymentSchema`: `discountCents: number` y `promoterId: number | null`.

## Contratos expuestos

- **`lib/money.ts`**: `percentText(partCents, wholeCents)` → "10 %", "15,2 %", "0 %" (Intl es-AR, un decimal como mucho).
- **`lib/errors.ts`**: `payout_account_missing`, `invalid_discount`, `promoter_inactive`, `commission_already_set`,
  `commission_settled`, `commission_needs_payment`; `nothing_to_pay` y `amount_changed` pasaron a texto neutro.
- **`fields.schema.ts`**: `payoutAccount` (minúsculas, sin espacios, alias 6–20 `a-z0-9.-` o 22 dígitos; vacío da un solo mensaje).
- **`guides.schema.ts`**: `guideSchema.payoutAccount` obligatorio; `payGuideSchema` → **`payoutSchema`** (`payeeId`), tipo `PayoutInput`.
- **`promoters.schema.ts`** (nuevo): `promoterSchema` (`commissionValue` entra como texto, sale numérico: centavos o %),
  `PromoterInput`, `COMMISSION_MODE_LABELS`. Errores de valor bajo `commissionValue`.
- **`bookings.schema.ts`**: `bookingCommissionSchema { promoterId }`, `BookingCommissionInput`.
- **`types.ts`**: `Guide/GuideSettlement/GuidePayment.payoutAccount`; `Payment.discountCents` (sin `discountPercent`, sin comisión);
  `IncomeEntry.coveredCents/discountCents`; `ExpenseEntry.payeeName/payeeAccount`, `source` + `"promoter_payment"`;
  `ExpenseCategory` + `comisiones`; `CommissionMode`, `Promoter`, `PromoterSettlement`, `PromoterSettlementTotals`,
  `PromoterPaymentRow`; `BookingDetail.commission`; `FinanceSummary.pendingPromoterCents/pendingCents/pendingPercent` y
  `series[].pendingCents` (se mantiene `pendingGuideCents` en el resumen, como emite la RPC).
- **Actions** (todas: `requireRole("admin")` → Zod → modelo → `refresh()`; el contexto de `failure` lleva solo ids):
  - `payments.actions.registerPayment(bookingId, formData)`: lee `discountMode`, `discountValue`, `hasCommission`, `promoterId`.
    `invalid_discount` → `discountValue`; `promoter_inactive` y `commission_already_set` → `promoterId`.
  - `bookings.actions.setBookingCommission(bookingId, { promoterId } | null)`; `null` quita. `promoter_inactive` → `promoterId`;
    `commission_settled` y `commission_needs_payment` vuelven como mensaje del formulario (`code` incluido).
  - `guides.actions`: `payout_account_missing` → `method`. `payGuide(input: PayoutInput)`.
  - `promoters.actions`: `savePromoter(input, id?)`, `setPromoterActive(id, active)`, `payPromoter(input: PayoutInput)`,
    `voidPromoterPayment(id, { reason })`. `amount_changed` vuelve con `code` (el frontend refresca); `future_payment_date` → `paidOn`.
- **Controller** `promoters.controller.ts`: `listPromoters(): Promise<Promoter[]>`, `getPromoterSettlement(until)` →
  `{ settlement, totals, payments: Record<number, PromoterPaymentRow[]> }`.
- **`action-result.ts`** ahora exporta `idSchema`, `notFound`, `fieldError` y `rpcFailure(err, context, fieldOfCode)` (antes copiados);
  lo usan guides, payments, bookings y promoters. Las otras actions (settings, users, finance, schedule) no se tocaron.
- **CSV**: ingresos `Fecha; Actividad; Titular; Reserva; Medio; Cuenta; Cubre; Descuento; Cobrado`; egresos, Detalle =
  `Pago a guía: X` / `Comisión de folletero: X` + ` · Transferencia a <cuenta>` si hay cuenta.

## Reglas y caminos de error

- El descuento se calcula solo en el servidor (esquema) desde modo + valor; la base valida el rango (`invalid_discount`).
  Porcentaje 10 % sobre $ 33.333,33 → 333333; monto $ 5.000 y final $ 28.000 sobre $ 33.000 → 500000 (verificado a mano con un
  script descartable fuera del repo, no queda nada).
- La comisión la calcula la base (`register_payment` / `set_booking_commission`); TypeScript solo manda `promoterId`.
- Alias mostrado/guardado normalizado (minúsculas, sin espacios). Ningún log lleva nombres, teléfonos ni alias.
- Sin cambios de esquema pedidos al hilo principal.

## Diferido / avisos

- `FinanceSummary` conserva `pendingGuideCents` (la RPC lo sigue emitiendo); las vistas que lo usan para "por pagar" deben pasar a `pendingCents`.
- Errores de typecheck pendientes en `src/views/**` (categories, expenses-view, flow-card, income-view, results-view,
  pay-guide-dialog, payment-form, payment-list, promoters/*): son del frontend (renombres del contrato y `promoter-dialog` por crear).
