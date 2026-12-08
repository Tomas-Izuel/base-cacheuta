# 00 · Plan: alias de guías, folleteros (comisionistas) y descuentos en tres modos

Fecha: 2026-12-08. Estado: **propuesta revisada con las respuestas de Tomás y la clienta; falta la
aprobación final**. Nadie escribe código hasta aprobarla.

## 1. Problema y contexto

Tres pedidos de la oficina:

1. **Guías con alias o CBU obligatorio.** Al pagarle a un guía se ve a dónde transferir, y el egreso
   muestra la cuenta.
2. **Folleteros** (comisionistas): gente de afuera que cobra por cada reserva que trae. Son personas
   fijas (se cargan como los guías, sin usuario, con alias o CBU). Al cobrar una reserva se marca si
   tiene comisión y para quién. Se les paga una vez por semana, desde la misma Liquidación; el pago
   figura como egreso y lo pendiente como "por pagar", igual que los guías.
3. **Descuentos en tres modos**: porcentaje, monto fijo, o escribir el valor final y que el porcentaje se
   calcule solo. Hoy solo hay porcentaje entero.

Restricciones: MVC, invariantes en Postgres, escrituras por Server Action con Zod y rol verificado, un
mensaje por regla, plata en centavos enteros, nada de plata se borra, sumas en RPC, sin tests, ponytail.
Usuarios de más de 50 años. Solo rol administración toca todo esto.

## 2. Alcance

- **Un solo pipeline, una sola migración, un commit**: la demo del 10/12 ya pasó y estos son los cambios
  finales. T1 migración → T2 backend ∥ T3 frontend → review.
- Fuera, a propósito: usuario para folleteros; regla de comisión por actividad o por venta; recuperar
  comisiones ya pagadas; devoluciones (entrega 2, otro pipeline); alias en el alta de guía desde "Agregar
  persona"; folleteros en el formulario público.
- **`CLAUDE.md` hay que actualizarlo al aprobar** (Tomás o el hilo principal):
  - Plata → Descuento: tres modos; se guarda el descuento **en pesos**; el porcentaje se deriva para mostrar.
  - Egresos: categoría nueva **comisiones**.
  - Guías: alias o CBU, obligatorio en el formulario y para pagar por transferencia; el pago guarda la cuenta.
  - Sección nueva **Folleteros**: personas fijas sin usuario (nombre, teléfono, alias o CBU), regla fija
    por folletero (monto fijo por reserva, o porcentaje entero del subtotal de la actividad, sin
    adicionales y antes del descuento); **la comisión es de la reserva**, nace entera con el primer pago
    que la marca y queda congelada; nada de lo que pase después (anular, cancelar, no se presentó) la
    toca; se liquida "desde el último pago" en la misma Liquidación; el pago es egreso de comisiones.
  - Entregas: sumar esta tanda.

## 3. Lo que hay (hallazgos)

Leído: todas las migraciones, `src/models/{guides,payments,finance,bookings,fields}.*`, los controllers
de guías, pagos y balance, y las vistas de guías, pagos y balance.

**Guías y liquidación**
- `guides` (nombre, teléfono, `user_id`, `active`), escritura directa por RLS con grants **por columna**.
  También nace un guía desde `create_app_user` (alta de usuario de rol Guía), con nombre y teléfono.
- `guide_counts.guide_payment_id null` = pendiente. `pay_guide(guía, hasta, fecha, medio, esperado, nota)`
  bloquea al guía y a sus conteos pendientes, suma, compara con lo que vio la pantalla (`amount_changed`),
  inserta en `guide_payments` y cierra los conteos. `void_guide_payment` anula y los reabre.
- `guide_settlement(p_until)` y `guide_settlement_totals(p_until)` alimentan `/guias/liquidacion`
  (`SettlementView` → `SettlementTable` cliente, `PayGuideButton`, `VoidPaymentButton`).

**Egresos y "por pagar"**
- `private.expense_entries` (vista) = egresos a mano ∪ pagos a guías **derivados** (vigente: un renglón
  por actividad, categoría `sueldos`; anulado: uno sin actividad). Columna `guide_name`.
- `finance_summary(from, to, activity)` devuelve `pendingGuideCents`, `pendingGuidePercent` y
  `series[].pendingGuideCents`. Lo consumen `results-view.tsx`, `flow-card.tsx` y las tarjetas de Hoy.
- Categorías con CHECK en `expenses.category` y espejo en `EXPENSE_CATEGORIES` y `categories.tsx`.

**Reservas, pagos y descuento**
- `bookings` congela `unit_price_cents` y `passengers`; los adicionales van aparte en `booking_extras`.
  `booking_summaries` (vista) es de donde lee el detalle de la reserva.
- `payments`: `covered_cents`, `discount_percent` (0–100), `collected_cents` **generada**.
  `register_payment` bloquea salida → reserva antes de insertar.
- `private.income_entries` expone `discount_percent`; `income_list` lo emite; el CSV tiene "Descuento %".
- `payment-form.tsx`: "Agregar descuento" → un campo de porcentaje, cuenta en vivo con `discountCents()`.

**Herramientas**: Postgres local es **17** (`supabase/config.jsonc`). Context7 y el MCP de Supabase no
están conectados en esta sesión: no se consultó documentación de librerías porque el plan no introduce
APIs nuevas; lo único que depende de versión es `ALTER COLUMN … SET EXPRESSION` (Postgres 17). Se cargó
`supabase:supabase-postgres-best-practices` (FK indexadas, RLS con `(select …)`, `security definer` con
`search_path`, orden fijo de candados).

## 4. Decisiones (ya respondidas)

### 4.1 Alias o CBU de guías

- `guides.payout_account`: un solo campo "Alias o CBU" (alias 6–20 de `a-z 0-9 . -`, o CBU/CVU de 22
  dígitos). **Nullable en la base, obligatorio en el formulario, y `pay_guide` rechaza una transferencia
  sin alias** (`payout_account_missing`). Efectivo sigue andando.
- El guía creado desde Usuarios nace sin alias y se ve marcado "Falta alias o CBU". `create_app_user` no se toca.
- **El pago guarda una copia** (`guide_payments.payout_account`) cuando es transferencia: el egreso dice a
  qué cuenta se mandó ese día aunque el guía cambie de alias después.
- Al pagar: con Transferencia, "Transferir a: alias" y botón de copiar; sin alias, aviso con link a
  Ajustes → Guías.
- Egreso: detalle "Pago a guía: X · Transferencia a alias.x" (pantalla y CSV).

### 4.2 Descuentos

- `payments.discount_cents` es el único dato (0 ≤ descuento ≤ cubierto); `collected_cents` pasa a
  `covered − discount`; `discount_percent` **se elimina** después de volcar lo que había.
- El formulario manda **modo y valor**; **el servidor** (el `transform` del esquema, que la action corre
  en el servidor) calcula los centavos con la `discountCents()` de `lib/money.ts`. La base valida el
  rango (`invalid_discount`). No queda fórmula de porcentaje de descuento en SQL.
  - Porcentaje: entero 1–100 → `round(cubierto × % / 100)` (igual que hoy).
  - Monto fijo: > 0 y ≤ cubierto.
  - Valor final: ≥ 0 y < cubierto → descuento = cubierto − final.
- El % se muestra derivado con un helper único (`percentText`: "15,2 %", "10 %").
- Balance: tabla y CSV de ingresos pasan de "Descuento %" a **"Cubre" y "Descuento"** en pesos.

### 4.3 Folleteros: la comisión es de la reserva

- `promoters`: nombre, teléfono, `payout_account` (obligatorio: tabla nueva), **regla fija**
  `commission_mode` (`fixed` | `percent`) + `commission_value` (centavos si es fijo; entero 1–100 si es
  porcentaje), `active`. Nunca se borra. En pantalla "Folletero".
- **La comisión vive en `bookings`**: `promoter_id`, `commission_cents` (congelada), `commission_on`
  (el día en que nació) y `promoter_payment_id` (null = pendiente de liquidar). Sin tabla de comisiones.
- **Cuánto**: lo calcula la base con la regla del folletero en ese momento y lo congela.
  - `fixed`: `commission_value`, **por reserva**. *Supuesto a confirmar: es por reserva traída, no por
    persona.* Si fuera por persona es una línea en la RPC (× `passengers`), sin cambio de esquema.
  - `percent`: `round(passengers × unit_price_cents × % / 100)`: el subtotal de la actividad con el precio
    congelado, **sin adicionales y antes de cualquier descuento**.
  - Cambiar la regla del folletero después no toca las comisiones ya nacidas.
- **Cuándo nace**: entera, con el **primer pago que la marca** (`register_payment` con folletero);
  `commission_on` = fecha de ese pago. Pagar en partes no la divide.
- **Nada posterior la toca**: anular pagos, cancelar la reserva o "no se presentó" no cambian la comisión
  ni la sacan de lo pendiente. "Al folletero se le paga por llevar a la gente." `void_payment` y la
  cancelación **no se modifican**.
- **Corregirla** (lo más chico que cierra los casos reales: folletero mal elegido, o se olvidaron de tildar):
  una sola RPC `set_booking_commission(reserva, folletero | null)`, usable desde el detalle de la reserva
  **solo mientras no esté liquidada** (`commission_settled` si ya se pagó). Con folletero: la pone o la
  reemplaza, recalculada, con fecha de hoy; exige que la reserva tenga al menos un pago vigente
  (`commission_needs_payment`): sin plata no nace comisión. Con null: la quita. Una vez liquidada solo se
  toca anulando el pago al folletero en Liquidación.

| Opción de corrección | A favor | En contra |
|---|---|---|
| Ninguna | Cero código | Un tilde olvidado o un folletero mal elegido no tiene arreglo |
| Solo quitar | Mínimo | Si la reserva ya está paga, no hay un próximo pago para volver a marcarla |
| **Poner / cambiar / quitar mientras no esté liquidada** (recomendada) | Cierra los dos errores previsibles con una RPC y un diálogo chico | Una acción más en el detalle de la reserva |

### 4.4 Liquidación de folleteros

- `pay_promoter` espeja `pay_guide`: todo lo pendiente con `commission_on <= hasta`, monto esperado,
  medio, copia del alias. `void_promoter_payment` reabre esas comisiones.
- Misma pantalla `/guias/liquidacion`, mismo "hasta": debajo de la tabla de guías, la de folleteros (solo
  si hay alguno cargado). **Una sola `SettlementTable`**, un solo diálogo de pago y uno de anulación,
  parametrizados por tipo. ABM en Ajustes → Folleteros.
- Tablas espejo (`promoter_payments`) en lugar de generalizar las de guías: no se toca lo que ya funciona,
  y lo compartido de verdad está en las vistas.

### 4.5 Balance

- Categoría **`comisiones`** (CHECK, lista, color e ícono), también elegible al cargar un egreso a mano.
- `expense_entries`: `guide_name` → `payee_name`, + `payee_account`, + dos ramas de pagos a folleteros
  (vigente: un renglón por actividad de las reservas que cerró; anulado: uno sin actividad). La
  rentabilidad por actividad descuenta la comisión donde corresponde.
- `finance_summary`: suma `pendingPromoterCents` (comisiones nacidas en el período sin liquidar) y
  `pendingCents` (guías + folleteros, sumado en la base); `pendingGuidePercent` → `pendingPercent`;
  `series[].pendingGuideCents` → `series[].pendingCents`. La banda gris dice "Por pagar a guías y
  folleteros". Lo por pagar sigue **sin** contar como egreso.
- **Ingresos no muestran comisión**: es de la reserva, no del cobro; repetirla en cada cobro la contaría dos veces.
- Consecuencia a saber: una reserva cancelada con todos sus pagos anulados deja ingreso $ 0 y, igual, un
  egreso de comisión. Es lo que pidió la clienta.

## 5. Arquitectura

### 5.1 Migración única — `payout_discounts_promoters` (hilo principal)

**A. Alias de guías**
1. `guides`: `payout_account text` nullable, CHECK `~ '^([a-z0-9.-]{6,20}|[0-9]{22})$'`.
   `grant insert (payout_account), update (payout_account) on public.guides to authenticated` (los grants
   son por columna: sin esto el formulario falla con permiso denegado).
2. `guide_payments`: `payout_account text` nullable, mismo CHECK de formato, y
   `check (method <> 'cash' or payout_account is null)`. Los pagos viejos quedan en null.
3. `pay_guide` (`create or replace`, misma firma): bajo el candado del guía lee `payout_account`; si
   `p_method = 'transfer'` y es null → `raise exception 'payout_account_missing'`; inserta con la copia
   cuando es transferencia y null en efectivo.
4. `guide_settlement` (`create or replace`): cada guía suma `'payoutAccount', g.payout_account`.

**B. Descuentos** (en este orden)
5. `payments add column discount_cents bigint not null default 0`.
6. `update public.payments set discount_cents = covered_cents - collected_cents` (anulados incluidos).
7. `alter table public.payments alter column collected_cents set expression as (covered_cents - discount_cents)`
   (Postgres 17; reescribe la tabla, los valores no cambian; `booking_summaries` sigue en pie).
8. `add constraint payments_discount_range check (discount_cents between 0 and covered_cents)`.
9. `drop view private.income_entries`; `alter table public.payments drop column discount_percent`;
   recrear `private.income_entries` (`security_invoker`) igual que hoy, con `p.covered_cents` y
   `p.discount_cents` en lugar de `p.discount_percent` (conserva `account_id`).
10. `income_list` (`create or replace`): cada ítem emite `'coveredCents'` y `'discountCents'`; deja de
    emitir `'discountPercent'`.
    Verificación a mano: `sum(collected_cents)` antes y después tiene que dar lo mismo.

**C. Folleteros**
11. `promoters`: `id`, `full_name` (1–120), `phone` (mismo CHECK que guías), `payout_account text not null`
    (CHECK de formato de A.1), `commission_mode text not null check (in ('fixed','percent'))`,
    `commission_value bigint not null check (commission_value > 0)`,
    `check (commission_mode <> 'percent' or commission_value <= 100)`, `active`, `created_at`,
    `created_by`. RLS: política `for all to authenticated` con `(select private.is_admin())`.
    `grant select`; `grant insert/update (full_name, phone, payout_account, commission_mode, commission_value, active)`.
12. `promoter_payments`: espejo de `guide_payments` (`promoter_id`, `period_to`, `paid_on`, `method`
    cash/transfer, `amount_cents > 0`, `payout_account` con los dos CHECK de A.2, `notes`, alta y
    anulación con `promoter_payments_void_together`). Índices en `promoter_id` y `paid_on`. RLS solo
    lectura admin; escritura solo por RPC.
13. `bookings`:
    - `promoter_id bigint references promoters`, `commission_cents bigint check (commission_cents >= 0)`,
      `commission_on date`, `promoter_payment_id bigint references promoter_payments`;
    - `check ((promoter_id is null) = (commission_cents is null) and (promoter_id is null) = (commission_on is null))`
      y `check (promoter_payment_id is null or promoter_id is not null)`;
    - índices: `(promoter_id) where promoter_id is not null` y `(promoter_payment_id)`;
    - ningún grant de escritura nuevo: solo las RPC las tocan.
14. `private.set_commission(p_booking_id bigint, p_promoter_id bigint, p_on date) returns void`
    (`security definer`, sin grant a nadie): **supone la reserva ya bloqueada por quien llama**. Lee
    `commission_mode` y `commission_value` de un folletero **activo** (si no, `promoter_inactive`); calcula
    `fixed` → `commission_value`; `percent` → `(passengers * unit_price_cents * commission_value + 50) / 100`;
    escribe `promoter_id`, `commission_cents`, `commission_on` en la reserva.
15. `register_payment`: `drop` de la firma actual y `create` con `p_discount_cents bigint` en el lugar de
    `p_discount_percent` y, al final, `p_promoter_id bigint default null`.
    - Valida `coalesce(p_discount_cents, 0) between 0 and p_covered_cents`, si no `invalid_discount`.
    - Si viene `p_promoter_id`: con la reserva ya bloqueada, si ya tiene `promoter_id` →
      `commission_already_set`; si no, `private.set_commission(reserva, folletero, p_paid_on)` **en la
      misma transacción que el pago**.
    - `revoke … from public, anon` + `grant … to authenticated` de la firma nueva.
16. `set_booking_commission(p_booking_id bigint, p_promoter_id bigint) returns void`: admin; `for update`
    sobre la reserva (inexistente → `invalid_transition`); si `promoter_payment_id is not null` →
    `commission_settled`. Con `p_promoter_id` null: pone las tres columnas en null. Con valor: exige al
    menos un pago vigente de la reserva (si no, `commission_needs_payment`) y llama a
    `private.set_commission` con la fecha de hoy en Argentina (reemplaza si había otra).
17. `void_payment` y la cancelación de reservas: **sin cambios**.
18. `pay_promoter(p_promoter_id, p_period_to, p_paid_on, p_method, p_expected_cents, p_notes) returns bigint`:
    admin; fecha no futura (`future_payment_date`); `for update` sobre el folletero (una comisión nueva
    espera: su FK toma key share); bloquea y suma `commission_cents` de `bookings` con ese `promoter_id`,
    `promoter_payment_id is null`, `commission_on <= p_period_to` (**sin mirar el estado de la reserva**);
    0 → `nothing_to_pay`; distinto del esperado → `amount_changed` con `detail`; inserta el pago (copia
    del alias si es transferencia) y marca esas reservas **por id**.
19. `void_promoter_payment(p_payment_id, p_reason)`: como `void_guide_payment`; pone
    `promoter_payment_id = null` en sus reservas.
20. `promoter_settlement(p_until) returns jsonb` (tipo `PromoterSettlement[]`): por folletero activo, o con
    algo pendiente, o con un pago vigente en los últimos 90 días: `promoterId, promoterName, active,
    payoutAccount, commissionMode, commissionValue, pendingCents, bookings` (cantidad pendiente),
    `lastPaidOn` y `lines` (hasta 200, más viejas primero): `bookingId, commissionOn, activityId,
    activityName, date` (día de la salida), `commissionCents`. **Sin nombre del titular.**
21. `promoter_settlement_totals(p_until)`: `pendingCents, bookings, promotersOwed`.
22. `booking_summaries` (`create or replace`, **mismas columnas en el mismo orden y, al final**):
    `promoter_id`, `promoter_name` (left join `promoters`), `commission_cents`, `commission_on`,
    `commission_settled` (`promoter_payment_id is not null`). Los demás consumidores no cambian.

**D. Balance**
23. `expenses.category`: `drop constraint expenses_category_check` y recrearlo con `'comisiones'`.
24. `drop view private.expense_entries` y recrearla con las columnas `source, source_id, entry_date,
    category, detail, payee_name, payee_account, activity_id, activity_name, amount_cents, voided,
    void_reason, created_by_name`:
    - a mano: `payee_*` null;
    - guía vigente / anulado (como hoy): `payee_name = g.full_name`, `payee_account = gp.payout_account`;
    - `'promoter_payment'` vigente, categoría `'comisiones'`: lateral sobre `bookings` → `departures`
      con `promoter_payment_id = pp.id`, agrupado por actividad, `sum(commission_cents)`, solo `> 0`;
    - `'promoter_payment'` anulado: un renglón sin actividad con `pp.amount_cents` y el motivo.
25. `expense_list` (`create or replace`): emite `'payeeName'` y `'payeeAccount'` en lugar de `'guideName'`.
26. `finance_summary` (`create or replace`, misma firma): CTE de comisiones pendientes (`bookings` con
    folletero, sin `promoter_payment_id`, `commission_on` en el período, filtro de actividad por su
    salida). Claves: `pendingGuideCents` (igual), `pendingPromoterCents`, `pendingCents` (suma),
    `pendingPercent` (reemplaza a `pendingGuidePercent`, mismo tope, sobre `pendingCents`);
    `series[].pendingCents` (por `work_date` y `commission_on`) reemplaza a `series[].pendingGuideCents`.
27. Revoke/grant de `set_booking_commission`, `pay_promoter`, `void_promoter_payment`,
    `promoter_settlement`, `promoter_settlement_totals`, como las de guías.

**Aparte**: `supabase/seeds/heavy.sql` (sin commitear) inserta `discount_percent`: pasarlo a `discount_cents`.

Orden de candados (sin ciclos): `register_payment` salida → reserva (+ key share del folletero por FK);
`set_booking_commission` reserva (+ key share); `pay_promoter` folletero → sus reservas pendientes;
`void_promoter_payment` su pago → sus reservas. Una reserva pendiente de un folletero ya tiene su FK
puesta, así que quien la tiene bloqueada no espera a ese folletero.

### 5.2 TypeScript

| Capa | Qué |
|---|---|
| `src/lib` | `money.ts`: `percentText`. `errors.ts`: `payout_account_missing`, `invalid_discount`, `promoter_inactive`, `commission_already_set`, `commission_settled`, `commission_needs_payment`; `nothing_to_pay` y `amount_changed` con texto neutro |
| `src/models` | `fields.schema.ts`: `payoutAccount`. `guides.*`, `payments.*`, `bookings.model.ts`, `finance.*`, `types.ts`. Nuevos: `promoters.schema.ts`, `promoters.model.ts` |
| `src/controllers` | `guides.actions.ts`, `payments.actions.ts`, `bookings.actions.ts` (comisión de la reserva), `finance.controller.ts` (CSV), `action-result.ts`. Nuevos: `promoters.controller.ts`, `promoters.actions.ts` |
| `src/views` | guías (diálogo, fila), liquidación generalizada, `promoters/` (ABM), cobro (descuento + comisión), detalle de la reserva (comisión), balance (categoría, egresos, ingresos, por pagar) |
| `src/app` | `/ajustes/folleteros`; liquidación lee los dos controllers; `booking-props.ts` suma los folleteros activos |

Sin services nuevos.

## 6. Transversales

- **Autorización**: todo admin. RLS en las tablas nuevas, `private.is_admin()` dentro de cada RPC pública,
  `requireRole("admin")` en cada página y action.
- **Plata**: centavos enteros; comisión, cobrado y pendientes calculados en la base; ninguna suma en
  TypeScript. La única aritmética del cliente es la vista previa del descuento, con `discountCents()`; el
  servidor recalcula. La comisión **no** se previsualiza con cuentas: el formulario muestra la regla
  ("$ 5.000 por reserva" / "10 % de la actividad") y el monto real aparece al guardar.
- **Nada se borra**: folleteros se desactivan; pagos a folleteros se anulan con motivo. Quitar una
  comisión **no liquidada** la deja en null (todavía no es plata movida, como un conteo pendiente).
- **Datos personales**: alias/CBU y teléfonos son datos personales: nunca en logs (`failure` recibe solo
  ids), URLs ni títulos. La liquidación de folleteros no muestra titulares.
- **Fechas**: "hoy" siempre `America/Argentina/Buenos_Aires`.
- **Fallas previstas**: alias faltante al transferir; monto que cambió entre ver y pagar; folletero
  desactivado entre abrir y guardar; reserva que ya tenía comisión (formulario viejo); comisión ya
  liquidada; descuento mayor que lo cubierto. Cada una con su código y su mensaje.
- **Migración**: reescribe `payments` (tabla chica, bloqueo breve) y cambia la firma de
  `register_payment`: migración y código van en el **mismo deploy**. Producción tiene que ser Postgres 17.
- **Refresco**: `refresh()` en cada action, como hoy.

## 7. Preguntas que quedan

1. **Para la clienta**: el monto fijo, ¿es **por reserva** (supuesto del plan) o por persona?
2. **Para Tomás**: ¿de acuerdo con poder poner, cambiar o quitar la comisión desde el detalle de la
   reserva mientras no esté liquidada (4.3)? La alternativa es no permitir ninguna corrección.
