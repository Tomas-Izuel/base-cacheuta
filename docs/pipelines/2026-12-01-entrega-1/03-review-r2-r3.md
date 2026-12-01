# Revisión R2 (Día y reservas) y R3 (Pagos)

**Veredicto: CHANGES REQUESTED** en las dos rebanadas. R3 tiene un bloqueante y dos mayores; R2 tiene un mayor. Son arreglos chicos (un puñado de líneas cada uno). La base (SQL, RLS, candados, plata) está bien y no hay que tocarla para destrabar el commit.

## Alcance revisado

Sin commit todavía: se revisó el árbol de trabajo contra `HEAD` (b79c81f).

- `supabase/migrations/20261201211348_bookings.sql` (364), `20261201212643_payments.sql` (236), bucket `receipts` en `supabase/config.jsonc`.
- `src/models/{bookings,schedule,payments}.model.ts`, `{bookings,payments}.schema.ts`, `fields.schema.ts`, `types.ts`, `src/lib/{errors,dates,money}.ts`.
- `src/controllers/{bookings.controller,bookings.actions,schedule.controller,payments.actions}.ts`, `src/services/storage/receipts.ts`.
- `src/views/{day,bookings,payments}/**`, `src/views/shared/{activity-pill,confirm-dialog}.tsx`, `src/app/(panel)/{dia,reservas}/**`, `src/app/page.tsx`.

No se revisó el diseño visual (lo rehace otro agente) ni R4.

## Qué se verificó de verdad

- `npm run typecheck` y `npm run lint`: limpios.
- Contra la base local, como admin, dentro de transacciones revertidas: cupo (`capacity_exceeded`, `force`), adicionales inválidos, actividad inactiva, total/seña/saldo/estado de pago, 100.000 con 10% cobra 90.000, redondeo (5 centavos al 10% cobra 4), `exceeds_balance`, `account_required`, fecha futura, descuento 101, ruta de comprobante inválida, anular dos veces, motivo en blanco, todas las transiciones de 7.5, escritura directa denegada (`update`/`delete` sobre `payments` y `bookings`).
- Retención de 48 h: una pendiente vigente ocupa, una vencida no; confirmar la vencida sin lugar da `capacity_exceeded`; a la vencida se le puede cargar un pago y cancelarla.
- Concurrencia con dos sesiones reales: dos `create_booking` sobre el último lugar, entra uno y el otro recibe `capacity_exceeded`; dos `register_payment` por el saldo completo, entra uno y el otro recibe `exceeds_balance`. Filas de prueba borradas (la base quedó con las mismas 2 reservas, 4 pagos y 2 salidas).
- Sesión no admin (`guide_lead`): 0 filas en `bookings`, `payments`, `booking_summaries`, `departures` y `storage.objects`; las RPC devuelven `not_authorized`; no puede insertar en el bucket. `anon`: permiso denegado en tablas, vista y funciones.
- Higiene de funciones: todas las RPC son `SECURITY DEFINER`, `search_path = ''`, `is_admin()` en la primera línea, `execute` revocado a `public` y `anon`.
- Bucket `receipts`: privado, 3 MiB, cuatro tipos. URL firmada de 60 s.
- Esquemas Zod evaluados con entradas borde (script descartable, fuera del repo).

No se ejercitó el flujo en navegador ni la subida real de un archivo (se leyó el código y se confió en la verificación de los logs de desarrollo para eso).

---

## R3 · Pagos

### Bloqueante

**B1 · La cuenta de un pago con tarjeta se descarta en silencio** — `src/models/payments.schema.ts:38`

El `transform` hace `accountId: v.method === "transfer" ? v.accountId : null`. El formulario ofrece para tarjeta "Cuenta de destino (opcional)" (`src/views/payments/payment-form.tsx:120-151`) y manda el id (`payment-form.tsx:47`), pero el servidor vuelve a pasar por el mismo esquema y lo convierte en `null`.

- Escenario: pago con tarjeta de $ 100.000, se elige "Banco de ejemplo", Guardar. Sale "El pago quedó cargado", y en la lista el pago aparece sin cuenta. Verificado: `paymentSchema.safeParse({ method: "card", accountId: "1", ... })` devuelve `accountId: null`. La base sí lo acepta (probado con la RPC directa: tarjeta con cuenta 1 se guarda).
- Por qué bloquea: un pago no se edita; la única corrección es anular y recargar, y la recarga pierde la cuenta otra vez. El contrato dice "cada pago guarda la cuenta destino".
- Arreglo: que el transform solo anule la cuenta en efectivo (`method === "cash" ? null : v.accountId || null`). Lane `shared` (hilo principal).

### Mayores

**M1 · El monto sobre el saldo deja un comprobante huérfano en cada intento** — `src/controllers/payments.actions.ts:59-63`, `src/views/payments/payment-form.tsx:43-54`

7.8 acepta el huérfano con una condición: "las fallas previsibles se validan antes de subir". `exceeds_balance` es la falla más previsible y nadie la valida antes: Zod no conoce el saldo, el formulario lo muestra como ayuda pero no lo compara, y la action sube primero.

- Escenario: saldo $ 46.000, se escribe 460.000 con la foto del comprobante adjunta. Se sube `payments/<uuid>.jpg`, la RPC rechaza, se corrige el monto y se reenvía: segundo archivo. El primero queda para siempre: no hay política de `delete`, ninguna pantalla lo lista, y es un dato personal (nombre y CBU de quien pagó).
- Arreglo más chico: el formulario ya recibe `balanceCents`; antes de llamar a la action, si lo cubierto supera el saldo, devolver el mismo error de campo en `covered` sin ir al servidor. La carrera de saldo desactualizado queda como el `shortcut` ya documentado.

**M2 · El pago anulado no muestra quién lo anuló** — `src/views/payments/payment-list.tsx:91-96`, `src/models/types.ts:75-91`, `src/models/bookings.model.ts:31`

T15 pide "el pago anulado sigue visible, tachado, con motivo **y autor**". `voided_by` se guarda pero `Payment` no trae `voidedByName` y la lista no lo muestra. El log del frontend lo dejó anotado como pendiente entre lanes. En R4 el equivalente (`GuidePaymentRow.voidedByName`) sí existe.

- Escenario: aparece un pago de $ 200.000 anulado con motivo "error"; la oficina no puede saber quién lo anuló sin abrir la base.
- Arreglo: sumar `voidedByName` a `Payment`, el join `app_users!payments_voided_by_fkey(full_name)` en `fetchBooking`, y una línea "Lo anuló X" junto al motivo.

### Menores

- **Descuento oculto que traba el guardado** — `payments.schema.ts:17`, `payment-form.tsx:164-177`. `discountPercent` se valida como entero aunque `hasDiscount` sea falso. Escenario: se tilda descuento, se escribe 1,5, se destilda; el campo desaparece, Guardar no hace nada y no hay ningún mensaje visible (verificado: el esquema devuelve error en `discountPercent`). Arreglo: vaciar el campo al destildar, o validar el porcentaje solo cuando hay descuento.
- **El tipo del comprobante es el que declara el cliente** — `payments.schema.ts:21-24`, `src/services/storage/receipts.ts:26-28`. Un archivo cualquiera declarado como `image/png` pasa Zod y el bucket (verificado con un `File` de HTML con tipo `image/png`). Con solo administradores subiendo es aceptable; **antes de la entrega 4** (formulario público) hay que mirar los primeros bytes del archivo.
- **El bucket solo existe en `supabase/config.jsonc`** — vale para la base local. Para la demo en la nube (T20) hay que crearlo con `supabase seed buckets` o con un `insert into storage.buckets` en una migración; si alguien lo crea a mano desde el panel y lo deja público, los comprobantes quedan públicos. Anotarlo en T20/T24.
- **`service_role` conserva todos los privilegios sobre `payments` y `bookings`** (incluido `delete`) y `execute` sobre las RPC. Viene del nit 9 de la revisión de R0; 7.7 dice "nada más". Ningún código lo usa, pero en las tablas de plata conviene revocarlo cuando se toque el esquema.

### Nits

- `supabase/migrations/20261201212643_payments.sql:120`: `register_payment` toma el candado de la salida además del de la reserva; 7.6 pide solo el de la reserva y alcanza (bloquea reservas nuevas de esa salida mientras se carga un pago).
- `src/lib/errors.ts:13`: `account_required` también sale cuando la cuenta elegida se desactivó; el texto habla solo de transferencia y efectivo.
- `src/views/bookings/booking-detail-view.tsx:113-124`: repite la regla "seña cubierta" (`coveredCents >= depositCents`) que ya viene en `paymentStatus`.

---

## R2 · Día y reservas

### Mayor

**M3 · Una fecha con el año mal tipeado crea una reserva que nadie va a ver** — `src/models/fields.schema.ts:68-75` (`calendarDate`, `pastOrTodayDate`), `src/models/bookings.schema.ts:16`, `src/lib/dates.ts:29-36`

`calendarDate` acepta cualquier fecha ISO válida, sin rango (verificado: `0001-01-01` pasa). El campo nativo de fecha deja el año en `0026` si se escribe "26" y se sale con Tab. Y `formatDayLong` no muestra el año en ningún lado (encabezado del día, detalle de la reserva, lista de pagos).

- Escenario: se carga una reserva de rafting para 6 personas escribiendo `05/12/26`. Se guarda en `0026-12-05`, redirige al detalle, que dice "5 de diciembre" y parece correcto. El 5 de diciembre de 2026 la vista del día no la muestra y el cupo no la cuenta: llegan seis personas sin lugar.
- Lo mismo pasa con `paidOn` en R3: `0026-12-01` es anterior a hoy, se acepta, y el pago desaparece de cualquier planilla por fecha en la entrega 2.
- Arreglo: un rango razonable con su mensaje en `calendarDate` (por ejemplo, desde 2020 hasta dos años adelante: "Revisá el año de la fecha") y que `formatDayLong` muestre el año cuando no es el actual. Lane `shared`.

### Menores

- **Pasajeros sin tope** — `fields.schema.ts:62-63`, `bookings.schema.ts:21`. `3000000000` pasa Zod y la base responde `integer out of range`, que llega como el error genérico "No se pudo guardar" sin campo marcado (verificado en la RPC). Arreglo: un máximo con mensaje en `passengers`.
- **Reactivar borra el rastro de la cancelación** — `supabase/migrations/20261201211348_bookings.sql:257-262`. Al pasar de `cancelled` a `confirmed` se ponen en `null` `cancelled_at`, `cancelled_by` y `cancel_reason` (verificado). Una reserva cancelada con motivo y reactivada no deja constancia de quién la canceló ni por qué. No es plata, pero va contra "cada registro guarda quién y cuándo"; conviene conservar esos campos cuando el estado no es `cancelled`, o aceptarlo por escrito.
- **"Cargar igual" pierde los errores por campo** — `src/views/bookings/new-booking-form.tsx:111-119`. `forceCreate` solo muestra `result.message`; si el reenvío vuelve con `fieldErrors` queda "Revisá los campos marcados" sin ningún campo marcado. Poco probable (ya pasó la validación un momento antes).

### Nits

- La confirmación de cupo (tipo `Exceeded`, título y texto) está escrita dos veces: `new-booking-form.tsx:24,323-335` y `booking-actions.tsx:15,119-131`.
- `src/app/(panel)/dia/[fecha]/page.tsx:12` repite el `isCalendarDate` + `notFound()` que ya hace `getDay`.
- `src/controllers/bookings.controller.ts:19`: para armar los horarios libres trae el día completo con nombres y teléfonos y descarta casi todo. No sale del servidor; sirve mientras el día sea chico.
- `src/models/bookings.model.ts:11`: el comentario dice que el tope evita el truncado silencioso, pero un `limit` también trunca en silencio; lo que hace es acotar.

---

## Bloqueantes (antes del commit)

**R3**
1. B1 — `src/models/payments.schema.ts:38`: la cuenta de un pago con tarjeta se descarta.
2. M1 — `src/views/payments/payment-form.tsx:43-54` (y `src/controllers/payments.actions.ts:59-63`): comparar con el saldo antes de subir el comprobante.
3. M2 — `src/models/types.ts:75-91`, `src/models/bookings.model.ts:31`, `src/views/payments/payment-list.tsx:91-96`: mostrar quién anuló.

**R2**
4. M3 — `src/models/fields.schema.ts:68-75` y `src/lib/dates.ts:29-36`: rango de fechas con mensaje y año visible cuando no es el actual. El mismo arreglo cubre `paidOn` de R3.

## Lo que está bien

- Toda la escritura pasa por RPC con candado y orden fijo; las dos carreras pedidas (último lugar, dos pagos sobre el mismo saldo) se probaron con sesiones reales y cierran.
- La plata vive en SQL: `collected_cents` generada, saldo y estado de pago derivados en la vista, nada guardado ni sumado en TypeScript más allá de las vistas previas de `money.ts` y el total en vivo que pide T12.
- Ningún camino borra ni edita un pago; `authenticated` solo tiene `select`, y la base lo hace cumplir.
- "Vencida" se calcula al consultar con una sola definición (`booking_occupies`), y la usan reserva, confirmación, día y calendario.
- Comprobantes: ruta `payments/<uuid>.<ext>` generada en el servidor, extensión derivada del tipo validado, `CHECK` de la ruta en la base, URL firmada de 60 s que no se guarda ni se loguea.
- Sin datos personales en logs (solo ids), URLs ni títulos; `logging.serverFunctions: false`.
- Fechas en hora argentina en el cliente, en el servidor y en la RPC.
- Capas respetadas: páginas sin `@supabase/*`, vistas sin modelos ni fetch, actions solo con funciones async y `'use server'` en la primera línea.
- Sin archivos de test.
