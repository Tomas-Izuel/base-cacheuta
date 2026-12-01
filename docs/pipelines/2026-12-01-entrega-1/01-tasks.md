# Entrega 1 — Tareas

Corrida: `docs/pipelines/2026-12-01-entrega-1/` · Lee primero `00-architecture.md`.

**Revisión 2 (1/12)**: se agrega la rebanada R4 de guías (T16 a T18), el calendario pasa a R5
y es compromiso del 10/12, y lo de después de la demo pasa a R6. Las tareas T16 en adelante
cambiaron de número respecto de la primera versión.

## Reglas para todas las tareas

- **Ningún test**: ni archivos de test, ni specs, ni fixtures, ni scripts de validación. La
  verificación es `npm run typecheck` y `npm run lint`.
- **Lanes y dueños de archivos** (disjuntos por directorio):

| Lane | Quién | Directorios propios |
|---|---|---|
| `schema` | Hilo principal | `supabase/**`, `src/lib/database.types.ts` |
| `shared` | Hilo principal (T1 con Tomás) | `PRODUCT.md`, `DESIGN.md`, `.impeccable/**`, `next.config.ts`, `.env*`, `package.json`, `src/components/ui/**`, `src/models/types.ts`, `src/models/*.schema.ts`, `src/lib/money.ts`, `src/lib/dates.ts`, `src/lib/errors.ts` |
| `backend` | `senior-backend-engineer` | `src/models/*.model.ts`, `src/controllers/**`, `src/services/**`, `src/lib/supabase/**`, `src/proxy.ts` |
| `frontend` | `frontend-react-craftsman` | `src/views/**`, `src/app/**` |

- Los agentes de desarrollo **no** escriben migraciones, no levantan ni resetean la base, no
  corren `npm install` ni `npx shadcn add`. Si falta un grant, un índice, un componente o un
  tipo, lo reportan y lo resuelve el hilo principal.
- Si una tarea necesita tocar un archivo de otra lane, se frena y se reporta.
- En cada rebanada el orden es: `schema` → `backend` y `frontend` en paralelo → `typecheck` y
  `lint` del conjunto por el hilo principal → `code-reviewer` → commit. El frontend programa
  contra las firmas de controllers y actions de este documento; el typecheck conjunto pasa
  recién cuando terminan las dos lanes.
- UI y comentarios en español rioplatense; identificadores en inglés.
- Antes de usar una API de Next: `node_modules/next/dist/docs/`. `middleware` se llama `proxy`.

## Orden y dependencias

```
T1 (dirección visual) ─────────────────────────────┐
T2 (puesta a punto) → T3 (M1) → T4 (contratos) ─┬─ T5 backend R0 ─┐
                                                └─ T6 frontend R0 ┴─ R0
T7 (M2)  → T8  ∥ T9   → R1
T10 (M3) → T11 ∥ T12  → R2
T13 (M4) → T14 ∥ T15  → R3
T16 (M5) → T17 ∥ T18  → R4 guías     (depende solo de T7: puede correr junto con R3)
T19 (calendario) → R5                T20 (demo)
─────────────── 10/12 ───────────────
T21 (M6) → T22 ∥ T23 → R6            T24 (producción)
```

**Compromiso del 10/12**: T1 a T20, completo. **Después de la demo**: T21 a T24.

---

## R0 — Acceso

### T1 · Dirección visual y briefs de superficie
- **Lane**: `shared` (hilo principal con Tomás; no se delega: `impeccable` hace preguntas).
- **Archivos propios**: `PRODUCT.md`, `DESIGN.md`, `.impeccable/**`, tokens en `src/app/globals.css` (único archivo de `src/app` que toca; después pasa a `frontend`).
- **Objetivo**: decidir una sola vez la dirección visual y dejarla escrita.
- **Aceptación**:
  - `PRODUCT.md` describe a quién sirve: administración no técnica de más de 50 años, PC de oficina e iPad, también celular; la vara es "que nadie tenga que llamar para entender una pantalla".
  - `DESIGN.md` fija tipografía (cuerpo de al menos 16 px, sin texto gris claro sobre blanco), color con contraste AA, tamaño mínimo de toque de 44 px, un solo botón primario por pantalla, estados de carga y vacío, y cómo se ve la plata (`$ 12.500`, alineada a la derecha).
  - Un brief por superficie en `.impeccable/surfaces/`: uno por ruta, con el nombre que les da impeccable (`src-app-panel-dia-fecha-page-tsx.md`, etc.): acceso, marco del panel, ajustes, vista del día, reserva, calendario y guías.
  - `guias.md` parte del cuaderno de hoy: "tal guía hizo tantas bajadas", cargado al cierre del día, y un día de pago por semana donde se ve cuánto le toca a cada uno.
  - `vista-del-dia.md` resuelve lo que pidió la clienta: todas las reservas del día, separadas por horario, distinguidas por actividad, con nombre, contacto, pasajeros, medio de pago y si está pago el total.
- **Dependencias**: ninguna. **Bloquea** a T6, T9, T12, T15, T18, T19.
- **No hacer**: modo oscuro, ilustraciones, landing, nada del formulario público.
- **Skills**: `impeccable` (`teach` y `shape`).

### T2 · Puesta a punto del proyecto
- **Lane**: `shared` (hilo principal).
- **Archivos propios**: `supabase/config.jsonc`, `.env.local`, `.env.example`, `next.config.ts`, `src/components/ui/**`, `package.json`.
- **Objetivo**: que las dos lanes arranquen sin pedir nada.
- **Aceptación**:
  - `config.jsonc`: `enable_signup: false`, `minimum_password_length: 8`; bucket `receipts` privado, 3 MB, tipos `image/jpeg`, `image/png`, `image/webp`, `application/pdf`.
  - `next.config.ts`: `experimental.serverActions.bodySizeLimit: '4mb'`. `cacheComponents` queda como está salvo que Tomás decida otra cosa.
  - `.env.example` con `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`. Confirmar con `npx supabase status` qué nombres de clave entrega la CLI 3.5.
  - Componentes de shadcn agregados de una vez: `input`, `label`, `field`, `select`, `textarea`, `checkbox`, `dialog`, `alert-dialog`, `table`, `badge`, `card`, `tabs`, `skeleton`, `separator`, `dropdown-menu`, `sheet`, `sonner`. Verificar los nombres en el registro `base-nova` antes de correr el comando.
  - Script `db:types` que genera `src/lib/database.types.ts`.
- **Dependencias**: ninguna.
- **No hacer**: agregar librería de fechas, de calendario ni de tablas.
- **Skills**: `supabase:supabase`.

### T3 · Migración M1: usuarios y roles
- **Lane**: `schema` (**hilo principal**).
- **Archivos propios**: `supabase/migrations/*_users_and_roles.sql`, `supabase/seed.sql`, `src/lib/database.types.ts`.
- **Debe contener** (detalle en `00-architecture.md` 7.3, 7.6 y 7.7):
  - Esquema `private`, con `usage` para `authenticated`.
  - Tabla `app_users` con sus `CHECK`, RLS habilitado, política de lectura (fila propia o `is_admin()`), `grant select` a `authenticated`, y `select, insert, update` a `service_role`.
  - `private.is_admin()`: `SECURITY DEFINER`, `stable`, `search_path` vacío; verdadero solo si el rol es `admin`, está activo y no tiene contraseña temporal. `execute` revocado a `public` y `anon`, otorgado a `authenticated`.
  - `public.revoke_user_sessions(uuid)`: borra las sesiones del usuario; `execute` solo para `service_role`.
  - `seed.sql`: un administrador local con datos ficticios y `must_change_password = false`.
- **Verificar a mano**: como `authenticated` con contraseña temporal no se lee ninguna otra fila; como `anon`, nada; un token de una sesión borrada deja de servir contra Auth.
- **Dependencias**: T2.
- **Skills**: `supabase:supabase-postgres-best-practices`, `supabase:supabase`.

### T4 · Contratos compartidos de toda la entrega
- **Lane**: `shared` (hilo principal, antes de lanzar los agentes).
- **Archivos propios**: `src/models/types.ts`, `src/models/{auth,users,settings,bookings,payments,guides}.schema.ts`, `src/lib/money.ts`, `src/lib/dates.ts`, `src/lib/errors.ts`.
- **Objetivo**: fijar una vez el vocabulario para que backend y frontend no se esperen.
- **Aceptación**:
  - `types.ts` (solo tipos): `Role`, `AppUser`, `Activity`, `Extra`, `Season`, `ScheduleSlot`, `Account`, `BookingStatus`, `EffectiveBookingStatus` (suma `expired`), `PaymentStatus`, `PaymentMethod`, `BookingSummary`, `BookingDetail` (resumen, adicionales y pagos), `Payment`, `DaySchedule` y `DaySlot` (actividad, hora, id de salida o nulo, cupo, ocupados, reservas), `CalendarDay`, `Guide`, `GuideCount`, `GuidePayment`, `GuideSettlement` (por guía: pendiente, bajadas por actividad, renglones, último pago), y `ActionResult<T>`.
  - Esquemas Zod 4, **un mensaje por regla, en español, que dice cómo arreglarlo**: `signInSchema`, `changePasswordSchema` (mínimo 8, confirmación igual), `createUserSchema`, `activitySchema`, `extraSchema`, `seasonSchema` (fin no anterior al inicio), `scheduleSlotSchema`, `accountSchema` (alias o CBU; CBU de 22 dígitos), `bookingSchema` (nombre, teléfono "Ingresá un teléfono con código de área, solo números", mail opcional, pasajeros de 1 en adelante, adicionales con cantidad entre 1 y pasajeros), `cancelBookingSchema`, `paymentSchema` (monto mayor a cero, descuento de 1 a 100 si se activa, cuenta obligatoria con transferencia, archivo de hasta 3 MB y tipo admitido), `voidPaymentSchema` (motivo obligatorio), `guideSchema` (nombre y teléfono obligatorios, teléfono con el mismo formato y mensaje que el del titular), `guideCountSchema` (guía, día no futuro, actividad, bajadas de 1 en adelante: "Ingresá cuántas bajadas hizo, de 1 en adelante"), `payGuideSchema` (fecha de pago no futura, medio efectivo o transferencia), `voidGuidePaymentSchema` (motivo obligatorio). `activitySchema` incluye la tarifa de guía por bajada.
  - `money.ts`: texto a centavos y centavos a texto `es-AR`, `discountCents(covered, percent)` y `depositCents(total)` con **exactamente** las fórmulas de `00-architecture.md` 7.4. Solo enteros.
  - `dates.ts`: hoy en `America/Argentina/Buenos_Aires` como `YYYY-MM-DD`, sumar días y meses a una fecha de calendario, formatear día y hora para mostrar. Con `Intl`, sin dependencias.
  - `errors.ts`: `DomainError` y la tabla de códigos de RPC a mensaje en español.
- **Dependencias**: T3.
- **No hacer**: importar clientes de Supabase ni `server-only` en estos archivos.

### T5 · Backend de acceso y usuarios
- **Lane**: `backend`.
- **Archivos propios**: `src/lib/supabase/{server,admin,proxy}.ts`, `src/proxy.ts`, `src/models/users.model.ts`, `src/controllers/session.controller.ts`, `src/controllers/auth.actions.ts`, `src/controllers/users.controller.ts`, `src/controllers/users.actions.ts`.
- **No tocar**: `src/views/**`, `src/app/**`, `supabase/**`, archivos de T4.
- **Contratos**:
  - `requireSession()` y `requireRole(role)` según `00-architecture.md` 7.2, con `cache()` de React.
  - `signIn(input)`, `signOut()`, `changePassword(input)`.
  - `listUsers()`; `createUser(input)` y `resetPassword(userId)` devuelven la contraseña temporal una sola vez; `setUserActive(userId, active)`.
- **Aceptación**:
  - `proxy.ts` refresca la sesión con `getClaims()`, redirige a `/ingresar` sin sesión y **no consulta la base**.
  - Login con error único "El mail o la contraseña no coinciden", sin revelar cuál falla.
  - Con contraseña temporal, **toda** action que no sea `changePassword` o `signOut` redirige a `/cambiar-contrasena`.
  - Alta, restablecimiento, primer ingreso y desactivación siguen el orden de pasos de 7.3, incluida la compensación si falla el insert y el cierre de sesiones.
  - Un usuario no puede desactivarse a sí mismo.
  - El cliente admin se importa **solo** en `users.model.ts`.
  - Los logs llevan ids, nunca mail ni nombre.
- **Dependencias**: T3, T4.
- **No hacer**: "olvidé mi contraseña" por mail, registro abierto, cliente de Supabase para el navegador, rol leído del JWT.
- **Skills**: `supabase:supabase`, `supabase:supabase-postgres-best-practices`, `vercel:react-best-practices`.

### T6 · Frontend de acceso, marco del panel y usuarios
- **Lane**: `frontend`.
- **Archivos propios**: `src/views/shared/**`, `src/views/auth/**`, `src/views/panel/**`, `src/views/users/**`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/(auth)/**`, `src/app/(panel)/layout.tsx`, `src/app/(panel)/loading.tsx`, `src/app/(panel)/sin-acceso/**`, `src/app/(panel)/ajustes/usuarios/**`.
- **No tocar**: `src/models/*.model.ts`, `src/controllers/**`, `src/components/ui/**`.
- **Aceptación**:
  - Primitivas en `src/views/shared/`, que reutiliza todo lo que sigue: campo de formulario (label, input, error debajo, ligado con `aria-describedby` y `aria-invalid`), campo de plata, botón de envío con estado de carga, encabezado de página, estado vacío, diálogo de confirmación, etiqueta de estado.
  - Los formularios usan react-hook-form con el esquema de `src/models/*.schema.ts`; los `fieldErrors` del servidor aparecen en el mismo lugar que los del cliente.
  - `/ingresar`, `/cambiar-contrasena`, `/sin-acceso`, `/ajustes/usuarios`.
  - Al crear o restablecer, la contraseña temporal se muestra una vez, grande, con botón de copiar y el texto "Pasásela a la persona. No la vas a poder ver de nuevo."
  - El layout del panel es estático y no lee la sesión; el nombre del usuario va en su propio `<Suspense>`. Navegación usable en celular.
  - Cada `page.tsx` llama a un controller y renderiza una vista; no importa `@supabase/*`.
  - `<title>` sin datos personales.
- **Dependencias**: T1, T4; firmas de T5.
- **Skills**: `impeccable`, `vercel:react-best-practices`.

---

## R1 — Ajustes

### T7 · Migración M2: configuración
- **Lane**: `schema` (**hilo principal**).
- **Debe contener**: `activities` (con `guide_rate_cents`), `extras`, `seasons` (con exclusión de solapamiento), `schedule_slots`, `accounts`, con los `CHECK`, únicos e índices de `00-architecture.md` 7.4; RLS con `is_admin()`; grants **por columna** de `select`, `insert`, `update` (más `delete` en `seasons` y `schedule_slots`); `created_by` con `default auth.uid()` fuera de los grants. Datos ficticios en `seed.sql`. Regenerar tipos.
- **Dependencias**: T3.
- **Skills**: `supabase:supabase-postgres-best-practices`.

### T8 · Backend de ajustes
- **Lane**: `backend`.
- **Archivos propios**: `src/models/settings.model.ts`, `src/controllers/settings.controller.ts`, `src/controllers/settings.actions.ts`.
- **Contratos**: `listActivities()`, `listExtras()`, `listSeasons()` (cada temporada con sus horarios), `listAccounts()`; `saveActivity`, `saveExtra`, `saveSeason`, `saveAccount` (crean o actualizan según venga el id); `setActivityActive`, `setExtraActive`, `setAccountActive`; `addScheduleSlot`, `removeScheduleSlot`, `deleteSeason`.
- **Aceptación**:
  - Todo empieza con `requireRole('admin')` y valida con el esquema de T4.
  - Los precios y la tarifa de guía por bajada entran y salen en centavos enteros.
  - Nombre repetido, temporada solapada y horario repetido vuelven como `fieldErrors` del campo que corresponde, con mensaje claro ("Ya hay una temporada que incluye esas fechas").
  - Listas con tope de 200 filas, ordenadas por nombre o fecha.
  - Cambiar un precio no modifica ninguna reserva.
- **Dependencias**: T7, T4.
- **No hacer**: borrar actividades, adicionales o cuentas; historial de precios; reglas de cuenta por monto (entrega 4).
- **Skills**: `supabase:supabase-postgres-best-practices`, `supabase:supabase`.

### T9 · Frontend de ajustes
- **Lane**: `frontend`.
- **Archivos propios**: `src/views/settings/**`, `src/app/(panel)/ajustes/{layout.tsx,page.tsx,actividades,adicionales,temporadas,cuentas}/**`.
- **Aceptación**:
  - Cuatro pantallas con la misma gramática: lista, botón "Agregar", edición en un diálogo, interruptor de activa o inactiva.
  - Actividades muestra precio por persona, cupo por salida y "Pago al guía por bajada", con una ayuda corta que explique para qué se usa. Temporadas muestra fechas y, por actividad, los horarios con alta y baja.
  - La plata se escribe en pesos y se ve formateada; nunca se muestran centavos crudos.
  - Estado vacío que explica qué cargar primero.
- **Dependencias**: T1, T6 (primitivas); firmas de T8.
- **Skills**: `impeccable`.

---

## R2 — Reservas y vista del día

### T10 · Migración M3: salidas y reservas
- **Lane**: `schema` (**hilo principal**).
- **Debe contener**:
  - `departures`, `bookings`, `booking_extras` con sus `CHECK`, únicos e índices (7.4); RLS de solo lectura para `is_admin()`; **sin** grants de escritura.
  - `private.booking_occupies()` y `private.deposit_cents()`.
  - Vista `booking_summaries` con `security_invoker = true`. En M3 las columnas de pagos valen cero; M4 la reemplaza.
  - RPC `create_booking`, `set_booking_status`, `day_schedule`, `calendar_range` según 7.5 y 7.6: candado `for update` sobre la salida antes de contar, orden de candados salida y después reserva, códigos de error de 7.1.
- **Verificar a mano**: dos `create_booking` simultáneos sobre el último lugar, uno solo entra; con `forzar` entra el segundo; una `pending` con retención vencida no cuenta en el cupo.
- **Dependencias**: T7.
- **Skills**: `supabase:supabase-postgres-best-practices`.

### T11 · Backend de reservas, día y calendario
- **Lane**: `backend`.
- **Archivos propios**: `src/models/bookings.model.ts`, `src/models/schedule.model.ts`, `src/controllers/bookings.controller.ts`, `src/controllers/bookings.actions.ts`, `src/controllers/schedule.controller.ts`.
- **Contratos**: `getDay(date)` devuelve `DaySchedule`; `getCalendar(month)` devuelve `CalendarDay[]`; `getToday()` devuelve la fecha argentina; `getBookingFormData(date)` devuelve actividades y adicionales activos y los horarios del día con lugares libres; `getBooking(id)` devuelve `BookingDetail`; `createBooking(input, force)`; `setBookingStatus(id, status, reason?, force?)`.
- **Aceptación**:
  - `createBooking` sin `force` sobre una salida sin lugar devuelve `{ ok: false, code: 'capacity_exceeded', detail }` y **no** crea nada; con `force` crea.
  - El precio lo fija la base al crear; la action no recibe precios del cliente.
  - Fechas inválidas en la URL devuelven `notFound()`; "hoy" sale de `dates.ts`.
  - Se pueden cargar reservas en fechas pasadas (para pasar lo que hoy está en planillas).
  - `setBookingStatus` devuelve `invalid_transition` con mensaje legible para las combinaciones no permitidas.
  - Ninguna suma en TypeScript: totales y ocupación vienen del RPC o de la vista.
- **Dependencias**: T10, T4.
- **No hacer**: editar o mover reservas (R6), reservas `pending` desde la carga interna, devoluciones.
- **Skills**: `supabase:supabase-postgres-best-practices`, `supabase:supabase`.

### T12 · Frontend de vista del día y reservas
- **Lane**: `frontend`.
- **Archivos propios**: `src/views/day/**`, `src/views/bookings/**`, `src/app/(panel)/dia/**`, `src/app/(panel)/reservas/**`.
- **Aceptación**:
  - `/` redirige a `/dia/<hoy>`. `/dia/[fecha]`: navegación a día anterior, siguiente y "Hoy"; bloques por horario y, dentro, por actividad; cada bloque con "ocupados / cupo" y marca visible cuando está excedido.
  - Cada reserva muestra titular, teléfono como enlace `tel:`, pasajeros, adicionales, estado, estado de pago y saldo. En celular se lee sin scroll horizontal.
  - "Nueva reserva" desde un horario llega con actividad, día y hora ya elegidos; también se puede elegir "Otro horario" y escribir la hora.
  - El total se muestra en vivo mientras se cargan pasajeros y adicionales, a partir de los precios que entregó el controller.
  - Ante `capacity_exceeded`: aviso "Quedan N lugares y estás cargando M. ¿Cargar igual?", con confirmación explícita que reenvía con `force`.
  - `/reservas/[id]`: datos, total, y acciones de estado (cancelar con motivo opcional, marcar realizada, no se presentó, deshacer). Cancelar pide confirmación y avisa que la seña no se devuelve.
- **Dependencias**: T1, T6; firmas de T11.
- **Skills**: `impeccable`, `vercel:react-best-practices`.

---

## R3 — Pagos

### T13 · Migración M4: pagos y comprobantes
- **Lane**: `schema` (**hilo principal**).
- **Debe contener**:
  - `payments` con `collected_cents` como columna generada y todos los `CHECK` de 7.4; índices; RLS de solo lectura; sin grants de escritura.
  - RPC `register_payment` y `void_payment` (7.6).
  - Reemplazo de `booking_summaries` y de `day_schedule` con `covered_cents`, `collected_cents`, `balance_cents`, `deposit_cents`, `payment_status` y medios de pago reales.
  - Políticas de `storage.objects` para el bucket `receipts`: `select` e `insert` con `is_admin()`; sin `update` ni `delete`.
- **Verificar a mano**: 100.000 con 10% guarda cobrado 90.000; `cubre` mayor al saldo se rechaza; un pago anulado deja de restar; total 100.000 da seña 30.000.
- **Dependencias**: T10.
- **Skills**: `supabase:supabase-postgres-best-practices`, `supabase:supabase`.

### T14 · Backend de pagos y comprobantes
- **Lane**: `backend`.
- **Archivos propios**: `src/services/storage/receipts.ts`, `src/models/payments.model.ts`, `src/controllers/payments.actions.ts`; extiende `getBooking` en `bookings.model.ts` y `bookings.controller.ts` para traer pagos.
- **Contratos**: `registerPayment(formData)`, `voidPayment(paymentId, reason)`, `getReceiptUrl(paymentId)` devuelve una URL firmada de 60 segundos.
- **Aceptación**:
  - `registerPayment` valida con `paymentSchema`, sube el archivo a `payments/<uuid>.<ext>` y recién después llama al RPC.
  - La action **no** calcula lo cobrado: lo devuelve la base.
  - `exceeds_balance` vuelve como error del campo del monto: "El saldo es $ X. Cargá un monto igual o menor."
  - Transferencia sin cuenta: error en el campo de cuenta.
  - Nunca se guarda ni se loguea una URL firmada; la ruta no lleva el nombre original del archivo.
  - No existe ninguna función que edite el monto de un pago ni que borre un pago o un archivo.
- **Dependencias**: T13, T11.
- **No hacer**: devoluciones, egresos, adjuntar comprobante después (R6), subida directa desde el navegador.
- **Skills**: `supabase:supabase`, `supabase:supabase-postgres-best-practices`.

### T15 · Frontend de pagos
- **Lane**: `frontend`.
- **Archivos propios**: `src/views/payments/**`; edita `src/views/bookings/**` y `src/views/day/**` para mostrar pagos.
- **Aceptación**:
  - En el detalle de la reserva: total, cobrado, saldo y seña ("Seña de $ X: cubierta" o "faltan $ Y").
  - Formulario de pago: fecha (por defecto hoy), medio, cuenta (solo si corresponde), "cuánto cubre" precargado con el saldo, interruptor de descuento con porcentaje, y **en vivo** "Descuento: $ X" y "A cobrar: $ Y" con las funciones de `money.ts`. Comprobante opcional, con el tope de 3 MB avisado antes de enviar.
  - Lista de pagos con fecha, medio, cuenta, cubierto, descuento, cobrado, quién lo cargó y "Ver comprobante" (abre la URL firmada en otra pestaña).
  - Anular pide motivo obligatorio y confirmación; el pago anulado sigue visible, tachado, con motivo y autor.
  - La vista del día muestra el estado de pago y los medios de cada reserva.
- **Dependencias**: T12; firmas de T14.
- **Skills**: `impeccable`.

---

## R4 — Guías y liquidación

Independiente de R2 y R3: solo necesita las actividades de R1. Todo lo opera `admin`;
`guide_lead` y `guide` siguen sin pantallas.

### T16 · Migración M5: guías, conteos y pagos a guías
- **Lane**: `schema` (**hilo principal**).
- **Archivos propios**: `supabase/migrations/*_guides.sql`, `supabase/seed.sql`, `src/lib/database.types.ts`.
- **Debe contener** (detalle en `00-architecture.md` 7.4, 7.7 y 7.11):
  - `guides` con `full_name`, `phone` (mismo `CHECK` de formato que el teléfono del titular), `active`, y `user_id` opcional y único hacia `app_users`; RLS `is_admin()`; grants por columna de `select`, `insert`, `update`, **incluido** `user_id` (decisión de Tomás: se vincula ahora, con pantalla). **Ningún grant de `delete`**: un guía nunca se borra.
  - `guide_counts` y `guide_payments` con sus `CHECK` e índices; **sin índice único** en los conteos; RLS de solo lectura; sin grants de escritura.
  - RPC `add_guide_count`, `update_guide_count`, `delete_guide_count`, `guide_settlement`, `pay_guide`, `void_guide_payment`, con los códigos `guide_inactive`, `rate_not_set`, `count_closed`, `nothing_to_pay`, `amount_changed`.
  - `pay_guide` toma candado sobre la fila del guía, calcula el monto en la base y cierra los conteos en la misma transacción. `void_guide_payment` reabre los conteos.
  - Guías y conteos ficticios en `seed.sql`.
- **Verificar a mano**: no se puede borrar un guía ni como `admin`; `add_guide_count` a un guía inactivo devuelve `guide_inactive`; un guía inactivo con conteos pendientes sigue saliendo en `guide_settlement`, y sin pendientes no; 3 bajadas a tarifa 10.000 más 2 bajadas dan pendiente 50.000; cambiar la tarifa después no cambia ese pendiente; al pagar, el pendiente queda en cero y esos conteos no se pueden corregir; un conteo nuevo del mismo día después del pago queda pendiente; al anular el pago vuelve el pendiente y el pago sigue visible con su monto; `pay_guide` con un monto esperado distinto no paga nada.
- **Dependencias**: T7.
- **No hacer**: `departure_guides`, tarifas por guía, egresos, políticas para `guide` o `guide_lead`.
- **Skills**: `supabase:supabase-postgres-best-practices`.

### T17 · Backend de guías
- **Lane**: `backend`.
- **Archivos propios**: `src/models/guides.model.ts`, `src/controllers/guides.controller.ts`, `src/controllers/guides.actions.ts`.
- **No tocar**: archivos de reservas, pagos o ajustes; `src/views/**`; `src/app/**`.
- **Contratos**: `listGuides()` (todos, activos primero, para la pantalla de gestión); `getGuideCounts(date)` devuelve los renglones del día y los guías y actividades activos con tarifa; `getSettlement(until)` devuelve `GuideSettlement[]`; `listGuidePayments(guideId)` devuelve los últimos 50; `saveGuide(input)`, `setGuideActive(id, active)`; `addGuideCount(input)`, `updateGuideCount(id, runs)`, `deleteGuideCount(id)`; `payGuide(input)` (incluye el monto que mostró la pantalla); `voidGuidePayment(id, reason)`.
- **Aceptación**:
  - Todo empieza con `requireRole('admin')` y valida con los esquemas de T4.
  - La action **no** recibe ni calcula tarifas ni montos a pagar: la tarifa la congela la base y el total lo devuelve el RPC. El único monto que viaja es el "esperado", para detectar cambios.
  - `rate_not_set` vuelve como error del campo actividad: "Esa actividad no tiene cargado el pago al guía. Cargalo en Ajustes, Actividades."
  - `count_closed`: "Ese conteo ya está pagado. Para corregirlo, anulá el pago."
  - `amount_changed`: la action devuelve el código y la vista recarga el pendiente.
  - No existe ninguna función que edite o borre un pago a un guía.
  - `saveGuide` crea o edita nombre, teléfono y el usuario vinculado (opcional): `userId` tiene que ser un usuario activo con rol `guide` o `guide_lead` y no estar vinculado a otro guía ("Ese usuario ya está vinculado a otro guía"). `listGuides()` devuelve también el nombre del usuario vinculado y la lista de usuarios vinculables. Además, el teléfono se normaliza igual que el del titular de una reserva y sus errores vuelven en el campo ("Ingresá un teléfono con código de área, solo números").
  - `setGuideActive` solo cambia `active`. No existe ninguna función que borre un guía.
  - `getGuideCounts` ofrece **solo guías activos** para cargar; los renglones ya cargados de un guía hoy inactivo se siguen devolviendo.
  - `guide_inactive`: "Ese guía está desactivado. Activalo en Ajustes, Guías."
  - **El teléfono y el nombre del guía son datos personales**: los logs llevan el id del guía y nada más, igual que con los clientes.
- **Dependencias**: T16, T4, T5.
- **No hacer**: asignación a salidas, egresos, vista de la semana, login de guías.
- **Skills**: `supabase:supabase-postgres-best-practices`, `supabase:supabase`.

### T18 · Frontend de guías
- **Lane**: `frontend`.
- **Archivos propios**: `src/views/guides/**`, `src/app/(panel)/guias/**`, `src/app/(panel)/ajustes/guias/**`; la entrada "Guías" ya existe en la navegación (`src/views/panel/nav-links.tsx`, apunta a `/guias/liquidacion`).
- **No tocar**: `src/views/{day,bookings,payments,settings,calendar}/**`.
- **Aceptación**:
  - `/ajustes/guias` (gestión de guías): lista con nombre, teléfono como enlace `tel:` y estado; "Agregar guía"; edición de nombre, teléfono y "Usuario del sistema (opcional)" —un selector con los usuarios de rol guía o jefe de guías sin vincular, y la opción "Sin usuario"— en un diálogo con el error debajo de cada campo; "Desactivar" con confirmación que explica "No va a aparecer para cargarle bajadas. Su historial se conserva."; "Reactivar". **No hay botón de borrar.** Los desactivados se ven al final, atenuados, con la etiqueta "Desactivado". Misma gramática que los ajustes de T9.
  - Estado vacío: "Todavía no cargaste guías. Agregá el primero para poder anotar bajadas."
  - En el conteo, el selector lista solo guías activos; si no hay ninguno, lleva a `/ajustes/guias`.
  - Ni el nombre ni el teléfono del guía aparecen en URLs ni en `<title>`.
  - `/guias/conteo/[fecha]`: abre en hoy (hora argentina), con día anterior y siguiente. Carga rápida de un renglón: guía, actividad, bajadas. Debajo, los renglones del día agrupados por guía con su subtotal; los pendientes se pueden corregir o quitar con confirmación; los pagados se ven con la marca "Pagado" y sin acciones.
  - `/guias/liquidacion`: selector "Hasta" (por defecto hoy); una fila por guía con bajadas por actividad y total pendiente; se puede abrir el detalle por día. "Pagar" abre un diálogo con el total, la fecha de pago y el medio (efectivo o transferencia), y pide confirmación.
  - Ante `amount_changed`, aviso "Se cargaron bajadas nuevas. Revisá el total antes de pagar." y recarga.
  - Historial de pagos por guía: fecha, hasta qué día cubrió, medio, monto, quién lo cargó. Anular pide motivo obligatorio; el pago anulado queda visible, tachado, con motivo y autor.
  - Guía sin nada pendiente: fila en estado vacío, sin botón de pagar.
  - Todo usable desde un celular, sin scroll horizontal.
- **Dependencias**: T1, T6, T9; firmas de T17.
- **Skills**: `impeccable`.

---

## R5 — Calendario

### T19 · Calendario mensual
- **Lane**: `frontend`. El RPC y `getCalendar` ya existen desde T10 y T11.
- **Archivos propios**: `src/views/calendar/**`, `src/app/(panel)/calendario/**`.
- **Aceptación**: `/calendario/[mes]` con mes anterior y siguiente; cada día muestra pasajeros por actividad y lleva a `/dia/[fecha]`; el día de hoy (hora argentina) está marcado; en celular se ve como lista de días con actividad, no como grilla apretada.
- **Dependencias**: T11, T1. No depende de R3 ni de R4: puede adelantarse.
- **No hacer**: arrastrar reservas, vista semanal, librería de calendario.
- **Skills**: `impeccable`.

### T20 · Demo en la nube
- **Lane**: `shared` (hilo principal).
- **Objetivo**: proyecto de Supabase y despliegue en Vercel con las migraciones aplicadas, registro deshabilitado, bucket creado, un administrador y **datos ficticios**.
- **Aceptación**: el recorrido completo (ingresar, crear usuario, cargar actividad y temporada, reservar, cobrar con descuento y comprobante, anular, cancelar, ver el calendario, cargar bajadas, liquidar y pagar a un guía) funciona en el despliegue desde una PC y un celular.
- **No hacer**: cargar datos reales de clientes ni de guías mientras no estén los planes pagos.
- **Skills**: `supabase:supabase`, `vercel:deploy`.

---

## R6 — Después de la demo, antes del uso real

### T21 · Migración M6: editar y mover
- **Lane**: `schema` (**hilo principal**).
- **Debe contener**: `update_booking` (titular, notas, pasajeros y adicionales; vuelve a chequear cupo; rechaza si el nuevo total queda por debajo de lo ya cubierto; los adicionales existentes conservan su precio congelado y los nuevos toman el vigente), `move_booking` (misma actividad, otro día u hora; mismo candado y chequeo de cupo), `attach_payment_receipt` (solo si el pago no tiene comprobante y no está anulado).
- **Dependencias**: T13. **Condición**: aprobación de Tomás (pregunta 2).

### T22 · Backend de edición, movimiento y búsqueda
- **Lane**: `backend`. **Archivos**: los de reservas y pagos de T11 y T14.
- **Aceptación**: `updateBooking`, `moveBooking`, `attachReceipt`; `searchBookings(filtros, cursor)` sobre `booking_summaries`, por nombre o teléfono, rango de fechas y estado, **paginada por cursor de a 50**.
- **Dependencias**: T21.

### T23 · Frontend de edición, movimiento, búsqueda y usuarios
- **Lane**: `frontend`. **Archivos**: `src/views/bookings/**`, `src/views/users/**`, `src/app/(panel)/reservas/**`.
- **Aceptación**: editar y "cambiar de salida" desde el detalle, con el mismo aviso de cupo; `/reservas` con buscador y "Cargar más"; adjuntar comprobante a un pago que no lo tiene; activar y desactivar usuarios desde `/ajustes/usuarios`.
- **Dependencias**: T15; firmas de T22.

### T24 · Producción
- **Lane**: `shared` (hilo principal).
- **Aceptación**: Supabase Pro y Vercel Pro; migraciones aplicadas; registro deshabilitado y contraseña mínima de 8 en el proyecto; primer administrador real; configuración real cargada por la clienta o con ella.
- **Dependencias**: datos de la clienta.

---

## Fuera de esta entrega (no hacer en ninguna tarea)

Cancelar una salida y devoluciones, egresos (incluido el egreso de sueldos por pago a guías),
planillas, CSV y gráficos, pendientes y notificaciones, botón de WhatsApp y recomendaciones,
campamentos, formulario público, mails, asignar guías a salidas, vista de la semana y pantallas
para `guide_lead` y `guide`, ARCA, pasarela de pagos, otras monedas, tests de cualquier tipo.
