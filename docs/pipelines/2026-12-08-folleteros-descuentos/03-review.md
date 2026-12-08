# 03 · Revisión: alias de guías, descuentos en tres modos y folleteros

**Veredicto: APPROVED** (sin bloqueantes; 6 menores y 4 detalles, ninguno frena el commit).

## Resumen

Diff del árbol de trabajo contra `HEAD` (rama `main`, sin commitear): 42 archivos modificados (+946 −279), más los
nuevos `src/{models,controllers}/promoters.*`, `src/views/promoters/**`, `src/views/bookings/booking-commission.tsx`,
`src/views/guides/settlement-kind.ts`, `src/app/(panel)/ajustes/folleteros/**` y la migración
`supabase/migrations/20261208120000_payout_discounts_promoters.sql`. Fuera de la revisión, como se pidió:
`supabase/seeds/`, `transcript.md`, `notas.md`.

Verificado, no solo leído:

- `pnpm typecheck` limpio. `pnpm lint` sin errores (3 warnings viejos en `.impeccable/comps/balance-comp.mjs`, ajenos).
- Base local, después de la migración:
  - `booking_summaries` conserva `SELECT` para `authenticated` y nada para `anon`. `private.income_entries` y
    `private.expense_entries` existen y solo las leen funciones `security definer`. No quedó ningún objeto colgado:
    las únicas funciones que nombran esas vistas o `collected_cents` son `finance_summary`, `day_schedule`,
    `income_list`, `expense_list` y `register_payment`, y ninguna función de `public` o `private` nombra ya
    `discount_percent`.
  - ACL de las seis RPC nuevas y de las cinco reemplazadas: `{postgres, service_role, authenticated}`, sin `anon` ni
    `PUBLIC`. `private.set_commission`: solo `postgres`. Todas con `private.is_admin()` en el cuerpo y `search_path = ''`.
  - `promoters`: RLS de admin, `INSERT`/`UPDATE` por columna, sin `DELETE`. `promoter_payments` y las columnas de
    comisión de `bookings`: solo lectura; se escriben únicamente por RPC.
- Contrato TS ↔ SQL, nombre por nombre: parámetros de `register_payment` (`p_discount_cents`, `p_promoter_id`),
  `set_booking_commission`, `pay_promoter`, `void_promoter_payment`, `promoter_settlement(_totals)`; claves JSON de
  `PromoterSettlement`, `PromoterSettlementTotals`, `GuideSettlement.payoutAccount`, `IncomeEntry`
  (`coveredCents`, `discountCents`), `ExpenseEntry` (`payeeName`, `payeeAccount`, `promoter_payment`) y
  `FinanceSummary` (`pendingPromoterCents`, `pendingCents`, `pendingPercent`, `series[].pendingCents`). Coinciden.
- Candados: `pay_promoter` contra `set_booking_commission` y `register_payment` no pagan una comisión que se está
  quitando ni dejan una nueva afuera (candado del folletero + `for update` por reserva, con la condición releída).

No verificado: nada en pantalla (ni 360 px, ni teclado, ni lector de pantalla), ni las RPC ejecutadas con sesión de
rol guía (leído y por ACL; el hilo principal ya hizo la prueba de humo).

## Hallazgos

### Menores

**m1 · Rótulos de la regla duplicados y un export muerto** — `src/models/promoters.schema.ts:5`, `src/views/promoters/promoter-dialog.tsx:15-18`

`COMMISSION_MODE_LABELS` no lo importa nadie; el diálogo declara su propio `MODES` con los mismos dos textos. Si
mañana se cambia "Porcentaje de la actividad" en uno, el otro queda viejo. Arreglo: que el diálogo arme las opciones
desde `COMMISSION_MODE_LABELS`, o borrar el export.

**m2 · El selector "¿Quién la trajo?" está escrito dos veces** — `src/views/payments/payment-form.tsx:343-368`, `src/views/bookings/booking-commission.tsx:36-57`

Mismo rótulo, mismo hint con `commissionRuleText`, mismo `Select`, mismo placeholder. Arreglo: un solo componente en
`src/views/promoters/` (recibe `control`, `name` y `promoters`) usado en los dos lugares.

**m3 · La validación "entero de 1 a 100" está dos veces** — `src/models/payments.schema.ts:54-55`, `src/models/promoters.schema.ts:23-24`

La misma expresión regular y el mismo rango, con dos mensajes casi iguales. No es cuenta de plata (esa quedó una sola,
en `resolveDiscount` + `discountCents`), pero es la misma regla en dos archivos. Arreglo: un helper chico en
`fields.schema.ts` que devuelva el entero o `null`.

**m4 · Los rótulos por tipo no salen todos de `SETTLEMENT_COPY`** — `src/views/guides/void-payment-dialog.tsx:11`, `src/views/guides/pay-dialog.tsx:53`

`UNITS` repite `SETTLEMENT_COPY[kind].units[1]`, y la descripción del diálogo de pago resuelve "Bajadas"/"Comisiones"
con un ternario propio. Arreglo: leerlos de `SETTLEMENT_COPY` (sumando la clave que falte).

**m5 · Teléfono y alias de todos los folleteros viajan al navegador en cada reserva** — `src/app/(panel)/reservas/[id]/booking-props.ts:11-13`

`promoters` llega entero (`Promoter[]`, con `phone` y `payoutAccount`) a `PaymentForm` y `BookingCommission`, que son
componentes de cliente y solo usan id, nombre y regla. Es pantalla de admin, así que no hay fuga hacia otro rol; es
dato personal de más en el HTML de cada detalle de reserva. Arreglo: pasar solo `id`, `fullName`, `commissionMode` y
`commissionValue`.

**m6 · Historial de pagos de folleteros: el tope puede superar `max_rows`** — `src/models/promoters.model.ts:79`

`limit(50 × folleteros)` pasa de 1000 con más de 20 folleteros en la liquidación y PostgREST corta sin avisar: a los
que cobraron hace más tiempo les faltarían pagos en el historial (solo en la lista; ningún total sale de ahí). Es el
mismo criterio que ya tiene `listPaymentsByGuides`. Se acepta hoy; si la lista crece, pasa a una RPC con tope por
persona.

### Detalles

- `src/views/payments/payment-list.tsx:78`: quedó una línea con la sangría rota al sacar `discount`.
- `src/views/guides/settlement-view.tsx:3-4`: `next/link` importado después de `@/lib/dates`.
- `supabase/migrations/20261208120000_payout_discounts_promoters.sql:198`: `bookings_promoter_payment_id_idx` podría
  ser parcial (`where promoter_payment_id is not null`), como el de `promoter_id`. Sin efecto visible hoy.
- `src/models/payments.schema.ts:76`: `selectedId("")` usado como validador con mensaje vacío; el mensaje real se
  agrega al lado, así que el usuario nunca lo ve.

### Revisado y sin hallazgo

- **Plata**: centavos enteros de punta a punta. El descuento lo recalcula el servidor desde modo y valor
  (`paymentSchema` → `resolveDiscount`); el cliente no manda centavos de descuento y la base valida el rango y tiene
  el CHECK. La comisión se calcula solo en SQL (`private.set_commission`, mitad hacia arriba); ninguna vista la
  calcula. Ninguna suma de plata en TypeScript: totales, pendientes y "por pagar" vienen de las RPC. `percentText`
  es texto para mostrar.
- **Comisión**: nace con el pago en la misma transacción (si falla `promoter_inactive` o `commission_already_set`, el
  pago no queda); anular, cancelar o "no se presentó" no la tocan (decisión del usuario, respetada); liquidada no se
  puede cambiar ni quitar.
- **Autorización**: `requireRole("admin")` en cada página, lectura y action nueva, antes de validar.
- **Datos personales**: la liquidación de folleteros no trae ni muestra al titular; los links llevan solo el id de la
  reserva; los logs llevan solo ids; títulos de página sin nombres; la búsqueda queda en estado local.
- **Zod y errores**: un mensaje por regla en los esquemas nuevos; los errores del servidor caen bajo su campo
  (`method`, `paidOn`, `discountValue`, `promoterId`, `payoutAccount`, `commissionValue`).
- **DRY**: una sola `SettlementTable`, un solo diálogo de pago y uno de anular, parametrizados por tipo;
  `payoutSchema` compartido; `idSchema`, `notFound`, `fieldError` y `rpcFailure` movidos a `action-result.ts`.
- **Capas y alcance**: las páginas no importan `@supabase/*`, las vistas no importan modelos, las `.actions.ts`
  exportan solo funciones async. Sin tests. La migración es del hilo principal. `CLAUDE.md` ya refleja las reglas
  nuevas.

## Bloqueantes

Ninguno.

## Lo bueno

- La regla "la comisión es de la reserva" quedó en la base (columnas con CHECK, sin grants de escritura, RPC con
  candados), no en la interfaz.
- `resolveDiscount` es de verdad la única cuenta: la usa la vista previa y el servidor.
- La migración recrea las vistas con sus permisos y no dejó nada colgado.
- El aviso de las 200 líneas en el detalle del folletero dice que el total suma todas.

## Nota fuera de la revisión

`supabase/seeds/` está sin trackear y no está en `.gitignore`: antes de commitear, confirmar que no tiene datos reales
del relevamiento.
