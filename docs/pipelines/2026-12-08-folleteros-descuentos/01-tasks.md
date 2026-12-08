# 01 · Tareas: alias de guías, descuentos en tres modos y folleteros

Ver `00-plan.md`. Nadie escribe tests. Verificación de cada tarea: `pnpm typecheck` y `pnpm lint`
(**pnpm**, nunca npm). Los agentes de desarrollo no escriben migraciones ni tocan
`src/lib/database.types.ts`. Backend y frontend corren en paralelo contra los contratos de acá: el
`typecheck` cierra recién con los dos terminados.

Orden: **T1 → (T2 backend ∥ T3 frontend) → review → un commit**.

Corte de archivos: backend = `src/models/**`, `src/controllers/**`, `src/lib/**` (menos
`database.types.ts`). Frontend = `src/views/**`, `src/app/**`, `.impeccable/surfaces/**`. Nadie cruza.

---

## T1 · Migración `payout_discounts_promoters` (carril `schema`, **hilo principal**)

Skills: `supabase:supabase`, `supabase:supabase-postgres-best-practices`.
Contenido: `00-plan.md` 5.1, puntos 1 a 27, en ese orden. Después `pnpm db:types` y ajustar
`supabase/seeds/heavy.sql`.

Aceptación, a mano en local:

| Caso | Resultado |
|---|---|
| **Descuentos** | |
| `sum(collected_cents)` y `sum(covered_cents)` de `payments` antes y después | Iguales |
| Pago viejo con 10 % sobre $ 33.333,33 | `discount_cents = 333333`, `collected_cents` sin cambio |
| `register_payment` con descuento > cubierto o negativo | `invalid_discount`, nada escrito |
| `register_payment` con `p_discount_cents` null | Descuento 0 |
| Insertar un pago con `discount_cents > covered_cents` por SQL | Lo rechaza el CHECK |
| `income_list` | Ítems con `coveredCents` / `discountCents`; sin `discountPercent` |
| `booking_summaries`, `day_schedule` | Mismos números que antes |
| **Alias de guías** | |
| `pay_guide` por transferencia a un guía sin alias | `payout_account_missing`, conteos intactos |
| `pay_guide` por transferencia con alias | `guide_payments.payout_account` = alias del guía ese día |
| `pay_guide` en efectivo | `payout_account` null, con o sin alias |
| Cambiar el alias del guía después de pagar | El pago conserva el anterior |
| `update guides set payout_account = …` como admin autenticado | Funciona (grant por columna) |
| `payout_account = 'abc'` o 21 dígitos | Lo rechaza el CHECK |
| **Comisión** | |
| Folletero `fixed` $ 5.000; reserva de 4 personas; primer pago con folletero | `commission_cents = 500000`, `commission_on` = fecha del pago |
| Folletero `percent` 10; 4 × $ 30.000 + adicionales; pago con 20 % de descuento | `commission_cents = 1200000` (sin adicionales ni descuento) |
| Segundo pago de esa reserva, sin folletero | La comisión no cambia |
| Segundo pago con `p_promoter_id` | `commission_already_set`; el pago **no** se inserta |
| `p_promoter_id` de un folletero desactivado o inexistente | `promoter_inactive`; el pago **no** se inserta |
| Cambiar la regla del folletero después | La comisión de la reserva no cambia |
| Anular todos los pagos, cancelar la reserva o marcar "no se presentó" | Comisión intacta y sigue en `promoter_settlement` |
| `set_booking_commission` sobre una reserva sin pagos vigentes | `commission_needs_payment` |
| `set_booking_commission` con otro folletero, sin liquidar | Reemplaza, recalcula, `commission_on` = hoy |
| `set_booking_commission(…, null)`, sin liquidar | Las tres columnas en null |
| `set_booking_commission` con la comisión liquidada | `commission_settled`, nada cambia |
| **Liquidación de folleteros** | |
| `pay_promoter` con monto esperado distinto | `amount_changed` con el monto real en `detail` |
| `pay_promoter` sin pendientes hasta la fecha | `nothing_to_pay` |
| `pay_promoter` correcto | Pago con `amount_cents` = suma; esas reservas con `promoter_payment_id`; copia del alias si es transferencia |
| `void_promoter_payment` | Pago anulado con motivo; sus reservas vuelven a pendientes |
| **Balance** | |
| `expense_list` tras pagar a un folletero | Un renglón `comisiones` por actividad; suman el pago; `payeeName` y `payeeAccount` |
| `expense_list` tras anularlo | Un renglón anulado sin actividad |
| `expense_list` de un pago a guía | `payeeName` / `payeeAccount`; sin `guideName` |
| `add_expense` con categoría `comisiones` | Se guarda |
| `finance_summary` con comisiones sin liquidar | `pendingPromoterCents` > 0, `pendingCents` = guías + folleteros, `expenseCents` sin cambio |
| `finance_summary` filtrado por actividad | Solo comisiones de reservas de esa actividad |
| **Permisos** | |
| RPC nuevas como `anon` | Sin permiso de `execute` |
| RPC nuevas como usuario de rol guía | `not_authorized` |
| `private.set_commission` desde el cliente | No es alcanzable |

No hacer: tocar `guide_counts`, `create_app_user`, `void_payment`, la cancelación de reservas ni las
políticas existentes; guardar la comisión en otra tabla.

---

## T2 · Backend (carril `backend`, `senior-backend-engineer`)

Skills: `supabase:supabase`, `ponytail:ponytail`. Depende de: T1 (tipos regenerados).

**Archivos propios**: `src/models/fields.schema.ts`, `guides.schema.ts`, `guides.model.ts`,
`payments.schema.ts`, `payments.model.ts`, `bookings.model.ts`, `bookings.schema.ts`, `finance.schema.ts`,
`types.ts`, `promoters.schema.ts` y `promoters.model.ts` (nuevos); `src/controllers/guides.actions.ts`,
`payments.actions.ts`, `bookings.actions.ts`, `finance.controller.ts`, `action-result.ts`,
`promoters.controller.ts` y `promoters.actions.ts` (nuevos); `src/lib/money.ts`, `src/lib/errors.ts`.
**No tocar**: `src/views/**`, `src/app/**`, `supabase/**`, `src/lib/database.types.ts`,
`src/models/users.*`, `src/controllers/users.*`.

### Contratos (descritos, no código)

**DRY antes que nada**: `promoters.*` se escribe mirando `guides.*` y reusando, no copiando.
- El esquema de pago es el mismo: `payGuideSchema` pasa a llamarse **`payoutSchema`** con `payeeId` en
  lugar de `guideId` (mensajes neutros: "Elegí a quién se le paga.", "No hay nada pendiente para pagar."),
  sigue en `guides.schema.ts` y lo usan `payGuide` y `payPromoter`. `voidGuidePaymentSchema` se reusa tal
  cual para anular. Tipo `PayoutInput`.
- `idSchema`, `notFound`, `fieldError` y `rpcFailure` hoy están copiados en varias actions: se mueven a
  `action-result.ts` y las actions que se tocan acá los importan de ahí.

**`fields.schema.ts`** — `payoutAccount`: texto; recorta, pasa a minúsculas y quita espacios; vacío →
"Ingresá el alias o el CBU para poder transferirle."; formato (alias 6–20 de `a-z 0-9 . -`, o 22 dígitos)
→ "Revisá el dato: el alias tiene de 6 a 20 letras, números, puntos o guiones; el CBU o CVU, 22 números."

**`guides.schema.ts`** — `guideSchema` suma `payoutAccount` (obligatorio).

**`promoters.schema.ts`** — `promoterSchema`:
- `fullName` (`requiredText("Ingresá el nombre y apellido del folletero.")`), `phone`, `payoutAccount`.
- `commissionMode`: `"fixed" | "percent"` → "Elegí cómo cobra: un monto fijo por reserva o un porcentaje."
- `commissionValue`: texto, validado según el modo, error en `commissionValue`:
  - `fixed`: plata → "Escribí solo el número, por ejemplo 5.000."; `> 0` → "La comisión tiene que ser mayor a cero."
  - `percent`: entero 1–100 → "Escribí la comisión como un número entero de 1 a 100, sin coma."
- Salida: `commissionValue` numérico (centavos o porcentaje).

**`bookings.schema.ts`** — `bookingCommissionSchema`: `promoterId` (`selectedId("Elegí el folletero de la lista.")`).

**`types.ts`**
- `Guide`, `GuideSettlement` y `GuidePayment` suman `payoutAccount: string | null`.
- `Payment`: sale `discountPercent`, entra `discountCents: number`. **Sin campos de comisión.**
- `IncomeEntry`: sale `discountPercent`, entran `coveredCents` y `discountCents`.
- `ExpenseEntry`: `guideName` → `payeeName`; suma `payeeAccount: string | null`; `source` suma `"promoter_payment"`.
- `ExpenseCategory` suma `"comisiones"`.
- `Promoter`: `id, fullName, phone, payoutAccount, commissionMode, commissionValue, active`.
- `BookingDetail` suma `commission: { promoterId: number; promoterName: string; cents: number; on: string; settled: boolean } | null`.
- `PromoterSettlement`, `PromoterSettlementTotals`: las formas de 5.1.20 y 5.1.21.
- `PromoterPaymentRow`: como `GuidePaymentRow` con `promoterId` en lugar de `guideId`.
- `FinanceSummary`: suma `pendingPromoterCents` y `pendingCents`; `pendingGuidePercent` → `pendingPercent`;
  en `series`, `pendingGuideCents` → `pendingCents`.

**`money.ts`** — `percentText(partCents, wholeCents): string`: el porcentaje para mostrar, con coma y un
decimal como mucho, sin decimal si es entero ("10 %", "15,2 %"); `wholeCents` 0 → "0 %". Es texto, no
plata. `discountCents()` no cambia y es la única fórmula de porcentaje en TypeScript.

**`payments.schema.ts`** — `paymentSchema`:
- Cambia `discountPercent` por `discountMode` (`"percent" | "amount" | "final"`; solo si `hasDiscount` →
  "Elegí cómo querés cargar el descuento.") y `discountValue` (texto; solo si `hasDiscount`, error en
  `discountValue`):
  - `percent`: entero 1–100 → "Escribí el descuento como un número entero de 1 a 100, sin coma."
  - `amount`: plata → "Escribí solo el número, por ejemplo 5.000."; `> 0` → "El descuento tiene que ser
    mayor a cero."; `≤ cubierto` → "El descuento no puede ser mayor que lo que cubre este pago."
  - `final`: plata, `≥ 0`; `< cubierto` → "El valor final tiene que ser menor que lo que cubre este pago.
    Si no hay descuento, quitalo."
- Suma `hasCommission: boolean` y `promoterId` (solo si `hasCommission` → "Elegí el folletero de la lista.").
- Salida del `transform`: `discountCents` (0 sin descuento; `discountCents(covered, %)`; el monto; o
  `covered − final`) y `promoterId: number | null`. `discountMode`, `discountValue` y `hasCommission` no salen.
- Un valor viejo en un campo oculto no traba el guardado (regla que ya existe).

**`payments.model.ts` / `payments.actions.ts`** — `insertPayment` manda `p_discount_cents` y
`p_promoter_id`. La action lee `discountMode`, `discountValue`, `hasCommission` y `promoterId` del
`FormData`. Errores bajo su campo: `invalid_discount` → `discountValue`; `promoter_inactive` y
`commission_already_set` → `promoterId`. `voidPayment` no cambia.

**`bookings.model.ts`** — el select de pagos trae `discount_cents`; `getBooking` arma `commission` con las
columnas nuevas de `booking_summaries`. Función nueva para la RPC `set_booking_commission`.
**`bookings.actions.ts`** — `setBookingCommission(bookingId, input | null)`: admin, id válido, Zod si hay
input, RPC, `refresh()`. `null` = quitar. `promoter_inactive` bajo `promoterId`; `commission_settled` y
`commission_needs_payment` como mensaje del formulario.

**`guides.model.ts`** — `toGuide`, `listGuides` y `saveGuideRow` leen y escriben `payout_account`;
`listPaymentsByGuides` lo trae.
**`guides.actions.ts`** — `payout_account_missing` vuelve bajo `method`. `payGuide` usa `payoutSchema`.

**`promoters.model.ts`** — `listPromoters` (activos primero, por nombre, tope 200), `savePromoterRow`,
`setPromoterRowActive`, `promoterSettlement(until)`, `promoterSettlementTotals(until)`,
`listPaymentsByPromoters(ids)`, `payPromoter`, `voidPayment`. Mismos criterios que sus pares de guías.
**`promoters.controller.ts`** (`server-only`, `requireRole("admin")` en cada lectura) —
`listPromoters(): Promise<Promoter[]>` y `getPromoterSettlement(until)`:
`{ settlement, totals, payments: Record<number, PromoterPaymentRow[]> }` (hasta 50 pagos por persona).
**`promoters.actions.ts`** (`'use server'`) — `savePromoter(input, id?)`, `setPromoterActive(id, active)`,
`payPromoter(input: PayoutInput)`, `voidPromoterPayment(id, input)`. Cada una: rol, Zod, modelo,
`refresh()`. `future_payment_date` bajo `paidOn`. El contexto de `failure` lleva solo ids.

**`finance.schema.ts`** — `EXPENSE_CATEGORIES` y `EXPENSE_CATEGORY_LABELS` suman `comisiones` ("Comisiones").
**`finance.controller.ts`**
- CSV de ingresos: `Fecha; Actividad; Titular; Reserva; Medio; Cuenta; Cubre; Descuento; Cobrado`
  (las tres últimas con `csvMoney`). Sin columnas de comisión.
- CSV de egresos, columna Detalle: `Pago a guía: <nombre>` o `Comisión de folletero: <nombre>` y, si hay
  cuenta, ` · Transferencia a <cuenta>`.

**`errors.ts`**
- `payout_account_missing`: "No tiene alias ni CBU cargado. Cargalo en Ajustes o pagale en efectivo."
- `invalid_discount`: "El descuento no puede ser mayor que lo que cubre el pago."
- `promoter_inactive`: "Ese folletero está desactivado. Activalo en Ajustes, Folleteros, o elegí otro."
- `commission_already_set`: "Esta reserva ya tiene comisión. Recargá la página para verla."
- `commission_settled`: "Esa comisión ya se le pagó al folletero y no se puede cambiar. Si hace falta, anulá ese pago en Liquidación."
- `commission_needs_payment`: "La comisión nace con el primer pago: cargá un pago de la reserva y marcala ahí."
- `nothing_to_pay`: "No hay nada pendiente hasta esa fecha."
- `amount_changed`: "El monto cambió mientras tanto. Revisá el total y volvé a pagar."

### Aceptación

| Caso | Resultado |
|---|---|
| Quien llama no es admin, en cada action y lectura nueva | `requireRole` corta antes de validar |
| Guardar un guía o un folletero sin alias | Error bajo `payoutAccount`; no se guarda |
| Alias con mayúsculas y espacios | Se guarda normalizado |
| Folletero `percent` con 0, 101 o "10,5"; `fixed` con 0 o texto | Error bajo `commissionValue` |
| Cubre $ 33.000, modo monto $ 5.000 / modo final $ 28.000 | Descuento 500000, cobrado 2800000 en los dos |
| Cubre $ 33.333,33, modo 10 % | Descuento 333333 (igual que hoy) |
| Modo final = cubierto, o monto > cubierto | Error bajo `discountValue`; no se sube el comprobante |
| `hasDiscount` false con basura en `discountValue` | Se guarda sin descuento |
| `hasCommission` sin elegir folletero | Error bajo `promoterId`; no se sube el comprobante |
| `hasCommission` false con un `promoterId` viejo | Se guarda sin comisión |
| Reserva que ya tenía comisión (formulario viejo) | `commission_already_set` bajo `promoterId`; no queda pago |
| `setBookingCommission` con la comisión liquidada | Mensaje de `commission_settled`; nada cambia |
| Pagar por transferencia a un guía sin alias | Mensaje bajo `method` |
| `payPromoter` con el monto cambiado | `code: "amount_changed"` (el frontend refresca) |
| `payGuide` tras el renombre a `payoutSchema` | Funciona igual que antes |
| Logs | Ningún nombre, teléfono ni alias |

No hacer: calcular la comisión en TypeScript; fórmulas de plata fuera de `money.ts`; guardar el
porcentaje del descuento; un segundo esquema de pago; tocar el alta de usuarios, `voidPayment` o
`setBookingStatus`.

---

## T3 · Frontend (carril `frontend`, `frontend-react-craftsman`)

Skills: `impeccable` (seguir `DESIGN.md`; la dirección visual no se abre), `ponytail:ponytail`.
Depende de: T1. Trabaja contra los contratos de T2.

**Archivos propios**: `src/views/guides/**`; `src/views/promoters/**` (nuevo); `src/views/payments/**`;
`src/views/bookings/booking-detail-view.tsx` (y un archivo nuevo en `src/views/bookings/` para la
comisión); `src/views/finance/categories.tsx`, `expenses-view.tsx`, `income-view.tsx`, `results-view.tsx`,
`flow-card.tsx`, `add-expense-dialog.tsx`; `src/views/day/today-cards.tsx`, `day-view.tsx` (solo lo de
"por pagar"); `src/views/panel/settings-nav.tsx`; `src/app/(panel)/ajustes/folleteros/page.tsx` (nuevo),
`src/app/(panel)/guias/liquidacion/page.tsx`, `src/app/(panel)/reservas/[id]/booking-props.ts` y quien lo
consuma; `src/app/globals.css` (solo `--category-comisiones`);
`.impeccable/surfaces/src-app-panel-guias-liquidacion-page-tsx.md` y
`src-app-panel-reservas-id-page-tsx.md` (sumar lo nuevo al brief).
**No tocar**: `src/models/**`, `src/controllers/**`, `src/lib/**`, `src/components/ui/**`, `supabase/**`,
`src/views/users/**`, `src/views/shared/**` (si hace falta una primitiva, avisar en el log).

### Qué hace

**Guías**
- Ajustes → Guías: el diálogo suma "Alias o CBU" (`TextField`, `autoComplete="off"`, hint "A dónde se le
  transfiere el pago."). La fila muestra el alias; si falta, un `Badge` "Falta alias o CBU".
- Pagar: al elegir Transferencia, "Transferir a" con el alias en grande y un botón "Copiar" (toast
  "Copiado."). Sin alias: `FormAlert` de aviso con link a Ajustes; el error del servidor cae bajo el
  medio. En efectivo no se muestra nada.
- Historial de pagos: "Transferencia a alias.x" cuando el pago lo tiene.

**Folleteros**
- Ajustes → Folleteros (`/ajustes/folleteros`, pestaña nueva después de Guías): lista, alta, edición y
  `ActiveSwitch`, con las mismas primitivas que Guías (`SettingsList`, `SettingsRow`, `RowDetail`,
  `FormDialog`, `DialogForm`, `TextField`). Campos: nombre y apellido, teléfono, alias o CBU, y "¿Cómo
  cobra?" con dos radios ("Monto fijo por reserva", "Porcentaje de la actividad") y un campo que cambia
  (`MoneyField` / número en %; hint del porcentaje: "Sobre el precio de la actividad por la cantidad de
  personas, sin adicionales ni descuentos."). La fila muestra teléfono, alias y la regla ("$ 5.000 por
  reserva" / "10 % de la actividad"). Texto de desactivar: "No va a aparecer para marcarle comisiones. Su
  historial se conserva y, si le quedan comisiones sin pagar, las ves igual en la liquidación."
- Liquidación: la página lee `getSettlement` y `getPromoterSettlement` en paralelo. Debajo de la tabla de
  guías, un bloque "Folleteros" (solo si hay alguno). **No se copia la tabla**: `SettlementTable`, el
  botón y diálogo de pago, el de anular y el buscador se parametrizan por tipo (`"guide" | "promoter"`):
  rótulos ("Guía"/"Folletero", "Bajadas"/"Reservas", "bajadas"/"comisiones"), la action y el texto de
  `amount_changed` ("Se cargaron comisiones nuevas. Revisá el total antes de pagar."). La vista de
  servidor adapta cada liquidación a una fila común (id, nombre, activo, pendiente, último pago, cantidad,
  alias). El detalle del folletero es la lista de sus comisiones pendientes: día en que nació, actividad
  (`ActivityPill`) y día de la salida, "Reserva n.º" con link a `/reservas/<id>`, comisión; total abajo.

**Cobrar y reserva**
- Descuento (`payment-form.tsx`): tres opciones a la vista (botones `aria-pressed`, como el medio de
  pago): "Porcentaje", "Monto fijo", "Valor final". Un solo campo cuyo rótulo cambia: "Descuento, en %",
  "Descuento, en pesos" (`MoneyField`), "¿Cuánto paga al final?" (`MoneyField`). Cambiar de modo limpia el
  valor. La línea en vivo (`aria-live`) muestra siempre descuento en pesos, porcentaje (`percentText`) y a
  cobrar. Por defecto, Porcentaje.
- Comisión en el cobro: **solo si la reserva todavía no tiene comisión** y hay folleteros activos, un
  checkbox grande "Esta reserva vino por un folletero". Tildado: `Select` "¿Quién la trajo?" y, al elegir,
  la regla en texto ("Cobra $ 5.000 por reserva" / "Cobra 10 % de la actividad"), **sin calcular el monto**.
  Si la reserva ya tiene comisión: una línea de solo lectura "Comisión: <folletero> · <Money>".
  `booking-props.ts` suma `promoters` (los activos de `listPromoters()`), como hace con `accounts`.
- Detalle de la reserva: una línea "Comisión" junto a los pagos. Con comisión: folletero, monto, y
  "pendiente de pago" o "ya pagada"; mientras no esté pagada, "Cambiar" (diálogo con el `Select`) y
  "Quitar" (`ConfirmDialog`: "La reserva queda sin comisión. Podés volver a marcarla después."). Sin
  comisión y con al menos un pago vigente: "Agregar comisión". Se ve también en reservas canceladas.
- Lista de pagos: "Descuento <Money> (<percentText>). Cubre … de la reserva." Nada de comisión por pago.

**Balance**
- `categories.tsx`: `comisiones` con un ícono de lucide y `--category-comisiones` (un color nuevo de la
  tercera familia de `DESIGN.md`, distinguible de los ocho actuales y con el mismo contraste).
- Egresos: detalle "Pago a guía: X" / "Comisión de folletero: X" + " · Transferencia a <cuenta>" cuando
  hay, con link a Liquidación; los de folleteros no se anulan desde acá (como los de guías).
- Formulario de egreso: con `comisiones`, el hint "Los pagos a folleteros ya se cuentan solos desde
  Liquidación: acá cargá otras comisiones."
- Ingresos: la columna "Descuento %" pasa a "Descuento" en pesos, con el porcentaje chico al lado; en
  celular, "Con $ X de descuento".
- Resultados, gráfico y Hoy: la banda gris usa `pendingCents` / `pendingPercent` y dice "Por pagar a
  guías y folleteros". El aviso de Resultados desglosa `pendingGuideCents` y `pendingPromoterCents`, cada
  uno si es mayor a cero, con el link a Liquidación.

### Aceptación

| Caso | Resultado |
|---|---|
| Cada input nuevo | Error debajo, con `aria-describedby` y `aria-invalid` |
| Cubre $ 33.000, valor final $ 28.000 | En vivo: "Descuento $ 5.000 (15,2 %) · A cobrar $ 28.000" |
| Cambiar de modo de descuento con un valor escrito | El campo queda vacío y sin error viejo |
| Primer cobro de una reserva sin comisión | Se ve el checkbox; destildado, el pago va sin comisión aunque quede un folletero elegido |
| Cobro de una reserva con comisión | Línea de solo lectura; sin checkbox |
| Comisión ya pagada, en el detalle | Sin "Cambiar" ni "Quitar" |
| Liquidación sin folleteros cargados | Se ve exactamente como hoy |
| Folletero con comisiones pendientes | Fila con el monto y "Pagar $ X"; al pagar, pasa al historial |
| Reserva cancelada con comisión | Sigue figurando en la liquidación del folletero |
| Celular de 360 px | Opciones de descuento y tabla de folleteros sin cortes |
| Teclado | Se llega a cada opción y a "Copiar"; foco visible |
| Ninguna vista | Importa modelos, calcula comisiones ni suma plata fuera de `discountCents()` |

No hacer: una segunda tabla o un segundo diálogo de pago copiados; mostrar el titular en la liquidación
de folleteros; calcular el monto de la comisión en la vista; pantallas para el folletero; un componente
nuevo de pestañas.
