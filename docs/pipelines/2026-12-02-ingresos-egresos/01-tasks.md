# 01 · Tareas: balance (ingresos, egresos y rentabilidad)

Ver `00-plan.md`. Nadie escribe tests. Verificación de cada tarea: `pnpm typecheck` y `pnpm lint` (el
repo usa **pnpm**, nunca npm). Los agentes de desarrollo no escriben migraciones ni tocan
`src/lib/database.types.ts`.

Orden: **T1 (migración) ∥ T2 (diseño) → T3 (backend) ∥ T4 (frontend)**.

Antes de arrancar T3 y T4: que esté commiteado lo que hoy está abierto de la entrega 1
(`settlement_by_day` y `src/models/types.ts`). Este pipeline agrega al final de `types.ts` y de
`errors.ts`; con trabajo sin commitear en esos archivos, se pisan.

Recomendación del plan (4.1): T2 ahora; T1, T3 y T4 después del 2026-12-10.

---

## T1 · Migración `expenses_and_balance` (carril `schema`, **hilo principal**)

Skills: `supabase:supabase`, `supabase:supabase-postgres-best-practices`.
Archivo: migración nueva con `supabase migration new expenses_and_balance`, posterior a
`settlement_by_day`. Después `supabase db advisors` y `pnpm db:types`.

Contenido: el SQL de `00-plan.md` sección 6, completo:

1. Tabla `public.expenses` con sus CHECK, RLS de lectura para admin, `grant select` y dos índices.
2. Índices `payments_paid_on_idx` y `guide_payments_paid_on_idx`.
3. Vistas `private.income_entries` y `private.expense_entries` (`security_invoker`, **sin grants**).
4. Funciones `add_expense`, `void_expense`, `finance_summary`, `income_list`, `expense_list`, cada una con
   `revoke` de `public, anon` y `grant` a `authenticated`.

Solo aditiva: no modifica tablas ni funciones existentes, no mueve datos.

Aceptación, probada a mano en local antes de commitear:

| Caso | Resultado |
|---|---|
| `add_expense` con fecha de mañana (hora argentina) | `future_date` |
| `add_expense` categoría `otros` sin detalle, o con solo espacios | Falla el CHECK; no se inserta |
| `add_expense` monto 0, o categoría fuera de la lista | Falla el CHECK |
| `add_expense` válido sin actividad | Fila con `activity_id` null, `created_by` = quien llamó |
| `void_expense` dos veces | La segunda: `expense_already_voided` |
| `update` o `delete` directo sobre `expenses` con sesión de admin | Sin permiso |
| Cualquier función con rol no admin; con `anon` | `not_authorized` / sin permiso de `execute` |
| `select` a `private.income_entries` por la API | No accesible |
| Pago de $ 10.000 cubiertos con 10% de descuento | Ingreso de $ 9.000 en `paid_on`, en la actividad de la salida de su reserva |
| Reserva con adicionales | Todo lo cobrado va a la actividad de la reserva |
| Pago de una reserva después cancelada | Sigue contando como ingreso |
| Pago anulado | Aparece en `income_list` con `voided` true; no suma en `collectedCents` ni en `finance_summary` |
| Pago a guía vigente que cierra rafting y cabalgata | Dos renglones `sueldos` en `expense_list`, uno por actividad, que suman el `amount_cents` del pago |
| Para todo pago a guía vigente | Suma de sus renglones en `private.expense_entries` = `amount_cents` |
| Anular ese pago a guía | Un solo renglón, `voided` true, sin actividad, con el motivo; deja de sumar |
| Bajadas pendientes dentro del período | Suman en `pendingGuideCents`, no en `expenseCents` |
| `finance_summary` | `incomeCents − expenseCents = resultCents`; la suma de `byActivity` (con la fila de `activityId` null) da los totales; la suma de `series` da los totales; la suma de `byCategory` da `expenseCents` |
| Período sin ingresos | `marginPercent` null; `series` con todos los tramos en 0 |
| Rango de 31 días / 90 días / 365 días | `bucket` `day` / `week` / `month`; las semanas arrancan en lunes |
| `p_to < p_from`, o más de 731 días | `invalid_range` |
| `income_list` con `p_limit` 50, `p_offset` 50 | Segunda página; `rows` y `collectedCents` son los del filtro entero |
| `income_list` con `p_limit` null | Todos los renglones |
| `expense_list` con `p_activity_id` 0 | Solo los generales |
| `expense_list` filtrada por una actividad | `amountCents` = `expenseCents` de esa actividad en `finance_summary` del mismo período |

No hacer: tocar `pay_guide`, `void_guide_payment`, `register_payment`, `void_payment` ni ninguna tabla
existente; agregar `refund_of_payment_id`, `camp_id` o `guide_payment_id` a `expenses`; mover las vistas
a `public`.

---

## T2 · Diseño de las pantallas (carril `shared`, **hilo principal** con `impeccable`)

Skills: `impeccable` (`shape`).
No depende de T1. Sin código de aplicación.

**Archivos propios**: `.impeccable/surfaces/src-app-panel-balance-page-tsx.md` (nuevo) y las secciones de
`DESIGN.md` que haga falta ampliar.

Qué tiene que resolver, sobre la estructura de `00-plan.md` 7.1:

- La cuarta entrada del menú ("Balance"): lateral y barra inferior de celular, que hoy `DESIGN.md`
  describe con tres.
- Cómo se presenta el resultado del período **sin** volver a la banda de cifras sueltas ni al tablero,
  que fueron rechazados.
- **La dona de egresos por categoría** según `docs/ui inspo/gastos-por-categoria.png` y el plan 5.9,
  llevada a modo claro y plano: grosor, separación, ícono y monto sobre el segmento, el centro, el
  apagado a gris, y cómo se ve elegida una categoría en la lista. La dona de ingresos por actividad al
  lado, con los tonos `-dot` de actividad.
- **Los ocho colores de categoría** (tokens `--category-*`) y sus íconos, con las restricciones de 5.9:
  ni naranja, ni rojo, ni verde, ni los pasteles de actividad; 4,5:1 de la tinta sobre cada color.
  Reescribir The Two Families Rule de `DESIGN.md` como tres familias.
- El gráfico de ingresos contra egresos en el tiempo con el resultado (ingresos y egresos son plata).
  Tokens `--chart-*` si hacen falta.
- La tabla de plata en escritorio y su versión apilada en celular; el paginador; el control de período
  con atajos; la categoría de egreso como ícono + color en tabla, lista y formulario.
- Estados: vacío, cargando, sin ingresos, resultado negativo, anulado.

Aceptación: el brief existe, respeta 16 px de piso de texto y 44 px de toque, un solo botón naranja por
pantalla, y `DESIGN.md` queda coherente con la cuarta entrada del menú.

---

## T3 · Backend (carril `backend`, `senior-backend-engineer`)

Skills: `supabase:supabase`, `ponytail`.
Depende de: T1 (tipos regenerados).

**Archivos propios**: `src/models/finance.schema.ts`, `src/models/finance.model.ts`,
`src/models/types.ts` (solo agregar al final), `src/controllers/finance.controller.ts`,
`src/controllers/finance.actions.ts`, `src/lib/period.ts`, `src/lib/csv.ts`, `src/lib/errors.ts` (solo
agregar un código), `src/app/api/balance/ingresos/route.ts`, `src/app/api/balance/egresos/route.ts`.
**No tocar**: `src/views/**`, `src/app/(panel)/**`, `src/components/**`, `supabase/**`,
`src/lib/database.types.ts`, `package.json`, ni los modelos y controllers de pagos y de guías.

### Contratos (descritos, no código)

`src/models/types.ts`, tipos nuevos (camelCase, plata en centavos, fechas `YYYY-MM-DD`):

- `ExpenseCategory`: las ocho categorías, con los mismos textos que el CHECK.
- `FinanceSummary`: `from`, `to`, `bucket` (`"day" | "week" | "month"`), `incomeCents`, `expenseCents`,
  `resultCents`, `marginPercent` (`number | null`), `pendingGuideCents`, `byActivity[]` (`activityId` y
  `activityName` en null para "General", `incomeCents`, `expenseCents`, `resultCents`, `marginPercent`),
  `byCategory[]` (`category`, `amountCents`), `series[]` (`start`, `incomeCents`, `expenseCents`,
  `resultCents`).
- `IncomeEntry`: `paymentId`, `date`, `activityId`, `activityName`, `bookingId`, `holderName`, `method`
  (`PaymentMethod`), `accountLabel`, `discountPercent`, `collectedCents`, `voided`, `voidReason`.
- `IncomeList`: `rows`, `collectedCents`, `items: IncomeEntry[]`.
- `ExpenseEntry`: `source` (`"expense" | "guide_payment"`), `sourceId`, `date`, `category`, `detail`,
  `guideName`, `activityId`, `activityName`, `amountCents`, `voided`, `voidReason`, `createdByName`.
- `ExpenseList`: `rows`, `amountCents`, `items: ExpenseEntry[]`.
- `Period`: `from`, `to`.

`src/models/finance.schema.ts` (sin `server-only`: lo importa el formulario):

- `EXPENSE_CATEGORIES` y `EXPENSE_CATEGORY_LABELS` (Sueldos, Termas, Comida, Alquiler, Transporte, Nafta,
  Servicios, Otros), como `PAYMENT_METHOD_LABELS` en pagos.
- `expenseSchema`, con los helpers de `fields.schema.ts` y un mensaje por regla:
  - `spentOn`: `pastOrTodayDate("Elegí el día del gasto.", "La fecha del gasto no puede ser posterior a hoy.")`.
  - `category`: enum, "Elegí la categoría del gasto.".
  - `amount`: `positiveMoney("Ingresá el monto del gasto.")`.
  - `detail`: `optionalText(300)`; si la categoría es `otros` y queda vacío, error en `detail`: "Contá en
    pocas palabras qué fue: con «Otros» hace falta el detalle.".
  - `activityId`: número entero no negativo, "Elegí la actividad de la lista."; 0 o vacío = general, sale
    como `null` (mismo patrón que `accountId` en `paymentSchema`).
- `voidExpenseSchema`: `{ reason }` con el `reason` de `fields.schema.ts`.
- Tipos `ExpenseInput` y `VoidExpenseInput` (`z.input`).

`src/models/finance.model.ts` (`server-only`), cinco funciones, una por RPC, los errores suben tal cual:

- `financeSummary(period)` → `FinanceSummary`.
- `incomeList({ period, activityId, method, limit, offset })` → `IncomeList` (`limit` null = todo).
- `expenseList({ period, category, activityId, limit, offset })` → `ExpenseList` (`activityId` 0 = general).
- `addExpense(values)` → id. `voidExpense(id, reason)` → void.

`src/lib/period.ts` (puro, sin acceso a datos):

- Resolver el período desde `desde` / `hasta` crudos: válido si las dos son fechas de calendario,
  `desde <= hasta` y el rango no pasa de 731 días; si no, el mes en curso (del 1 a hoy, con
  `todayInArgentina()`).
- Armar los atajos (`label`, `from`, `to`): "Este mes", "Mes pasado", la temporada que contiene a hoy o
  la última terminada (recibe las temporadas; usa `seasonTitle` de `src/lib/seasons.ts`), "Este año".
  Reusar `addMonths` y `addDays` de `src/lib/dates.ts`.

`src/lib/csv.ts` (puro): una función que recibe encabezados y filas de texto y devuelve el archivo según
`00-plan.md` 5.7: BOM, `;`, CRLF, todo entre comillas con comillas dobladas, y `'` adelante de los textos
que empiecen con `=`, `+`, `-`, `@`, tabulación o retorno. Más el formato de plata para CSV (centavos →
`12500,50`, con aritmética entera) y de fecha (`dd/mm/aaaa`). Sin dependencia nueva.

`src/controllers/finance.controller.ts` (`server-only`). Todas reciben los `searchParams` crudos y
empiezan con `requireRole("admin")`. Tamaño de página: 50.

- `getBalance(query)` → `period`, `today`, `presets`, `summary`, y `activities` activas (`id`, `name`)
  para el formulario de egreso.
- `getIncome(query)` → `period`, `presets`, `filters` normalizados (`activityId | null`, `method | null`,
  `page`), `list`, `pageCount`, y `activities` (todas, para el filtro).
- `getExpenses(query)` → lo mismo con `category | null` y `activityId` (`null` todas, `0` general), más
  `activities` activas para el formulario.
- `incomeCsv(query)` y `expensesCsv(query)` → `filename` y `body`. Mismos filtros que la tabla, sin
  paginar, **sin los anulados**. Columnas:
  - Ingresos: Fecha; Actividad; Titular; Reserva; Medio; Cuenta; Descuento %; Cobrado.
  - Egresos: Fecha; Categoría; Detalle (en sueldos de guías, "Pago a guía: Nombre"); Actividad
    ("General" si no tiene); Monto.
- Filtro o página inválidos en la dirección: se ignoran (sin filtro, página 1; una página mayor a la
  última muestra la última). Nunca un error.
- El controller no suma plata: junta y normaliza. `pageCount` es la única cuenta.

`src/controllers/finance.actions.ts` (`"use server"`, solo funciones async):

- `addExpense(input: ExpenseInput): Promise<ActionResult<{ id: number }>>`: `requireRole("admin")`,
  `safeParse` → `invalidInput`, modelo, `refresh()`. `future_date` vuelve como error del campo `spentOn`.
- `voidExpense(id: number, input: VoidExpenseInput): Promise<ActionResult>`: valida el id y el motivo,
  modelo, `refresh()`.
- Contexto de `failure`: solo `action`, `actorId`, `expenseId`.

`src/lib/errors.ts`: un código nuevo, `expense_already_voided` ("Ese egreso ya estaba anulado.").

Route Handlers (`GET`), finos: llaman a `incomeCsv` / `expensesCsv` con los parámetros de la URL y
responden con `Content-Type: text/csv; charset=utf-8`, `Content-Disposition: attachment` con el
`filename`, y `Cache-Control: no-store`. No importan `@supabase/*`. Leer antes
`node_modules/next/dist/docs/01-app/01-getting-started/15-route-handlers.md`.

### Aceptación

- Solo admin en cada función del controller, cada action y cada Route Handler.
- Ninguna suma de plata en TypeScript.
- El CSV abre en Excel en español con acentos bien, columnas separadas, fechas como fecha y montos
  sumables; la suma de la columna de plata da el total que muestra la pantalla con el mismo filtro.
- Un detalle que empieza con `=` sale como texto.
- El nombre del archivo y la URL no llevan datos de personas.
- `pnpm typecheck` y `pnpm lint` limpios en sus archivos.

No hacer: tests, migraciones, editar egresos, paginación por cursor, filtros que el plan no lista,
copiar pagos a guías a `expenses`, tocar las actions de pagos o de guías, agregar dependencias.

---

## T4 · Frontend (carril `frontend`, `frontend-react-craftsman`)

Skills: `impeccable` (sigue el brief de T2 y `DESIGN.md`; no rediseña), `ponytail`.
Depende de: T2 (brief) y de los contratos de T3 (puede arrancar en paralelo con T3).

**Archivos propios**: `src/app/(panel)/balance/**` (páginas, `loading.tsx`, `error.tsx`),
`src/views/balance/**`, `src/views/shared/segmented-nav.tsx` (nuevo),
`src/views/shared/void-dialog.tsx` (nuevo), `src/views/guides/guides-nav.tsx` y
`src/views/guides/void-payment-dialog.tsx` (pasan a usar lo extraído), `src/views/panel/nav-links.tsx`,
`src/components/ui/chart.tsx`, `package.json` y `pnpm-lock.yaml` (solo por el chart), `src/app/globals.css`
(solo los tokens `--category-*` y `--chart-*` que defina T2).
**No tocar**: `src/models/**`, `src/controllers/**`, `src/lib/**`, `src/app/api/**`, `supabase/**`,
`src/views/payments/**`, el resto de `src/views/shared/**`.

### Qué construir (plan 7.1)

Antes que nada: `pnpm dlx shadcn@latest add chart` y leer la documentación vigente del chart para el
registro `base-nova` (ui.shadcn.com/docs/components/base/chart). Context7 no estuvo disponible al
planear: la API no está verificada. Revisar qué versión de `recharts` instala y si con React 19 pide el
override de `react-is`; si pide, va en `package.json` con pnpm.

**Primero, una prueba de la dona** (plan 5.9), antes de construir el resto: con el `Pie` de Recharts
dentro de `ChartContainer`, confirmar `innerRadius` / `outerRadius`, `cornerRadius`, `paddingAngle` y
`minAngle` en la versión instalada, y que una categoría chica se vea como un círculo y no como una raya.
Si no se logra, **parar y avisar**: la alternativa (SVG a mano con `stroke-linecap="round"`) se aparta
de `CLAUDE.md` y la decide Tomás. No sumar otra librería de gráficos.

Extracciones (DRY, sin cambiar lo que hoy se ve en Guías):

- `segmented-nav.tsx`: el control de `GuidesNav` con los ítems y la etiqueta accesible por props.
  `GuidesNav` queda como un uso de ese componente.
- `void-dialog.tsx`: el botón + diálogo de motivo de `void-payment-dialog.tsx`, con la action, los textos
  y el aviso de éxito por props. `VoidPaymentButton` de guías queda como un uso. El de
  `views/payments/payment-list.tsx` no se toca.

Páginas (`src/app/(panel)/balance/`), finas: `requireRole("admin")`, llaman a `getBalance` /
`getIncome` / `getExpenses` con `searchParams` y renderizan la vista. `metadata.title` sin datos de nadie.

Vistas (`src/views/balance/`, Server Components salvo donde haga falta estado):

- Marco común: `PageHeader` "Balance", el control de segmentos (los enlaces conservan `desde` / `hasta`)
  y el control de período: los atajos como enlaces (el vigente marcado en tinta) y un formulario GET con
  dos `DateField` y "Ver", como `until-form.tsx`.
- **Resultados**: los cinco bloques de 7.1 en ese orden, con los valores de `summary` tal cual llegan.
  Gráficos como componentes cliente; ejes y textos de plata con `formatMoney`; alternativa en texto.
  `EmptyState` cuando no hay movimientos.
- **Dona** (un solo componente cliente, usado dos veces): recibe segmentos (`key`, nombre, monto, color,
  ícono, enlace) y el total. Con `byCategory` + `expenseCents` es la de egresos; con `byActivity`
  (`incomeCents`) + `incomeCents`, la de ingresos. El centro muestra el total, o el nombre y el monto de
  la elegida. Elegir = pasar el mouse, tocar el segmento, o enfocar / tocar su renglón de la lista;
  tocar de nuevo o afuera vuelve al total. Las demás se apagan a gris. El monto sobre el segmento solo
  si entra a 16 px. La lista al lado (debajo en celular) es de botones con `aria-pressed`, con ícono,
  nombre, monto y el enlace a la tabla filtrada; en egresos están las ocho categorías, las de $ 0 al
  final en gris. La dona lleva `role="img"` y una frase resumen. Respeta "reducir movimiento".
- **Categoría**: una sola tabla ícono + token de color por categoría en `src/views/balance/` (como
  `activityTone` en `activity-pill.tsx`), usada por la dona, la lista, la tabla de egresos y el selector
  del formulario. Las etiquetas salen de `EXPENSE_CATEGORY_LABELS`.
- **Ingresos** y **Egresos**: filtros en formulario GET, resumen del servidor, tabla con
  `src/components/ui/table.tsx` en escritorio y renglones apilados en celular, anulados tachados con
  motivo, paginador de enlaces, y "Descargar CSV" como enlace a `/api/balance/ingresos` o
  `/api/balance/egresos` con los mismos parámetros de la página.
- **Cargar egreso**: `FormDialog` + `DialogForm` + `useActionForm` con `expenseSchema` y `addExpense`.
  Campos y ayuda de "Sueldos" según 7.1. Al guardar: `toast.success` y cerrar.
- **Anular egreso**: `void-dialog.tsx` con `voidExpense`, solo en renglones `source === "expense"` no
  anulados. Los de `guide_payment` muestran el enlace a Liquidación.
- `nav-links.tsx`: cuarta entrada "Balance" → `/balance`, con ícono y palabra.

### Aceptación

- Entrar a Balance muestra el resultado del mes en curso sin tocar nada.
- Cambiar el período lo cambia en las tres pestañas; la dirección se puede compartir y recargar.
- Cada cifra por actividad o categoría lleva a una tabla cuyo total coincide con esa cifra.
- Cargar un egreso son un diálogo y un envío; aparece en la tabla y mueve el resultado.
- Anular pide motivo; el renglón queda tachado con el motivo y deja de sumar.
- Un pago a guía no ofrece "Anular" en Egresos.
- Ganancia y pérdida se distinguen con palabra, no solo con color; los gráficos tienen lectura en texto.
- La dona se puede recorrer entera con teclado y con el dedo, sin mouse: cada categoría se elige desde
  su renglón, y todos los montos se leen en la lista sin elegir nada.
- El centro de la dona y los montos de la lista son valores de `summary`; ninguno se suma en el cliente.
- Ningún color de categoría es el naranja de acción, el rojo o verde de plata, ni un pastel de actividad.
- En 360 px no hay scroll horizontal de página; texto de 16 px o más; zonas de toque de 44 px.
- Un solo botón naranja por pantalla. Sin mosaicos de KPI ni banda de cifras.
- Los errores de cada campo van debajo del campo, con `aria-describedby` y `aria-invalid`.
- Ninguna vista importa `@/models/*.model` ni `@supabase/*`; ninguna suma plata.
- Guías se ve y funciona igual que antes de las extracciones.
- `pnpm typecheck` y `pnpm lint` limpios una vez que T3 terminó.

No hacer: tests, editar egresos, comparar períodos, exportar a otro formato, armar el CSV en el
navegador, selector de fecha nativo, modo oscuro, otra librería de gráficos, un tercer diálogo de
anular, guardar el período en `localStorage`.
