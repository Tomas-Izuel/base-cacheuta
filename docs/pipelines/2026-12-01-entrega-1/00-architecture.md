# Entrega 1 — Arquitectura

Corrida: `docs/pipelines/2026-12-01-entrega-1/` · Fecha: 2026-12-01 · Estado: **propuesta, pendiente de aprobación**

**Revisión 2 (1/12)**: entra la liquidación de guías en la entrega 1 (sección 7.11), el
calendario mensual pasa a ser compromiso del 10/12 por decisión de Tomás, y se agrega el MER
(sección 6.1).

Este documento no reabre las reglas del dominio de `CLAUDE.md`. Donde propongo algo que el
contrato no dice, o que lo interpreta, está marcado como **decisión nueva** o como **pushback**.

---

## 1. Problema y contexto

Hay que entregar el **10/12/2026** (jueves) la primera versión "para revisión y prueba" del
módulo de reservas y cobros de actividades particulares (cláusula 4 del contrato firmado, módulo
2.a y 2.e de la cláusula 2). Hoy es martes 1/12: quedan **9 días**, con un solo desarrollador y
agentes en paralelo.

Alcance de la entrega 1 según `CLAUDE.md`:

1. Login y roles.
2. Alta de usuarios y restablecimiento con contraseña temporal; cambio obligatorio en el primer ingreso.
3. Ajustes: actividades, adicionales, precios, cupos, plantillas de horarios por temporada, cuentas.
4. Carga interna de reservas.
5. Vista del día y calendario.
6. Pagos con descuento y comprobante.
7. Anular pagos y cancelar reservas.
8. Guías: conteo diario de bajadas, tarifa por actividad y liquidación desde el último pago.

Restricciones que mandan: plata en centavos enteros y saldos derivados; nada de plata se borra;
invariantes en Postgres y permisos en RLS; MVC sobre App Router; una sola empresa; fechas en
`America/Argentina/Buenos_Aires`; datos personales fuera de logs, URLs y títulos; usuarios no
técnicos de más de 50 años en PC de oficina, iPad y celular; **sin tests**.

## 2. Chequeo de alcance

- Todo lo pedido cae en la entrega 1. No se construye nada de las entregas 2 a 5; el esquema
  solo evita cerrarles el camino (sección 7.9).
- **No está en la tabla de entregas pero hace falta** (lo marco para que se decida, sección 3):
  desactivar un usuario, editar una reserva (pasajeros, adicionales, contacto) y pasarla a otra
  salida. Lo ubico en la rebanada que llega después del 10/12.
- De guías entra solo lo que dice `CLAUDE.md`: personas, conteo, tarifa y liquidación, todo
  operado por administración. Asignar guías a salidas, la vista de la semana y las pantallas
  para `guide_lead` y `guide` siguen en la entrega 5.
- Fuera, sin cambios: ARCA, API de WhatsApp, pasarela, otras monedas, mails (no hay dominio),
  formulario público, egresos y devoluciones, botón de WhatsApp, pendientes.

## 3. Pushback y riesgos

Ninguno de estos puntos contradice una regla del dominio; son huecos, interpretaciones o riesgos
concretos.

1. **Todo el alcance va para el 10/12, sin margen.** Tomás decidió comprometer la entrega
   completa, calendario mensual y liquidación de guías incluidos. El plan lo acomoda en seis
   rebanadas (sección 9), pero lo digo una vez: son cinco migraciones, unas dieciséis pantallas
   y la dirección visual en nueve días, y el día 9 lleva calendario, demo y repaso juntos. Lo
   que lo hace posible es que **guías no depende de reservas ni de pagos** (solo de
   actividades), así que puede correr en paralelo con R3 si algo se atrasa. Lo que sigue sin
   entrar antes del 10/12: editar y mover reservas (R6).
2. **Mover una reserva de salida no figura en ninguna entrega** y en turismo aventura es de todos
   los días (clima, río). Sin eso, el único camino es cancelar y volver a cargar, y los pagos
   quedan colgados de la reserva cancelada. Propongo incluirlo en R6 (semana del 14/12), antes
   del uso real. Necesita el visto bueno de Tomás porque amplía la tabla de entregas.
3. **Desactivar usuarios tampoco figura**, y sin eso no hay forma de sacarle el acceso a alguien
   que deja de trabajar. Es una columna y una acción; lo incluyo en R0 del lado del esquema y la
   pantalla puede llegar en R6.
4. **Contradicción real en `CLAUDE.md`**: "las vistas nunca importan modelos" y "un esquema por
   formulario, definido una vez en `src/models/` y usado en el cliente". Un formulario cliente
   necesita importar el esquema. Resolución propuesta (decisión nueva, 7.1): los esquemas Zod
   viven en `src/models/*.schema.ts`, sin acceso a datos, y son lo único de `models/` que una
   vista puede importar, junto con `types.ts`. Las consultas viven en `*.model.ts` con
   `server-only`.
5. **"Toda lista se pagina" aplicado literal perjudica a los usuarios.** Paginar seis
   actividades o tres cuentas agrega botones que nadie necesita. Propongo: las listas de
   configuración (actividades, adicionales, temporadas, horarios, cuentas, usuarios, guías) se leen con
   un tope fijo de 200 filas y sin paginador; la vista del día y el calendario salen de un RPC
   que devuelve un solo documento `jsonb` (no lo trunca `max_rows`); la búsqueda de reservas (R6)
   sí se pagina. Necesita el visto bueno de Tomás.
6. **`cacheComponents: true` está prendido en `next.config.ts`.** Con eso, leer la sesión fuera
   de un `<Suspense>` es error, y `new Date()` durante el prerender rompe el build
   (`node_modules/next/dist/docs/01-app/02-guides/authentication-with-cache-components.md` y
   `migrating-to-cache-components.md`). Es manejable con dos reglas mecánicas (7.2), pero es una
   clase de error que un panel interno 100% autenticado no necesita. Recomiendo mantenerlo y, si
   en R0 traba más de una hora, apagarlo: es una línea y es reversible.
7. **Comprobantes y límite de tamaño.** Una Server Action acepta 1 MB por defecto y Vercel corta
   en 4,5 MB el cuerpo de cualquier función, incluidas las actions. Propongo comprobantes de
   **hasta 3 MB** (JPG, PNG, WEBP, PDF) subidos por la action, con `bodySizeLimit` en 4 MB. Los
   comprobantes de transferencia son capturas o PDF de la app del banco y pesan menos. Para el
   formulario público (entrega 4, fotos desde el celular) habrá que revisar: URL firmada de
   subida directa. No se construye ahora.
8. **Restablecer la contraseña no cierra las sesiones abiertas.** La API de administración de
   Supabase cierra sesiones a partir de un JWT, no de un id de usuario. Si no se hace nada, quien
   tenga una sesión viva en otro dispositivo puede fijar la contraseña nueva él mismo. Lo cierro
   con una función mínima que borra las sesiones del usuario al restablecer y al desactivar
   (7.3). Hay que verificarlo en R0 contra la base local.
9. **Límite de intentos de login compartido.** El login pasa por una Server Action, así que
   Supabase ve la IP del servidor y su límite (30 intentos cada 5 minutos) es global, no por
   persona. Para una oficina de pocas personas alcanza; lo dejo anotado.
10. **La demo no puede llevar datos reales** hasta que estén Supabase Pro y Vercel Pro (regla de
    `CLAUDE.md`). El 10/12 se muestra con datos ficticios, y eso además depende de que la clienta
    todavía no mandó la lista real de actividades, precios, cupos y horarios.

## 4. Investigación

**Consultado en esta corrida**

- `node_modules/next/dist/docs/` (Next 16.4.6): `proxy.md`, `authentication.md`,
  `authentication-with-cache-components.md`, `instant.md`, `serverActions.md` (`bodySizeLimit`),
  `09-revalidating.md`, `refresh.md`, `migrating-to-cache-components.md`.
- Supabase, documentación actual: guía de SSR para Next.js (clave *publishable*, `getClaims()`
  en el servidor, `proxy.ts` refresca la sesión, nunca confiar en `getSession()`), sesiones (por
  defecto duran indefinidamente; los límites de tiempo son de plan Pro), subidas estándar (hasta
  6 MB recomendado), y el changelog: **desde 2026 las tablas nuevas de `public` no quedan
  expuestas a la Data API sin `GRANT` explícito**, así que cada migración declara sus grants.
- Skills `supabase:supabase` y `supabase:supabase-postgres-best-practices`: `bigint identity`
  como clave, `timestamptz`, texto con `CHECK` en vez de enums, índice en cada FK, `(select
  auth.uid())` en políticas, funciones `SECURITY DEFINER` con `search_path` vacío y chequeo de
  identidad adentro, vistas con `security_invoker`, paginación por cursor.
- Vercel: límite de 4,5 MB en el cuerpo de las funciones, que aplica a Server Actions.

**Patrones que adopto**

- *Cupo sin sobreventa*: la reserva y el chequeo de cupo van en una sola función de Postgres que
  toma un candado de fila sobre la salida (`select ... for update`) antes de sumar pasajeros. Dos
  cargas simultáneas para la misma salida se serializan. Es el patrón estándar; el error típico
  es contar en la aplicación y después insertar.
- *Libro de pagos*: filas que no se editan ni se borran; se anulan con motivo. El saldo es una
  resta calculada al consultar.
- *Retención de lugar con vencimiento*: se guarda el instante de vencimiento y la ocupación se
  calcula al leer comparando con `now()`. Sin tarea programada, sin estado que se desactualiza.

**No disponible**: Context7 y el MCP de Supabase piden autenticación en esta sesión y no hay
proyecto en la nube. Lo suplí con la documentación local de Next y las páginas `.md` de Supabase.
No verifiqué la API de `@base-ui/react` ni de shadcn `base-nova`: le toca a la lane de frontend.

**Estado real del repo**: andamiaje de Next sin código de dominio. Existen `src/app/{layout,page}.tsx`
(plantilla), `src/lib/utils.ts` (reexporta `cn`), `src/components/ui/button.tsx`, `supabase/config.jsonc`
sin migraciones (`enable_signup: true`, contraseña mínima 6, `max_rows: 1000`). No existen
`src/models`, `src/controllers`, `src/views`, `src/services`, `PRODUCT.md`, `DESIGN.md` ni
`.impeccable/`. La base local no está levantada.

## 5. Opciones y trade-offs

### 5.1 Qué es una salida en la base

| Opción | A favor | En contra |
|---|---|---|
| A. Generar todas las salidas de la temporada al guardar la plantilla | Consultas simples | Miles de filas vacías; cada cambio de plantilla obliga a reconciliar |
| **B. Salida perezosa (recomendada)**: la fila se crea con la primera reserva; la vista del día une la plantilla con las salidas que existen | Sin filas vacías ni reconciliación; el horario suelto es el mismo camino con otra hora; la salida existe como entidad para cancelarla (E2) y asignarle guías (E5) | La vista del día necesita un RPC que haga la unión |
| C. Sin tabla de salidas; la reserva guarda actividad, día y hora | Lo más chico hoy | Cancelar una salida y asignar guías no tienen dónde colgarse; el candado de cupo no tiene fila |

### 5.2 Quién puede escribir en las tablas de plata y estado

| Opción | A favor | En contra |
|---|---|---|
| A. `GRANT` de escritura + RLS + triggers que validan cada invariante | Funciones `SECURITY INVOKER` | Un trigger por regla; un modelo puede hacer un `update` directo y saltearse el caso de uso |
| **B. Solo lectura por RLS; toda escritura por RPC `SECURITY DEFINER` (recomendada)** | El único camino de escritura es la función que valida rol, cupo, transición y saldo; imposible saltearla desde TypeScript | Hay que cuidar cada función: `search_path` vacío, chequeo de rol en la primera línea, `execute` revocado a `public` y `anon` |
| C. Escribir con la clave secreta desde el servidor | Cero RLS de escritura | Postgres deja de saber quién actuó; rompe "la autorización real es RLS" |

Las tablas de **configuración** (actividades, adicionales, temporadas, horarios, cuentas) no
tienen invariantes entre filas: van con `GRANT` por columna + RLS + `CHECK`, sin RPC.

### 5.3 Total de la reserva: guardado o derivado

| Opción | A favor | En contra |
|---|---|---|
| A. Columna `total_cents` que escribe el RPC | Lectura directa | Puede desincronizarse de pasajeros y adicionales |
| **B. Derivado (recomendada)**: la reserva guarda los precios unitarios congelados y el total sale de una vista | No hay nada que sincronizar; coherente con "los saldos se derivan" | Un agregado por reserva al listar (irrelevante con páginas de 50) |

### 5.4 Dónde vive el descuento calculado

| Opción | A favor | En contra |
|---|---|---|
| A. La action calcula lo cobrado y lo inserta | Simple | Dos implementaciones pueden divergir un centavo |
| **B. `collected_cents` como columna generada en Postgres (recomendada)** | El servidor "recalcula y guarda" por construcción; no puede divergir | La fórmula se replica en `src/lib/money.ts` solo para la vista previa en vivo |

### 5.5 Subida del comprobante

| Opción | A favor | En contra |
|---|---|---|
| **A. Por la Server Action, hasta 3 MB (recomendada para E1)** | Un solo camino, validado en servidor; el cliente no habla con Supabase | Tope de 4,5 MB de Vercel |
| B. URL firmada de subida directa a Storage | Sin tope práctico | El cliente escribe en Storage: dos pasos y huérfanos; rompe la letra de "el cliente nunca escribe directo" |
| C. Comprimir la imagen en el navegador | Sube cualquier foto | Código extra y casos raros con PDF y HEIC |

## 6. Arquitectura recomendada, en una página

- **Postgres** guarda la verdad y las reglas: tablas con `CHECK`, una vista de saldos, y RPC
  para reservar, cambiar de estado, registrar y anular pagos, y para armar la vista del día y el
  calendario.
- **`src/models/`** es lo único que llama a Supabase: `*.schema.ts` (Zod, compartido con el
  cliente), `*.model.ts` (`server-only`), `types.ts` (vocabulario).
- **`src/controllers/`**: `*.controller.ts` verifica el rol y lee; `*.actions.ts` valida con
  Zod, verifica el rol, llama al modelo y refresca.
- **`src/views/`** recibe datos por props y llama actions. **`src/app/`** es ruteo fino.
- **`src/services/storage/`** sube el comprobante y firma URLs de 60 segundos.
- **Un solo rol con pantallas en E1: `admin`.** `guide_lead` y `guide` existen, pueden
  ingresar y cambiar su contraseña, y caen en una página "todavía no tenés pantallas". El
  conteo y la liquidación de guías los opera administración: **un guía es una persona
  (`guides`), no un usuario**, y no necesita login para cobrar.
- El cliente **nunca** crea un cliente de Supabase: en E1 no existe `createBrowserClient`.

### 6.1 MER de la entrega 1

Líneas llenas: lo que se construye en la entrega 1. Para no ensuciar el diagrama se omiten las
relaciones de auditoría: toda tabla tiene `created_by` hacia `app_users`, y las de anulación o
cancelación tienen además `voided_by` o `cancelled_by`.

```mermaid
erDiagram
    app_users ||--o| guides : "es, opcional"
    activities ||--o{ schedule_slots : "tiene horarios"
    seasons ||--o{ schedule_slots : "agrupa"
    activities ||--o{ departures : "sale como"
    departures ||--o{ bookings : "agrupa"
    bookings ||--o{ booking_extras : "incluye"
    extras ||--o{ booking_extras : "se vende en"
    bookings ||--o{ payments : "se cobra con"
    accounts ||--o{ payments : "recibe"
    guides ||--o{ guide_counts : "hizo"
    activities ||--o{ guide_counts : "de"
    guides ||--o{ guide_payments : "cobra"
    guide_payments ||--o{ guide_counts : "cierra"

    app_users {
        uuid id PK "igual a auth.users"
        text email UK
        text role "admin, guide_lead, guide"
        boolean must_change_password "bloquea todo salvo el cambio"
        boolean active
    }
    activities {
        bigint id PK
        text name UK
        bigint price_cents "precio por persona"
        int capacity "cupo por salida"
        bigint guide_rate_cents "tarifa por bajada"
        boolean active
    }
    extras {
        bigint id PK
        text name UK
        bigint price_cents "precio por persona"
        boolean active
    }
    seasons {
        bigint id PK
        text name
        date starts_on "sin solapamiento"
        date ends_on
    }
    schedule_slots {
        bigint id PK
        bigint season_id FK
        bigint activity_id FK
        time start_time "unico por temporada y actividad"
    }
    accounts {
        bigint id PK
        text label
        text alias "alias o CBU obligatorio"
        text cbu
        boolean active
    }
    departures {
        bigint id PK
        bigint activity_id FK
        date date "unico con actividad y hora"
        time start_time
    }
    bookings {
        bigint id PK
        bigint departure_id FK
        text holder_name
        text holder_phone
        text holder_email "opcional, recomendado"
        int passengers "mayor a cero"
        bigint unit_price_cents "precio congelado"
        text status "pending, confirmed, done, cancelled, no_show"
        timestamptz hold_expires_at "retencion de 48 horas"
        timestamptz cancelled_at
    }
    booking_extras {
        bigint booking_id PK, FK
        bigint extra_id PK, FK
        int quantity
        bigint unit_price_cents "precio congelado"
    }
    payments {
        bigint id PK
        bigint booking_id FK
        bigint account_id FK "obligatoria en transferencia"
        date paid_on
        text method "transfer, cash, card"
        bigint covered_cents "baja el saldo"
        int discount_percent "0 a 100"
        bigint collected_cents "generada, es el ingreso"
        text receipt_path "comprobante privado"
        timestamptz voided_at "anulado, con motivo"
    }
    guides {
        bigint id PK
        uuid user_id FK, UK "opcional"
        text full_name
        text phone "dato personal"
        boolean active "se desactiva, nunca se borra"
    }
    guide_counts {
        bigint id PK
        bigint guide_id FK
        bigint activity_id FK
        date work_date
        int runs "bajadas, mayor a cero"
        bigint unit_rate_cents "tarifa congelada"
        bigint guide_payment_id FK "nulo es pendiente"
    }
    guide_payments {
        bigint id PK
        bigint guide_id FK
        date period_to "hasta que fecha liquida"
        date paid_on
        text method "cash, transfer"
        bigint amount_cents "suma de sus conteos"
        timestamptz voided_at "anulado, con motivo"
    }
```

| Entidad | Qué representa | Por qué existe |
|---|---|---|
| `app_users` | Una persona que ingresa al sistema, con su rol | El rol y la marca de contraseña temporal viven en nuestra tabla, no en Auth |
| `activities` | Rafting, cabalgata, trekking, rappel | Lleva el precio por persona, el cupo por salida y la tarifa que cobra el guía por bajada |
| `extras` | Transporte, almuerzo, termas | Adicionales con precio por persona |
| `seasons` | Un rango de fechas con horarios fijos (verano) | Define cuándo valen las plantillas de horarios |
| `schedule_slots` | Un horario fijo de una actividad en una temporada | De acá sale lo que la vista del día ofrece aunque no haya reservas |
| `accounts` | Un alias o CBU donde entra plata | Cada pago por transferencia dice a qué cuenta fue |
| `departures` | Una salida: actividad + día + hora | Agrupa reservas, es donde se controla el cupo, y es lo que se va a cancelar (E2) y a asignar a guías (E5) |
| `bookings` | La reserva de un titular con N pasajeros | Congela el precio; su estado y la retención de 48 horas definen si ocupa cupo |
| `booking_extras` | Un adicional dentro de una reserva | Congela el precio del adicional y guarda para cuántos pasajeros |
| `payments` | Un cobro de una reserva | Libro de ingresos: lo cubierto baja el saldo, lo cobrado es el ingreso; se anula, no se borra |
| `guides` | Una persona que guía, con nombre y teléfono | Administración la da de alta, la edita y la desactiva; nunca se borra, así conserva su historial. Se liquida aunque no tenga usuario; `user_id` la une a su usuario si algún día ingresa |
| `guide_counts` | "Tal guía hizo N bajadas de tal actividad tal día" | El renglón del cuaderno; congela la tarifa y queda cerrado al pagarse |
| `guide_payments` | Un pago de liquidación a un guía | Cierra los conteos que cubre; se anula con motivo y los vuelve a abrir |

**Previsto para las entregas 2 a 5 (no se construye; líneas punteadas)**. Se muestra solo dónde
se engancha cada entidad futura con las de la entrega 1.

```mermaid
erDiagram
    payments ||..o| expenses : "E2 devolucion del pago"
    guide_payments ||..o| expenses : "E2 egreso de sueldos"
    activities ||..o{ expenses : "E2 gasto de la actividad"
    camps ||..o{ expenses : "E3 gasto del campamento"
    schools ||..o{ camps : "E3"
    camps ||..o{ students : "E3"
    students ||..o{ payments : "E3 pago por alumno"
    accounts ||..o{ account_rules : "E4 cuenta por rango de monto"
    departures ||..o{ departure_guides : "E5 asignacion"
    guides ||..o{ departure_guides : "E5 asignacion"

    expenses {
        bigint refund_of_payment_id FK "E2"
        bigint guide_payment_id FK "E2"
        bigint activity_id FK "E2"
        bigint camp_id FK "E3"
    }
    departure_guides {
        bigint departure_id PK, FK "E5"
        bigint guide_id PK, FK "E5"
    }
```

## 7. Diseño detallado

### 7.1 Capas y convenciones (decisiones nuevas marcadas)

- **Decisión nueva**: `src/models/<dominio>.schema.ts` no lleva `server-only` ni importa
  clientes; las vistas pueden importar solo eso y `types.ts`. `src/models/<dominio>.model.ts`
  lleva `import 'server-only'`.
- Clientes: `src/lib/supabase/server.ts` (sesión, cookies), `src/lib/supabase/admin.ts` (clave
  secreta, `server-only`), `src/lib/supabase/proxy.ts` (refresco de sesión).
- **El cliente admin se usa solo en `users.model.ts`**: crear el usuario de Auth, fijar una
  contraseña temporal, banear o desbanear, cerrar sesiones y escribir `app_users`. Siempre
  después de verificar que quien llama es `admin`, y registrando el actor.
- Variables: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`,
  `SUPABASE_SECRET_KEY` (sin prefijo público).
- Resultado de toda action: `{ ok: true, data } | { ok: false, message, fieldErrors?, code?, detail? }`.
  `fieldErrors` se muestra debajo de cada input; `code` permite a la vista reaccionar (por
  ejemplo, `capacity_exceeded` abre el aviso de cupo).
- **Errores de RPC**: cada función levanta `raise exception` con SQLSTATE `P0001`, un código
  estable en el mensaje y, si hace falta, un JSON en `detail`. `src/lib/errors.ts` los traduce a
  `DomainError` con texto en español. Códigos de E1: `not_authorized`, `activity_inactive`,
  `invalid_extra`, `capacity_exceeded` (detalle: cupo, ocupados, pedidos), `invalid_transition`,
  `booking_cancelled`, `exceeds_balance` (detalle: saldo), `payment_already_voided`,
  `account_required`, `future_payment_date`; y de guías: `guide_inactive`, `rate_not_set`,
  `count_closed`, `nothing_to_pay`, `amount_changed`. Todo otro error se loguea con ids y devuelve un
  mensaje genérico.

### 7.2 Next 16: proxy, sesión y Cache Components

- `src/proxy.ts` refresca la sesión con `getClaims()` y hace solo el chequeo optimista: sin
  sesión, redirige a `/ingresar`. **No consulta la base.** El matcher excluye estáticos.
- La verificación real está en `src/controllers/session.controller.ts`, envuelta en `cache()` de
  React para que se resuelva una vez por request:
  - `requireSession()`: JWT verificado con `getClaims()` + fila propia de `app_users`. Sin
    sesión o usuario inactivo: a `/ingresar`.
  - `requireRole('admin')`: lo anterior; si `must_change_password`, redirige a
    `/cambiar-contrasena`; si el rol no alcanza, a `/sin-acceso`.
  - **Toda página del panel y toda action empiezan con `requireRole`.** La pantalla y la action
    de cambio de contraseña usan `requireSession`.
- El rol sale **siempre** de `app_users`, nunca del JWT ni de `user_metadata`.
- Reglas mecánicas por `cacheComponents`:
  1. Ningún `layout.tsx` lee la sesión en su nivel superior. El layout del panel es estático; el
     nombre del usuario va en un componente propio dentro de `<Suspense>`.
  2. `src/app/(panel)/loading.tsx` da el límite de Suspense de todas las páginas del panel.
  3. "Hoy" se calcula **después** de leer la sesión (dato de request), nunca en el prerender.
  4. En E1 no se usa `use cache`: todo es por usuario y tiene que estar fresco.
- Después de cada mutación, la action llama a `refresh()` de `next/cache`, o a `redirect()`
  cuando cambia de pantalla. No hay etiquetas de caché que invalidar.

### 7.3 Usuarios, roles y contraseña temporal

Tabla `app_users`: `id uuid` (PK y FK a `auth.users`), `email`, `full_name`, `role`
(`admin` | `guide_lead` | `guide`), `must_change_password` (por defecto `true`), `active`,
`created_at`, `created_by`.

| Caso de uso | Pasos, en orden |
|---|---|
| Alta | `requireRole('admin')` → Zod → generar contraseña temporal en el servidor → crear usuario de Auth con mail confirmado → insertar `app_users` con `must_change_password = true` y `created_by`. Si falla el insert, se borra el usuario de Auth recién creado. La contraseña se muestra **una sola vez**, con botón de copiar. |
| Restablecer | `requireRole('admin')` → nueva temporal → `must_change_password = true` **primero** → fijar contraseña → cerrar sesiones del usuario. Se muestra una vez. |
| Primer ingreso | `requireSession()` → Zod (mínimo 8 caracteres, confirmación igual) → `auth.updateUser({ password })` con el cliente de sesión → `must_change_password = false` con el cliente admin → redirigir al inicio. |
| Desactivar / reactivar | `active = false` (RLS corta al instante) → ban en Auth → cerrar sesiones. No se permite desactivarse a uno mismo. |

- **Decisión nueva**: la contraseña temporal la **genera el sistema** (10 caracteres de un
  alfabeto sin ambiguos: sin `0/O`, `1/l/I`). Evita temporales débiles y un campo más.
- **Decisión nueva**: `private.is_admin()` exige `role = 'admin' AND active AND NOT
  must_change_password`. Así la base también hace cumplir el cambio obligatorio: con la
  contraseña temporal, RLS no devuelve ni acepta nada salvo la fila propia de `app_users`.
- Cierre de sesiones: `public.revoke_user_sessions(p_user_id uuid)`, `SECURITY DEFINER`, borra
  de `auth.sessions`; `execute` solo para `service_role`. **A verificar en R0**: que Auth rechace
  el token de una sesión borrada. Si no lo hace, el respaldo es que el flag ya bloquea los datos.
- Sesión larga: es el comportamiento por defecto de Supabase. No se toca.
- Primer administrador: no hay registro abierto. Local: `supabase/seed.sql`. Producción: el hilo
  principal lo crea a mano (usuario en Auth + fila en `app_users`), una vez.
- `config.jsonc`: `enable_signup: false`, `minimum_password_length: 8`.

### 7.4 Esquema de la entrega 1

Convenciones: claves `bigint generated always as identity` (salvo `app_users`), `timestamptz`,
texto con `CHECK` en lugar de enums, plata en `bigint` de centavos, el día en `date` y la hora en
`time` **como hora de pared argentina** (una salida no se guarda como instante UTC, así no hay
conversión que pueda correr un día). RLS habilitado en todas. `created_by` con `default
auth.uid()` y fuera de los grants de columna, para que no se pueda falsear.

| Tabla | Columnas principales | Restricciones |
|---|---|---|
| `app_users` | ver 7.3 | `role` en la lista; `email` único |
| `activities` | `name`, `price_cents`, `capacity`, `guide_rate_cents`, `active` | nombre único sin distinguir mayúsculas; `price_cents >= 0`; `capacity > 0`; `guide_rate_cents >= 0` (0 es "sin tarifa cargada") |
| `extras` | `name`, `price_cents`, `active` | ídem nombre y precio |
| `seasons` | `name`, `starts_on`, `ends_on` | `starts_on <= ends_on`; **sin solapamiento** (`exclude using gist` sobre el rango de fechas) |
| `schedule_slots` | `season_id`, `activity_id`, `start_time` | único (`season_id`, `activity_id`, `start_time`) |
| `accounts` | `label`, `holder_name`, `alias`, `cbu`, `active` | alias o CBU presente; CBU de 22 dígitos |
| `departures` | `activity_id`, `date`, `start_time` | único (`activity_id`, `date`, `start_time`) |
| `bookings` | `departure_id`, `holder_name`, `holder_phone`, `holder_email`, `passengers`, `unit_price_cents`, `status`, `hold_expires_at`, `notes`, `cancelled_at`, `cancelled_by`, `cancel_reason`, `created_at`, `created_by` | `passengers > 0`; `unit_price_cents >= 0`; `status` en la lista; `pending` exige `hold_expires_at`; `cancelled` exige `cancelled_at`; teléfono `^\+?[0-9]{8,15}$` |
| `booking_extras` | `booking_id`, `extra_id`, `quantity`, `unit_price_cents` | PK (`booking_id`, `extra_id`); `quantity > 0` |
| `payments` | `booking_id`, `paid_on`, `method`, `account_id`, `covered_cents`, `discount_percent`, `collected_cents` (generada), `receipt_path`, `notes`, `created_at`, `created_by`, `voided_at`, `voided_by`, `void_reason` | `method` en (`transfer`, `cash`, `card`); `covered_cents > 0`; `discount_percent` entre 0 y 100; transferencia exige cuenta y efectivo la prohíbe; los tres campos de anulación van juntos y el motivo no puede estar vacío |
| `guides` | `full_name`, `phone`, `user_id`, `active`, `created_at`, `created_by` | nombre no vacío; teléfono obligatorio, `^\+?[0-9]{8,15}$` (el mismo formato que el del titular de una reserva); `user_id` opcional y único |
| `guide_counts` | `guide_id`, `work_date`, `activity_id`, `runs`, `unit_rate_cents`, `guide_payment_id`, `created_at`, `created_by` | `runs > 0`; `unit_rate_cents > 0` |
| `guide_payments` | `guide_id`, `period_to`, `paid_on`, `method`, `amount_cents`, `notes`, `created_at`, `created_by`, `voided_at`, `voided_by`, `void_reason` | `method` en (`cash`, `transfer`); `amount_cents > 0`; los tres campos de anulación van juntos |

**Índices**: los únicos de arriba, más `departures (date)`, `bookings (departure_id)`,
`booking_extras (extra_id)`, `payments (booking_id)`, `payments (account_id)`,
`schedule_slots (activity_id)`, `guide_counts (guide_id, work_date)`, `guide_counts
(guide_payment_id)`, `guide_counts (activity_id)`, `guide_payments (guide_id)`. Las FK `created_by`, `voided_by` y `cancelled_by` no llevan
índice: `app_users` nunca borra filas y tiene un puñado.

**Precios**: el precio vigente vive en `activities.price_cents` y `extras.price_cents`. La
reserva copia el de la actividad a `bookings.unit_price_cents` y cada adicional a
`booking_extras.unit_price_cents` al crearse. Cambiar la lista después no toca reservas
existentes. No hace falta historial de precios.

**Fórmulas, una sola definición en SQL y un espejo en `src/lib/money.ts`**

- Total = `passengers × unit_price_cents + Σ (quantity × unit_price_cents de cada adicional)`.
- Descuento del pago = `(covered_cents × discount_percent + 50) / 100` con división entera
  (redondeo al centavo, mitad hacia arriba). `discount_percent = 0` es "sin descuento"; el
  formulario acepta de 1 a 100 cuando se activa.
- Cobrado = `covered_cents − descuento`. Es la **columna generada** `collected_cents`.
- Saldo = `total − Σ covered_cents` de pagos no anulados. El ingreso es `Σ collected_cents`.
- Seña = `(total × 30 + 50) / 100`. Está cubierta cuando `Σ covered_cents >= seña`. El 30 es
  una constante en `private.deposit_cents()`, no un ajuste.

### 7.5 Estados y transiciones de la reserva

Se guardan cinco estados: `pending` (por verificar), `confirmed`, `done` (realizada),
`cancelled`, `no_show`. **"Vencida" no se guarda**: es `pending` con `hold_expires_at <= now()`,
y la vista la expone como `effective_status = 'expired'`.

| De | A | Regla |
|---|---|---|
| `pending` (vigente) | `confirmed` | Ya ocupa lugar; no se vuelve a chequear cupo |
| `pending` (vencida) | `confirmed` | Chequea cupo; administración puede forzar con aviso |
| `pending` | `cancelled` | — |
| `confirmed` | `done`, `no_show`, `cancelled` | — |
| `done`, `no_show` | `confirmed` | Deshacer un clic equivocado |
| `cancelled` | `confirmed` | Reactivar: chequea cupo, con aviso y fuerza |

Cualquier otra combinación levanta `invalid_transition`. La regla vive en
`set_booking_status`, que es el único camino de escritura del estado.

**Ocupación**: una reserva ocupa cupo si está `confirmed`, `done` o `no_show`, o si está
`pending` con `hold_expires_at > now()`. Esa condición se define una vez, en
`private.booking_occupies(status, hold_expires_at)`, y la usan la reserva, la confirmación, la
vista del día y el calendario. `hold_expires_at` se fija en `now() + 48 horas` al crear una
reserva `pending`.

**En E1 la carga interna crea reservas `confirmed`.** El estado `pending`, la retención de 48
horas y la confirmación quedan en el esquema y en los RPC porque el formulario público (E4) los
necesita y cambian el cálculo de cupo, pero ninguna pantalla de E1 crea pendientes. Hay una
pregunta abierta sobre si la oficina quiere "guardar el lugar 48 horas sin seña".

**Seña en E1**: es informativa. El detalle de la reserva muestra "Seña: $X, cubierta" o "faltan
$Y". Al cancelar, el diálogo avisa cuánto se cobró y que la seña no se devuelve; los pagos
quedan como están. El registro de devoluciones es de la entrega 2.

### 7.6 Funciones (RPC)

Todas en `public`, `SECURITY DEFINER`, `set search_path = ''`, primera línea `if not
private.is_admin() then raise ... 'not_authorized'`, `execute` revocado a `public` y `anon` y
otorgado a `authenticated`.

| Función | Qué hace, en una transacción |
|---|---|
| `create_booking(actividad, día, hora, titular, pasajeros, adicionales jsonb, notas, forzar)` | 1) valida actividad activa y adicionales activos con cantidad entre 1 y pasajeros. 2) `insert ... on conflict do nothing` de la salida y `select ... for update` sobre ella. 3) suma pasajeros de reservas que ocupan. 4) si supera `activities.capacity` y `forzar` es falso, levanta `capacity_exceeded` con el detalle. 5) inserta la reserva con el precio congelado y sus adicionales. Devuelve el id. |
| `set_booking_status(reserva, estado, motivo, forzar)` | Candado sobre la salida y la reserva; valida la transición; chequea cupo cuando la transición vuelve a ocupar lugar; registra `cancelled_at`, `cancelled_by` y el motivo. |
| `register_payment(reserva, fecha, medio, cuenta, cubre, porcentaje, ruta del comprobante, notas)` | Candado sobre la reserva; rechaza si está cancelada (`booking_cancelled`), si `cubre` supera el saldo (`exceeds_balance`), si la fecha es futura en hora argentina, o si el medio y la cuenta no coinciden. Inserta. |
| `void_payment(pago, motivo)` | Rechaza si ya está anulado; marca `voided_at`, `voided_by`, `void_reason`. |
| `day_schedule(día) returns jsonb` | Une los horarios de plantilla de la temporada que contiene el día con las salidas existentes. Por horario y actividad: cupo, ocupados, id de salida si existe, y sus reservas con totales, saldo, estado efectivo y medios de pago. |
| `calendar_range(desde, hasta) returns jsonb` | Por día y actividad: pasajeros que ocupan y cantidad de reservas. Rango máximo de 62 días. |
| `revoke_user_sessions(usuario)` | Ver 7.3. Solo `service_role`. |
| `add_guide_count`, `update_guide_count`, `delete_guide_count`, `pay_guide`, `void_guide_payment`, `guide_settlement` | Guías: ver 7.11. |

Orden de candados fijo para evitar interbloqueos: salida, después reserva.

**Vista `booking_summaries`** (`security_invoker = true`): la reserva con actividad, día, hora,
`total_cents`, `covered_cents`, `collected_cents`, `balance_cents`, `deposit_cents`,
`effective_status` y `payment_status` (`unpaid`, `deposit_partial`, `deposit_covered`, `paid`).
El detalle y la búsqueda leen de acá, así las fórmulas no se repiten.

Ayudantes en el esquema `private` (no expuesto): `is_admin()`, `booking_occupies()`,
`deposit_cents()`. `authenticated` necesita `usage` sobre `private` y `execute` sobre
`is_admin()` para que las políticas se evalúen; el hilo principal lo comprueba con una consulta
como `authenticated`.

### 7.7 RLS y grants

| Tabla | `authenticated` puede | Política |
|---|---|---|
| `app_users` | `select` | La fila propia, o todas si `is_admin()` |
| `activities`, `extras`, `accounts` | `select`, `insert` y `update` por columna | `is_admin()` en `using` y `with check`. Sin `delete`: se desactivan |
| `seasons`, `schedule_slots` | lo anterior más `delete` | `is_admin()`. Borrar un horario no afecta salidas ya creadas |
| `departures`, `bookings`, `booking_extras`, `payments` | `select` | `is_admin()`. Sin escritura directa: solo por RPC |
| `guides` | `select`, `insert` y `update` por columna, incluido `user_id` | `is_admin()`. Sin `delete`: se desactivan |
| `guide_counts`, `guide_payments` | `select` | `is_admin()`. Sin escritura directa: solo por RPC |
| `storage.objects`, bucket `receipts` | `select`, `insert` | `bucket_id = 'receipts' AND is_admin()`. Sin `update` ni `delete` |

- `anon`: ningún grant, ninguna política, ningún `execute`.
- `service_role`: `select`, `insert`, `update` sobre `app_users` y `execute` sobre
  `revoke_user_sessions`. Nada más.
- `guide_lead` y `guide`: en E1 solo leen su propia fila de `app_users`. Nunca ven plata, y
  tampoco los conteos ni las liquidaciones: esas tablas son solo de `admin`.
- Las políticas usan `(select private.is_admin())` para que se evalúe una vez por consulta.

### 7.8 Comprobantes

- Bucket privado `receipts`, tope de 3 MB y tipos `image/jpeg`, `image/png`, `image/webp`,
  `application/pdf`, declarados en el bucket y repetidos en Zod.
- Ruta `payments/<uuid>.<ext>`, generada en el servidor. Sin nombre de archivo original ni datos
  de la persona.
- Orden en la action: validar → subir con el cliente de sesión → `register_payment` con la ruta.
- Se muestra con una URL firmada de **60 segundos**, pedida por una action que verifica el rol.
  La URL nunca se guarda.
- `shortcut`: si el RPC falla después de subir, queda un archivo huérfano en el bucket privado.
  Se acepta en E1 (las fallas previsibles se validan antes de subir); se revisa en la entrega 4.

### 7.9 Lo que queda preparado para las entregas 2 a 5, sin construirlo

| Entrega | Qué va a necesitar | Por qué el esquema de E1 no lo traba |
|---|---|---|
| 2: cancelar una salida | Estado y motivo en `departures` | La salida ya es una entidad con id; se agregan columnas |
| 2: egresos y devoluciones | `expenses` con `refund_of_payment_id` a `payments(id)` y `activity_id` opcional | Los pagos no se borran ni cambian de id; el par pago y devolución se une por esa FK |
| 2: el pago a un guía como egreso de sueldos | `expenses.guide_payment_id`, única, a `guide_payments(id)`, categoría sueldos | El pago al guía ya guarda fecha, medio y monto fijo. La migración de E2 crea el egreso de cada pago existente no anulado; desde ahí `pay_guide` inserta el egreso en la misma transacción y `void_guide_payment` lo anula junto |
| 2: recomendaciones y WhatsApp | Una columna de texto en `activities` | El teléfono ya se guarda normalizado |
| 3: campamentos | `schools`, `camps`, `students`; `payments.student_id` y pasar `booking_id` a opcional con "exactamente uno de los dos" | `payments` es el único libro de ingresos desde el día uno; relajar un `NOT NULL` no es destructivo |
| 4: formulario público | Reservas `pending` creadas sin sesión, reglas de cuenta por monto | El estado, la retención de 48 horas y el cálculo de cupo ya existen; `created_by` admite nulo; `anon` no tiene nada que revocar |
| 5: jefe de guías | `departure_guides (departure_id, guide_id)`, vista de la semana, políticas de lectura para `guide_lead` y `guide` | `departures` y `guides` ya existen como entidades; `guides.user_id` une a la persona con su usuario para que vea solo lo suyo. El conteo diario sigue siendo independiente de las salidas |

### 7.10 Rutas y pantallas

URLs en español, solo con ids y fechas (nunca nombres ni teléfonos).

| Ruta | Pantalla | Rebanada |
|---|---|---|
| `/ingresar` | Login | R0 |
| `/cambiar-contrasena` | Cambio obligatorio y voluntario | R0 |
| `/sin-acceso` | Rol sin pantallas | R0 |
| `/ajustes/usuarios` | Alta, restablecer, desactivar | R0 |
| `/ajustes/actividades`, `/ajustes/adicionales`, `/ajustes/temporadas`, `/ajustes/cuentas` | Configuración | R1 |
| `/` | Redirige al día de hoy en hora argentina | R2 |
| `/dia/[fecha]` | Vista del día: horarios, actividad, reservas, cupo | R2 |
| `/reservas/nueva` | Carga de reserva | R2 |
| `/reservas/[id]` | Detalle: datos, estado, pagos | R2 y R3 |
| `/ajustes/guias` | Gestión de guías: alta, edición, desactivar y reactivar | R4 |
| `/guias/conteo/[fecha]` | Conteo de bajadas del día | R4 |
| `/guias/liquidacion` | Pendiente por guía hasta una fecha, pagar, historial y anular | R4 |
| `/calendario/[mes]` | Calendario mensual | R5 |
| `/reservas` | Búsqueda paginada | R6 |

Fecha y hora se cargan con `<input type="date">` y `<input type="time">` nativos: funcionan bien
en iPad y celular, son conocidos y no agregan dependencia.

### 7.11 Guías y liquidación

**Gestión de guías.** Administración da de alta, edita y desactiva guías, con nombre y
teléfono, en `/ajustes/guias`. Es la primera pantalla de la rebanada: sin guías no hay a quién
cargarle bajadas.

- **Nunca se borra**: no hay grant de `delete`. Se desactiva con `active = false`.
- Un guía desactivado **no aparece** en el selector al cargar conteos, y `add_guide_count` lo
  rechaza igual (`guide_inactive`) aunque alguien lo mande a mano.
- **Conserva su historial**: sus conteos y pagos siguen visibles. Si quedó con bajadas
  pendientes, sigue apareciendo en la liquidación hasta que se le paguen; recién ahí deja de
  listarse.
- **El teléfono del guía es dato personal**, igual que el del cliente: nunca en logs, URLs ni
  títulos. Los logs llevan el id del guía. Las rutas de guías no llevan nombre ni teléfono.

**Modelo.** Tres tablas (7.4) y una columna: `activities.guide_rate_cents` es la tarifa por
bajada, igual para todos los guías, y se edita en la misma pantalla de actividades.

- **Conteo** (`guide_counts`): guía + día + actividad + bajadas. **No referencia `departures`**:
  es el renglón del cuaderno. Copia la tarifa vigente a `unit_rate_cents` al cargarse; cambiar
  la tarifa después no toca conteos ya cargados.
- **Decisión nueva: los conteos son renglones que se suman, sin índice único.** Si a la tarde se
  agregan dos bajadas más al mismo guía, es otro renglón. Evita el caso roto de "ya le pagué al
  mediodía y no me deja cargar lo de la tarde".
- **Decisión nueva: un conteo pendiente se puede corregir o quitar; uno pagado, no.** El conteo
  no es plata hasta que se liquida. Una vez cerrado por un pago es inmutable, y la corrección es
  anular el pago.
- **"Desde el último pago" se implementa como "todo lo no pagado".** Lo pendiente de un guía
  son sus conteos con `guide_payment_id` nulo y `work_date` menor o igual a la fecha elegida. En
  el uso normal da lo mismo que contar desde el último pago, y además no pierde un conteo que se
  cargó tarde con fecha anterior al último pago.
- **Pago** (`guide_payments`): guarda `period_to` (la fecha elegida), `paid_on`, medio y
  `amount_cents`. El monto se escribe **una vez**, calculado por la base como la suma de los
  conteos que cierra, y no se modifica nunca. Se guarda (no se deriva) porque al anular el pago
  sus conteos se reabren y el pago anulado tiene que seguir mostrando cuánto fue.
- **Anular** un pago pide motivo, marca los tres campos de anulación y deja en nulo el
  `guide_payment_id` de sus conteos: vuelven a estar pendientes. El pago no se borra.
- **`guides.user_id`: opcional y único, con pantalla en E1** (decisión de Tomás, 2026-12-01). En la gestión de guías se elige el usuario del sistema de la persona, entre los de rol `guide` o `guide_lead` sin vincular. Así en la entrega 5 "la persona que guía" ya está unida a "el usuario que ingresa".

**Fórmulas**: subtotal de un conteo = `runs × unit_rate_cents`. Pendiente de un guía = suma de
subtotales de sus conteos abiertos hasta la fecha. Solo enteros; nada se suma en TypeScript.

**RPC** (mismas reglas que 7.6: `SECURITY DEFINER`, `is_admin()` en la primera línea)

| Función | Qué hace |
|---|---|
| `add_guide_count(guía, día, actividad, bajadas)` | Rechaza guía inactivo (`guide_inactive`), actividad sin tarifa (`rate_not_set`) y fecha futura. Inserta con la tarifa congelada. |
| `update_guide_count(conteo, bajadas)` y `delete_guide_count(conteo)` | Solo si el conteo está pendiente; si no, `count_closed`. |
| `guide_settlement(hasta) returns jsonb` | Por cada guía activo o con pendiente: total pendiente, bajadas por actividad, renglones, y fecha del último pago no anulado. |
| `pay_guide(guía, hasta, fecha de pago, medio, monto esperado, notas)` | Candado sobre la fila del guía; suma los conteos abiertos hasta la fecha; si no hay, `nothing_to_pay`; si la suma no coincide con el monto que vio la pantalla, `amount_changed` (alguien cargó un conteo en el medio); inserta el pago y cierra esos conteos, todo en una transacción. |
| `void_guide_payment(pago, motivo)` | Rechaza si ya está anulado; anula y reabre sus conteos. |

El conteo de un día y el historial de pagos de un guía son lecturas simples con tope (los
últimos 50 pagos), sin RPC.

## 8. Temas transversales

- **Autorización**: RLS es la barrera; cada página y action repite el chequeo con `requireRole`.
- **Superficie anónima**: en E1 no existe. Lo único sin sesión es `/ingresar`.
- **Plata**: centavos enteros de punta a punta; `src/lib/money.ts` convierte texto a centavos y
  formatea en `es-AR`. Ninguna suma en TypeScript, salvo la vista previa del descuento.
- **Zona horaria**: "hoy" en SQL es `(now() at time zone 'America/Argentina/Buenos_Aires')::date`
  y en TypeScript sale de `src/lib/dates.ts` con `Intl`. Vercel corre en UTC: está prohibido
  derivar el día con `new Date()` sin zona.
- **Datos personales**: logs con ids, nunca nombre, teléfono ni mail, **tanto de clientes como
  de guías**. Sin datos en URLs ni en
  `<title>`. Comprobantes privados. La baja o anonimización de datos no se construye en E1.
- **Fallas previstas**: cupo excedido (aviso y confirmación), pago mayor al saldo, transición
  inválida, sesión vencida a mitad de un formulario (la action redirige a `/ingresar`), archivo
  demasiado grande o de tipo no admitido (mensaje en el campo, antes de enviar).
- **Migraciones**: cinco para el 10/12 (M1 a M5; la de guías depende solo de M2), solo aditivas, una por rebanada, escritas por
  el hilo principal. Tipos generados en `src/lib/database.types.ts` después de cada una.
- **Caché**: sin `use cache`; `refresh()` después de cada mutación.

## 9. Rebanadas y calendario

Todo lo de esta tabla hasta la demo es **compromiso del 10/12**, por decisión de Tomás.

| Rebanada | Qué se puede mostrar | Días |
|---|---|---|
| **R0 Acceso** | Ingresar, crear un usuario con contraseña temporal, cambio obligatorio, restablecer | 1 y 2/12 |
| **R1 Ajustes** | Actividades con precio, cupo y tarifa de guía; adicionales; temporada con horarios; cuentas | 3/12 |
| **R2 Reservas y día** | Cargar una reserva, verla en el día, aviso de cupo, cancelar, marcar realizada | 4 y 5/12 |
| **R3 Pagos** | Registrar pago con descuento en vivo y comprobante, ver saldo y seña, anular | 6 y 7/12 |
| **R4 Guías** | Alta, edición y desactivación de guías; conteo de bajadas del día, liquidación hasta una fecha, pagar y anular | 8/12 |
| **R5 Calendario** | Vista mensual con ocupación por actividad | 9/12 |
| Demo | Proyecto en la nube con datos ficticios, repaso | 9/12 |
| **R6 Uso real** | Editar y mover una reserva, búsqueda, adjuntar comprobante después, pantalla de desactivar usuario, producción en planes pagos | 11 al 16/12, después de la demo |

- **R4 es independiente de R2 y R3**: su migración depende solo de la de ajustes y no comparte
  archivos con reservas ni pagos. Si R3 se alarga, R4 puede correr al mismo tiempo.
- **R5 es solo frontend**: el RPC y el controller del calendario se entregan en R2.
- La dirección visual (T1) corre el 1/12 en paralelo con R0 de backend y es lo único que puede
  frenar todo el frontend: tiene que cerrarse el primer día.
- No queda ningún día de colchón. Si algo se atrasa, lo que se recupera más barato es el
  historial de pagos a guías y el detalle por día de la liquidación; la gestión de guías no se
  recorta, porque el conteo depende de ella.

## 10. Preguntas abiertas

### Para Tomás

1. *(Resuelta: todo el alcance, calendario y guías incluidos, va para el 10/12.)*
2. ¿Entran en R6 **mover una reserva de salida** y **editar pasajeros y adicionales**, aunque no
   figuren en la tabla de entregas?
3. ¿Un solo rol `admin` para toda la oficina, donde cualquiera crea usuarios y cambia precios, o
   hace falta separar a quien administra usuarios y ajustes?
4. ¿Aprobás la convención `*.schema.ts` importable desde las vistas (pushback 4)?
5. ¿Aprobás no paginar las listas de configuración (pushback 5)?
6. `cacheComponents`: ¿lo dejaste prendido a propósito? Propongo mantenerlo y apagarlo si traba.
7. ¿La contraseña temporal la genera el sistema (recomendado) o la escribe el administrador?
8. ¿La demo del 10/12 corre en planes gratis con datos ficticios, o ya se contratan Supabase Pro
   y Vercel Pro con el anticipo?
9. ¿La carga interna puede crear reservas "por verificar" que guardan el lugar 48 horas sin
   seña? Recomiendo que no en E1.
10. Comprobantes de hasta 3 MB en E1: ¿alcanza?
11. Guías: ¿está bien que un conteo **pendiente** se pueda corregir o quitar, y que uno ya
    pagado solo se corrija anulando el pago?
12. Guías: "desde el último pago" queda implementado como "todo lo no pagado hasta la fecha
    elegida", que además incluye conteos cargados tarde. ¿De acuerdo?
13. ~~Guías: ¿`guides.user_id` ahora o en E5?~~ Resuelto: ahora, con pantalla.

### Para la clienta (se pueden reenviar tal cual)

1. Lista de actividades con precio por persona y cupo por salida, adicionales con precio, fechas
   de la temporada de verano y horarios de cada actividad. *(Ya estaba pendiente.)*
2. ¿Los horarios de verano son los mismos todos los días de la semana, o cambian algún día?
3. ¿El cupo de una actividad es el mismo en todos los horarios?
4. ¿Hay precio distinto para menores, o por temporada? Hoy el sistema prevé un precio por actividad.
5. Los adicionales (transporte, almuerzo, termas), ¿los toma todo el grupo de la reserva o puede
   ser que solo algunos pasajeros?
6. Cuando pagan con tarjeta, ¿necesitan anotar a qué cuenta entra, como con las transferencias?
7. Lista de cuentas (alias o CBU y un nombre para reconocerlas) que hoy usan para cobrar.
8. ¿Les sirve poder guardar un lugar por 48 horas a alguien que todavía no señó, y que se libere solo?
9. ¿Quiénes van a usar el sistema desde el día uno? Nombre y mail de cada uno.
10. ¿Alcanza con los datos del titular (nombre, teléfono, mail) y la cantidad de pasajeros?
    *(Ya estaba pendiente.)*
11. Lista de guías y cuánto se le paga al guía por bajada en cada actividad.
12. ¿La tarifa por bajada es la misma para todos los guías de una actividad? ¿Hay actividades
    que se pagan de otra forma (por día, por salida, un fijo)?
13. Cuando un guía acompaña pero no baja (apoyo, seguridad, chofer), ¿cobra algo que haya que anotar?
14. Al pagarle a un guía por transferencia, ¿necesitan anotar desde qué cuenta salió?
