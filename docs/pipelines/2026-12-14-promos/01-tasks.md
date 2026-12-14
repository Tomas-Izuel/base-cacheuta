# 01 · Tareas: promos y su desempeño

Ver `00-plan.md`. Nadie escribe tests. Verificación de cada tarea: `pnpm typecheck` y `pnpm lint`
(**pnpm**, nunca npm). Los agentes de desarrollo no escriben migraciones ni tocan
`src/lib/database.types.ts`. Backend y frontend corren en paralelo contra los contratos de acá: el
`typecheck` cierra recién con los dos terminados.

Orden: **T1 → (T2 backend ∥ T3 frontend) → review → un commit**.

Corte de archivos: backend = `src/models/**`, `src/controllers/**`, `src/lib/**` (menos
`database.types.ts`). Frontend = `src/views/**`, `src/app/**`, `.impeccable/surfaces/**`. Nadie cruza.

Cada tarea de desarrollo tiene **parte A (promos y borrado)** y **parte B (desempeño)**. Las dos entran
en este pipeline (decisión de Tomás).

---

## T1 · Migración `promos` (carril `schema`, **hilo principal**)

Skills: `supabase:supabase`, `supabase:supabase-postgres-best-practices`.
Contenido: `00-plan.md` 6.1, puntos 1 a 18, en ese orden. Después `pnpm db:types` y, si
`supabase/seeds/heavy.sql` inserta en `bookings` o `booking_extras`, revisar que siga cargando.

Aceptación, a mano en local:

| Caso | Resultado |
|---|---|
| **Sin regresiones** | |
| `booking_summaries` de todas las reservas existentes, antes y después | Mismos `total_cents`, `balance_cents`, `deposit_cents`, `payment_status` y comisión |
| `create_booking` y `set_booking_status` | Sin cambios de comportamiento |
| `register_payment` sobre una reserva común | Un solo pago, mismos errores y mismo resultado que antes |
| `set_commission` `percent` sobre una reserva común | Mismo monto que antes |
| `finance_summary`, `income_list`, `expense_list`, `calendar_range` | Mismos números |
| **Catálogo** | |
| `save_promo` sin actividades, con una repetida o con precio negativo | `invalid_promo`, nada escrito |
| Promo `group` sin `max_passengers`, o `person` con él | Lo rechaza el CHECK |
| Dos promos con el mismo nombre (mayúsculas o espacios distintos) | `promos_name_key` |
| `save_promo` sobre una promo existente | Precio y renglones reemplazados; `active` y las reservas ya creadas, intactos |
| `update promos set active = false` como admin | Funciona; `update` de otra columna, permiso denegado |
| `promo_activities` / `promo_extras` | Sin columna de precio |
| **Borrado** | |
| `delete` de una promo sin reservas, como admin | Se borra con sus renglones |
| `delete` de una promo con una reserva (aunque esté cancelada) | 23503 por `bookings_promo_id_fkey`; nada borrado |
| `delete` de una actividad recién creada, con horarios en dos temporadas | Se borra; sus `schedule_slots` también; las temporadas quedan |
| `delete` de una actividad con una salida | 23503 por `departures_activity_id_fkey` |
| `delete` de una actividad con bajadas de guías | 23503 por `guide_counts_activity_id_fkey` |
| `delete` de una actividad con un egreso (aunque esté anulado) | 23503 por `expenses_activity_id_fkey` |
| `delete` de una actividad que está en una promo | 23503 por `promo_activities_activity_id_fkey` |
| `delete` de un adicional | Permiso denegado (no se agregó) |
| `delete` de actividad o promo como rol guía | Ninguna fila borrada |
| **Alta y reparto del precio** | |
| Promo `group` (máx. 3) a $ 50.000: cabalgata (lista $ 20.000) + asado (lista $ 10.000); 3 personas | Una reserva: `unit_price_cents = activity_cents = 3333333`; adicional `from_promo`, cantidad 1 × 1666667; total 5000000; `list_cents = 9000000`; `pack_id = id` |
| La misma con 2 personas | Mismo reparto y mismo total; `list_cents = 6000000` |
| La misma con 4 personas | `promo_passengers_exceeded` con `detail {max: 3}` |
| Promo `person` a $ 40.000: rafting (lista $ 30.000) + cabalgata ($ 20.000) + almuerzo ($ 10.000); 3 personas | Dos reservas con el mismo `pack_id` (la de la hora más temprana). Rafting principal: `activity_cents = 6000000` + almuerzo 2000000; cabalgata 4000000. Suma: 12000000 exactos |
| `list_cents` de esas dos | 12000000 (rafting + almuerzo) y 6000000 |
| Cualquier reparto | La suma de `activity_cents` del pack más los adicionales `from_promo` es exactamente el precio de la promo |
| Todas las listas en 0, dos actividades, promo `group` a $ 10.000,01 | 500000 y 500001; adicionales de la promo en 0 |
| Una actividad con lista 0 y otra con precio | La de lista 0 queda con `activity_cents = 0` |
| Cambiar la lista y reservar de nuevo la misma promo | Reparto distinto, mismo total; la reserva anterior no cambia |
| Adicional suelto (transporte × 2) en un alta con promo | En la principal, precio de lista, `from_promo = false`; suma al total y a `list_cents`; no entra en el reparto |
| Adicional suelto que ya está en la promo | `invalid_extra` |
| `p_times` sin una actividad de la promo, o con una de más | `promo_mismatch` |
| Promo, actividad o adicional de la promo desactivados | `promo_inactive` / `activity_inactive` / `invalid_extra`; nada escrito |
| Una salida del pack sin cupo, sin `p_force` | `capacity_exceeded` con `activityId` y `startTime`; ninguna reserva ni salida a medias que ocupe |
| Lo mismo con `p_force` | Se crean todas |
| Cambiar el precio de la promo después | Las reservas no cambian |
| **Cobro del pack** | |
| Pack de dos reservas ($ 80.000 y $ 40.000), cobro de $ 36.000 | Dos pagos: $ 24.000 y $ 12.000; las dos con `deposit_covered`; mismo `receipt_path` |
| Segundo cobro de $ 30.000 | Todo a la primera (le faltaban $ 56.000): un solo pago |
| Cobro por el saldo entero | Las dos en `paid`; suma de `covered_cents` = total del pack |
| Cobro mayor que el saldo del pack | `exceeds_balance` con el saldo del pack |
| Cobro repartido con descuento de $ 1.000,01 | La suma de `discount_cents` de las partes es exacta; ninguna supera su `covered_cents` |
| Pack con una reserva cancelada | No recibe nada; el saldo del pack no la cuenta |
| Cobrar desde una reserva cancelada del pack | `booking_cancelled` |
| `void_payment` de una de las partes | Se anula solo esa; el saldo de esa reserva vuelve |
| **Comisión** | |
| El pack `person` de arriba (actividades $ 60.000 + $ 40.000 tras el reparto, almuerzo $ 20.000), folletero `percent` 10 | Una comisión de 1000000 en la principal; la otra reserva, sin columnas de comisión |
| Mismo pack, folletero `fixed` $ 5.000 | Una sola comisión de 500000 |
| Segundo cobro con `p_promoter_id`, desde la otra reserva del pack | `commission_already_set`; ningún pago insertado |
| `set_booking_commission` llamada con la reserva no principal | Escribe en la principal |
| `booking_summaries` de las dos reservas | Las dos muestran la misma comisión |
| `promoter_settlement`, `finance_summary` | La comisión cuenta una sola vez |
| **Pack** | |
| `cancel_pack` con una reserva confirmada y otra realizada | Cancela solo la confirmada, con el motivo |
| `booking_pack` de una reserva común | null |
| `booking_pack` de un pack con una cancelada | Sumas sin la cancelada; `bookings` la lista igual |
| `day_schedule` | Cada reserva trae `promoName` (null sin promo); el resto, igual |
| **Desempeño** | |
| `promo_performance` con dos packs en el período y uno cancelado | `packs = 2`; la cancelada no suma en nada |
| Pack de dos actividades y 3 personas | `passengers = 3`; `withPromo = 6` (3 por actividad) |
| Promo `group` usada por pocas personas, más cara que la lista | `discountCents` negativo |
| `collectedCents`, `commissionCents`, `resultCents` | Pagos no anulados; comisión una vez; resta hecha en la base |
| `previousPassengers` con período del 1 al 10 | Cuenta del 21 al 31 del mes anterior |
| Rango invertido o de más de 731 días | `invalid_range` |
| **Permisos** | |
| RPC nuevas como `anon` | Sin permiso de `execute` |
| RPC nuevas como usuario de rol guía | `not_authorized` |
| `promos`, `promo_activities`, `promo_extras` como rol guía | Sin filas |

No hacer: tocar `create_booking`, `set_booking_status`, `void_payment`, `finance_summary`, `income_list`,
`expense_entries`, `calendar_range` ni las políticas existentes; una tabla de packs; guardar totales o
saldos; precio por renglón en la promo; el reparto con `numeric` o float; un chequeo de "está usada" en
una función (lo decide la FK); cascade sobre algo con historia; borrado de adicionales; cambiar la firma
de `register_payment`.

---

## T2 · Backend (carril `backend`, `senior-backend-engineer`)

Skills: `supabase:supabase`, `ponytail:ponytail`. Depende de: T1 (tipos regenerados).

**Archivos propios**: `src/models/types.ts`, `settings.schema.ts`, `settings.model.ts`,
`bookings.schema.ts`, `bookings.model.ts`, `finance.model.ts`; `src/controllers/settings.controller.ts`,
`settings.actions.ts`, `bookings.controller.ts`, `bookings.actions.ts`, `finance.controller.ts`;
`src/lib/errors.ts`.
**No tocar**: `src/views/**`, `src/app/**`, `supabase/**`, `src/lib/database.types.ts`,
`src/models/payments.*`, `src/controllers/payments.actions.ts` (el cobro no cambia de contrato),
`src/lib/money.ts`.

### Contratos (descritos, no código)

**DRY antes que nada**: promos se escribe mirando actividades y adicionales en `settings.*` y reusando
(`save`, `toggle`, `writeFailure`, `CONSTRAINT_ERRORS`, `setRowActive`, `LIST_LIMIT`, y `deleteSeason` /
`deleteSeasonRow` como molde del borrado). El `idSchema` y el
`notFound` locales de `settings.actions.ts` ya existen en `action-result.ts`: usar esos.

#### Parte A

**`types.ts`**
- `Promo`: `id, name, pricing ("group" | "person"), priceCents, maxPassengers (number | null), active`,
  `activities: { activityId, name }[]`, `extras: { extraId, name }[]`.
- `BookingPack`: lo que devuelve `booking_pack` (plan 6.1.12).
- `BookingDetail` suma `promoName: string | null`, `activityCents: number`,
  `listCents: number | null`, `pack: BookingPack | null`. `BookingExtra` suma `fromPromo: boolean`.
  `Payment` no cambia (ya tiene `bookingId`).
- `DayBooking` suma `promoName: string | null`.

**`settings.schema.ts`** — `promoSchema` (un esquema, cliente y servidor):
- `name`: "Ingresá el nombre de la promo, por ejemplo Cabalgata con asado."
- `pricing`: `group` | `person` → "Elegí si el precio es para todo el grupo o por persona."
- `maxPassengers`: solo con `group` → "Ingresá para cuántas personas es la promo, de 1 en adelante."; tope
  999. Con `person` se ignora (un valor viejo en un campo oculto no traba el guardado) y sale null.
- `price`: con `group`, `money("Ingresá el precio de la promo para todo el grupo.")`; con `person`,
  `money("Ingresá el precio de la promo por persona.")` (un campo, el mensaje según el tipo).
- `activityIds`: mínimo una → "Elegí al menos una actividad."
- `extraIds`: puede ir vacío.

**`settings.model.ts`** — `listPromos()` (promos con sus renglones y nombres embebidos, por nombre, tope
`LIST_LIMIT`), `savePromoRow(data, id?)` por la RPC `save_promo`; `"promos"` entra en `ActiveTable`.
`deletePromoRow(id)` y `deleteActivityRow(id)`: un `delete` con la sesión, devuelven si borraron una fila;
el error de FK sube tal cual. **Ningún chequeo previo de uso.**
**`settings.controller.ts`** — `listPromos(): Promise<Promo[]>` con `requireRole("admin")`.
**`settings.actions.ts`** — `savePromo(input, id?)` y `setPromoActive(id, active)` con los helpers que ya
hay. `promos_name_key` → bajo `name`: "Ya hay una promo con ese nombre." `invalid_promo` como mensaje del
formulario.
- `deletePromo(id)` y `deleteActivity(id)`: rol, id válido, `delete`, `refresh()`. Un 23503 se traduce
  **por nombre de restricción** (sumarlos a `CONSTRAINT_ERRORS`, que ya resuelve 23503) y vuelve con
  `code: "in_use"` para que la pantalla ofrezca desactivar:
  - `bookings_promo_id_fkey`: "Esta promo ya tiene reservas: desactivala para que no aparezca más."
  - `departures_activity_id_fkey`: "Esta actividad ya tiene reservas: desactivala para que no aparezca más."
  - `guide_counts_activity_id_fkey`: "Esta actividad tiene bajadas de guías cargadas: desactivala para que no aparezca más."
  - `expenses_activity_id_fkey`: "Esta actividad tiene egresos cargados: desactivala para que no aparezca más."
  - `promo_activities_activity_id_fkey`: "Esta actividad está en una promo. Sacala de la promo o borrá la promo, y volvé a intentar."
  Fila inexistente → `notFound`.

**`bookings.schema.ts`** — `bookingSchema` sigue siendo el único esquema del formulario y suma:
- `promoId`: "" (sin promo) o un id.
- `times`: `{ activityId, startTime }[]`, usado solo con promo: cada `startTime` con `clockTime`
  ("Elegí la hora." bajo `times.<i>.startTime`).
- Sin promo: `activityId` y `startTime` obligatorios, como hoy, y `times` se ignora.
- Con promo: `times` con al menos un renglón → "Elegí el horario de cada actividad de la promo.";
  `activityId` y `startTime` se ignoran.
- El resto (titular, personas, `extras` con cantidad ≤ personas, notas), igual. El tope N y la
  composición los valida la base.
- `cancelBookingSchema` suma `wholePack: boolean`.

**`bookings.model.ts`**
- `insertPromoBooking(data, force)` → RPC `create_promo_booking`; devuelve el id de la principal.
- `fetchBooking`: lee las columnas nuevas de `booking_summaries` y `from_promo`; si la reserva tiene
  `pack_id`, llama a `booking_pack` y trae los pagos de **todas** las reservas del pack (mismo select,
  `in` sobre sus ids, mismo orden y tope). Sin sumar nada en TypeScript.
- `cancelPack(id, reason)` → RPC `cancel_pack`.

**`bookings.controller.ts`** — `getBookingFormData` suma `promos`: las activas cuyas actividades y
adicionales están todos activos.
**`bookings.actions.ts`**
- `createBooking(input, force)`: misma firma. Con `promoId` usa `insertPromoBooking`; sin él, lo de hoy.
  `promo_inactive` y `promo_mismatch` → bajo `promoId`; `promo_passengers_exceeded` → bajo `passengers`
  con el tope del `detail` ("Esta promo es para hasta 4 personas. Cargá menos o elegí sin promo.");
  `capacity_exceeded` sigue volviendo con `code` y `detail` (ahora con `activityId` y `startTime`).
- `setBookingStatus`: al cancelar con `wholePack` usa `cancelPack`; si no, lo de hoy.
- `failure` con ids solamente (promoId, fecha), como hoy.

**`errors.ts`**
- `promo_inactive`: "Esa promo está desactivada. Activala en Ajustes, Promos, o elegí otra."
- `promo_mismatch`: "La promo cambió mientras cargabas la reserva. Recargá la página y volvé a elegirla."
- `promo_passengers_exceeded`: "Son más personas que las que admite la promo."
- `invalid_promo`: "Revisá la promo: necesita al menos una actividad y un precio válido."
- `in_use` entra en `DomainErrorCode` solo como código para la pantalla (el texto lo pone la action).

#### Parte B

**`types.ts`** — `PromoPerformance` (plan 6.1.17).
**`finance.model.ts`** — `promoPerformance(period): Promise<PromoPerformance[]>` por la RPC.
**`finance.controller.ts`** — `getPromoPerformance(query)`: `requireRole("admin")`, período con
`resolvePeriod` como las otras pestañas; devuelve `{ period, promos }`.

### Aceptación

| Caso | Resultado |
|---|---|
| Quien llama no es admin, en cada action y lectura nueva | `requireRole` corta antes de validar |
| Guardar promo sin actividades, sin precio, o `group` sin cantidad de personas | Error bajo su campo; no llega a la base |
| Borrar una promo o actividad sin uso | Se borra; `ok: true` |
| Borrar una promo con reservas | `ok: false`, `code: "in_use"`, el mensaje de la tabla; nada borrado |
| Borrar una actividad con salidas, bajadas, egresos o en una promo | `code: "in_use"` con el mensaje de **esa** causa |
| Borrar con un id que ya no existe | `notFound` |
| Promo `person` con basura en `maxPassengers` | Se guarda con null |
| Nombre repetido | "Ya hay una promo con ese nombre." bajo `name` |
| `createBooking` sin `promoId` | Exactamente como hoy (mismos errores, mismas rutas de campo) |
| `createBooking` con promo y un horario vacío | Error bajo `times.<i>.startTime` |
| Promo desactivada con el formulario abierto | Mensaje bajo `promoId`; nada creado |
| Más personas que el tope | Mensaje con el tope bajo `passengers` |
| Sin cupo en una actividad del pack | `code: "capacity_exceeded"` con `detail.activityId`; con `force`, se crea |
| `getBooking` de una reserva común | `pack: null`; pagos solo de ella |
| `getBooking` de una reserva de un pack de dos | `pack` con las dos y sus sumas; `payments` con los de las dos |
| Cancelar con `wholePack` | Una sola llamada a `cancel_pack` |
| Promo con una actividad desactivada | No aparece en `getBookingFormData` |
| Logs | Ningún nombre, teléfono ni mail |

No hacer: calcular precios, repartos (ni el del precio de la promo ni el del cobro), comisiones o sumas
del pack en TypeScript; consultar "¿está usada?" antes de borrar; un segundo esquema para el alta con promo; tocar el cobro; exponer titulares en el desempeño; CSV de promos.

---

## T3 · Frontend (carril `frontend`, `frontend-react-craftsman`)

Skills: `impeccable` (seguir `DESIGN.md` y `PRODUCT.md`; la dirección visual no se abre; `shape` para el
brief de `/balance/promos`), `ponytail:ponytail`. Depende de: T1. Trabaja contra los contratos de T2.

**Archivos propios**: `src/views/settings/promos-view.tsx` y `promo-dialog.tsx` (nuevos);
`src/views/settings/delete-season-button.tsx` (pasa a ser el botón de borrar de Ajustes),
`seasons-view.tsx` y `activities-view.tsx` (solo para usarlo);
`src/views/panel/settings-nav.tsx`; `src/views/bookings/new-booking-form.tsx`, `new-booking-view.tsx`,
`new-booking-drawer.tsx`, `booking-detail-view.tsx`, `booking-actions.tsx` y un archivo nuevo en
`src/views/bookings/` para el bloque del pack; `src/views/payments/payment-list.tsx`;
`src/views/day/departure-card.tsx` y `departure-panel.tsx` (solo la etiqueta "Promo");
`src/views/finance/promos-view.tsx` (nuevo), `balance-chrome.tsx` (la pestaña);
`src/app/(panel)/ajustes/promos/page.tsx` y `src/app/(panel)/balance/promos/page.tsx` (nuevos),
`src/app/(panel)/reservas/nueva/new-booking-props.ts` y quien lo consuma;
`.impeccable/surfaces/src-app-panel-reservas-id-page-tsx.md` (sumar el pack) y un brief nuevo para
`/balance/promos`.
**No tocar**: `src/models/**`, `src/controllers/**`, `src/lib/**`, `src/components/ui/**`, `supabase/**`,
`src/views/shared/**` (si hace falta una primitiva, avisar en el log), `src/views/payments/payment-form.tsx`
y `collect-payment.tsx` (ya reciben el saldo por prop).

### Qué hace

#### Parte A

**Ajustes → Promos** (`/ajustes/promos`, pestaña nueva después de Adicionales)
- Lista con las primitivas de Adicionales (`SettingsList`, `SettingsRow`, `RowAmount`, `ActiveSwitch`,
  `FormDialog`, `DialogForm`, `TextField`, `MoneyField`, `EmptyState`). La fila muestra el nombre, qué
  incluye ("Cabalgata + Asado") y el precio: "$ 50.000 · hasta 3 personas" o "$ 40.000 por persona". Si
  una actividad o adicional de la promo está desactivado: `Badge` "No se puede usar: <nombre> está
  desactivado".
- Texto de desactivar: "Deja de ofrecerse en las reservas nuevas. No se borra nada: las reservas que ya la
  usaron quedan igual y la podés reactivar cuando quieras."
- Diálogo: nombre; "¿Cómo se cobra?" con dos radios ("Precio fijo para un grupo", "Precio por persona");
  con grupo, "¿Para hasta cuántas personas?" (`QuantityStepper`); **un solo `MoneyField`** cuyo rótulo
  cambia ("Precio de la promo, para todo el grupo" / "Precio de la promo, por persona"). "Actividades" y
  "Adicionales": casillas con las activas, **sin precio por renglón**. Hint fijo: "Al reservar, el sistema
  reparte este precio entre las actividades y los adicionales según sus precios de lista." Sin vista
  previa del reparto ni de la comisión.
- Al editar: aviso "Los cambios valen para las reservas nuevas. Las ya cargadas conservan su precio."

**Borrar en Ajustes** (promos y actividades)
- `DeleteSeasonButton` se generaliza en un botón de borrar de Ajustes (acción, nombre, título, descripción
  y texto de éxito por prop) y lo usan temporadas, actividades y promos. **No se copia.**
- Promo: "Eliminar la promo <nombre>" · "Se elimina la promo. Solo se puede si nunca se usó en una reserva."
- Actividad: "Eliminar la actividad <nombre>" · "Se eliminan también sus horarios en las temporadas. Solo
  se puede si nunca tuvo reservas, bajadas de guías ni egresos, y no está en ninguna promo."
- Si la action vuelve con `code: "in_use"`: el diálogo no se cierra con un toast suelto; muestra el
  mensaje y, si está activa, el botón "Desactivar" (la misma action de `ActiveSwitch`). Si ya está
  inactiva, solo el mensaje y "Entendido".
- El botón de borrar es secundario (`ghost`, tono de peligro), después de "Editar".

**Nueva reserva** (página y panel lateral)
- Arriba de "Actividad", si hay promos disponibles: un grupo "¿Es una promo?" con chips (`aria-pressed`):
  "Sin promo" (por defecto) y una por promo, con su precio corto. Sin promos cargadas, el formulario se ve
  exactamente como hoy.
- Con promo elegida:
  - los chips de actividad se reemplazan por la composición en solo lectura;
  - "Horario": **un bloque por actividad de la promo**, cada uno con el nombre de la actividad y los
    mismos chips de horario ("quedan N" / "completo" / "Otro horario") que ya existen, sin copiar el
    bloque: se extrae a un componente y se usa en los dos casos;
  - un solo "Día" para todo el pack;
  - "Cantidad de personas": con promo de grupo, `max` = tope y hint "Esta promo es para hasta N personas.";
    el aviso de cupo se calcula por actividad y nombra la que se pasa;
  - "Adicionales": los de la promo en solo lectura ("Incluido en la promo"); los demás, como hoy;
  - pie: "Promo <nombre> · N personas", total (grupo: el precio de la promo; por persona: × personas; más
    los adicionales sueltos), seña (`depositCents()` del total), y debajo, chico: "Sin promo saldría $ X"
    con los precios de lista (si sale más caro que la lista, lo dice igual, en tono de aviso). **No se
    muestra cuánto va a cada actividad**: eso lo decide la base al guardar y se ve en el detalle.
- Diálogo de cupo: "La salida de <actividad> de las <hora> no tiene lugar… ¿Cargar igual?".
- Cambiar de promo o volver a "Sin promo" limpia horarios y errores viejos.

**Detalle de la reserva**
- Reserva con promo (`promoName` no null): debajo del título, "Promo <nombre>". Las personas y el precio:
  "<N> personas · <Money cents={activityCents}> por la promo" (nunca "N × precio": con promo el precio es
  del grupo); sin promo, como hoy. Adicionales `fromPromo`: "<nombre>: incluido en la promo" con su monto,
  sin "1 ×".
- Pack de más de una reserva (`pack.bookings.length > 1`): bloque nuevo con cada reserva (`ActivityPill`,
  día y hora, `StatusBadge`, su saldo, link; "esta" marcada). Total, "falta cobrar" y seña pasan a ser los
  de `pack`, rotulados "de la promo"; `CollectPayment` recibe `pack.balanceCents`.
- `PaymentList`: recibe opcionalmente el nombre de la actividad por reserva y lo muestra en cada pago
  cuando el pack tiene más de una.
- Cancelar (`booking-actions.tsx`): en un pack con otras reservas por verificar o confirmadas, casilla
  "Cancelar también las otras actividades de la promo", tildada por defecto, con la lista de cuáles.
- Comisión: sin cambios de componente (llega la del pack en cualquiera de sus reservas).

**Vista del día** — en la tarjeta y el panel de la salida, `Badge` "Promo" junto al titular cuando
`promoName` no es null (con el nombre como texto accesible).

#### Parte B

**Balance → Promos** (`/balance/promos`, cuarta pestaña en `BalanceChrome`, mismo período)
- Una tarjeta por promo (`Card`, `CardHead`), las que tienen ventas primero. Arriba, grande: packs y
  personas. Después: "Vendido", "A precio de lista", "Diferencia con la lista" (con `percentText`; si es
  negativa: "Se cobró $ X más que la lista"), "Cobrado", "Comisiones", "Quedó (cobrado menos comisiones)".
- Un gráfico de barras con `src/components/ui/chart.tsx`, como los de Resultados: "Período anterior" y
  "Este período", esta última apilada en "sin promo" y "con promo". Con tabla accesible equivalente o
  `aria-label` que diga los tres números.
- Una frase armada con los números, sin interpretar: "En <actividades> hubo N personas; el período
  anterior, M. De las N, K vinieron con esta promo."
- Al pie de la pantalla, fijo: "Esto compara, no prueba que la promo haya traído más gente: cambian
  también la temporada, los feriados y el clima. Los egresos no se reparten por promo, así que 'Quedó' no
  es la ganancia final."
- Sin promos: `EmptyState` con link a Ajustes → Promos. Promo sin ventas en el período: tarjeta corta
  "Sin ventas en este período."

### Aceptación

| Caso | Resultado |
|---|---|
| Cada input nuevo | Error debajo, con `aria-describedby` y `aria-invalid` |
| Sin promos cargadas | Nueva reserva y detalle se ven exactamente como hoy |
| Promo de grupo para 3 | El contador no pasa de 3; el error del servidor cae bajo el contador |
| Diálogo de promo | Un solo campo de precio; ninguna casilla abre un precio |
| Borrar una promo o actividad sin uso | Confirmación, se va de la lista, toast |
| Borrar una usada y activa | El diálogo muestra el motivo y "Desactivar"; al tocarlo queda inactiva |
| Borrar una temporada | Igual que antes, con el botón generalizado |
| Promo de dos actividades | Dos bloques de horario; no se puede guardar sin elegir los dos; cada error bajo su bloque |
| Una actividad del pack completa | Aviso que nombra esa actividad; "Cargar igual" guarda todo el pack |
| Promo más cara que la lista para esas personas | El pie lo avisa antes de guardar |
| Cambiar de promo con horarios elegidos | Quedan vacíos, sin errores viejos |
| Detalle de un pack de dos | Bloque del pack, números del pack, pagos de las dos con su actividad |
| Cobrar desde cualquiera de las dos | El botón dice el saldo del pack; después se ven las partes |
| Cancelar con la casilla tildada | Las dos quedan canceladas |
| Detalle de una promo de una sola actividad | Sin bloque de pack; solo "Promo <nombre>" |
| Balance → Promos al cambiar el período | Cambian las tarjetas; la pestaña conserva el período |
| Celular de 360 px | Chips de promo, bloques de horario y tarjetas sin cortes |
| Teclado | Se llega a cada chip y casilla; foco visible |
| Ninguna vista | Importa modelos, suma saldos del pack ni calcula el reparto o la comisión |

No hacer: un segundo formulario de reserva para promos; copiar el bloque de horarios; un segundo botón de
borrar; ocultar "Eliminar" adivinando si está usada (lo dice el servidor); repartir el precio de la promo
en la vista; sumar en la vista
los saldos de las reservas del pack (vienen en `pack`); semáforos o veredictos ("rentable" / "no
rentable") en el desempeño; más gráficos que el pedido; un componente nuevo de pestañas.
