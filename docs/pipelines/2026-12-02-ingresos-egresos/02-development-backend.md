# 02 · Desarrollo backend: balance (T3)

Fecha: 2026-12-02. Carril `backend`. Sin tests, sin migraciones, sin tocar `src/views`, `src/app/(panel)`,
`supabase/` ni `database.types.ts`. `pnpm typecheck` y `pnpm lint` limpios.

## Archivos

Nuevos: `src/models/finance.schema.ts`, `src/models/finance.model.ts`, `src/controllers/finance.controller.ts`,
`src/controllers/finance.actions.ts`, `src/lib/period.ts`, `src/lib/csv.ts`,
`src/app/api/balance/ingresos/route.ts`, `src/app/api/balance/egresos/route.ts`.
Editados (solo agregar): `src/models/types.ts` (bloque "Balance" al final), `src/lib/errors.ts`
(`expense_already_voided`; `future_date` ya existía).

## Contratos

### Tipos (`src/models/types.ts`)
`ExpenseCategory`, `Period` (`from`, `to`), `FinanceBucket`, `FinanceSummary`, `IncomeEntry`, `IncomeList`,
`ExpenseEntry`, `ExpenseList`. Forma exacta de 01-tasks.md; las claves son las del jsonb de las RPC.

### Esquemas (`src/models/finance.schema.ts`, sin server-only)
`EXPENSE_CATEGORIES`, `EXPENSE_CATEGORY_LABELS` (`Record<ExpenseCategory, string>`), `expenseSchema`,
`voidExpenseSchema`, `ExpenseInput`, `VoidExpenseInput`. Campos de `ExpenseInput`: `spentOn`, `category`,
`amount`, `detail`, `activityId` (`""` o 0 = general, sale como `null`). Los errores de campo vienen con
esas mismas claves; el de "Otros" sin detalle cae en `detail`; el de motivo en `reason`.

### Modelo (`finance.model.ts`)
`financeSummary(period)`, `incomeList({ period, activityId, method, limit, offset })`,
`expenseList({ period, category, activityId, limit, offset })`, `addExpense(values) → id`,
`voidExpense(id, reason)`. Una por RPC; los errores suben tal cual.

### Controller (`finance.controller.ts`, todas con `requireRole("admin")`)
Reciben los searchParams ya resueltos (`BalanceQuery`). Parámetros de la dirección: `desde`, `hasta`,
`actividad` (id; en egresos `0` = generales), `medio` (`transfer|cash|card`), `categoria`, `pagina`.
- `getBalance(q)` → `{ period, today, presets, summary, activities: {id,name}[] (activas) }`
- `getIncome(q)` → `{ period, today, presets, filters: { activityId: number|null, method: PaymentMethod|null, page }, list: IncomeList, pageCount, activities: {id,name}[] (todas) }`
- `getExpenses(q)` → `{ period, today, presets, filters: { category: ExpenseCategory|null, activityId: number|null (0 = general), page }, list: ExpenseList, pageCount, activities: {id,name}[] (activas) }`
- `incomeCsv(q)`, `expensesCsv(q)` → `{ filename, body }`.
`presets` es `PeriodPreset[]` (`label`, `from`, `to`). `filters.page` es la efectiva (si piden una más allá de
la última, vuelve la última, con una segunda lectura solo en ese caso).

### Actions (`finance.actions.ts`)
- `addExpense(input: ExpenseInput): Promise<ActionResult<{ id: number }>>`
- `voidExpense(id: number, input: VoidExpenseInput): Promise<ActionResult>`
`future_date` vuelve con `fieldErrors.spentOn`. `expense_already_voided` vuelve como `message` + `code`.

### `src/lib/period.ts`
`resolvePeriod(desde?, hasta?) → Period` y `periodPresets(seasons, today?) → PeriodPreset[]`.

### `src/lib/csv.ts`
`toCsv(headers, rows)`, `csvMoney(cents)`, `csvDate(date)`, `csvResponse({ filename, body })`.

### URLs del CSV
`GET /api/balance/ingresos` y `GET /api/balance/egresos`, con los mismos parámetros que la página
correspondiente (`/balance/ingresos`, `/balance/egresos`); la página puede armar el enlace copiando su query.

## Reglas de negocio (por tarea)
- T3 / período: válido si `desde` y `hasta` son fechas de calendario, `desde <= hasta` y a lo sumo 731 días;
  si no, del 1 del mes a hoy (hora argentina). Atajos: Este mes (1 → hoy), Mes pasado, temporada en curso
  (startsOn → hoy) o la última terminada (startsOn → endsOn), Este año (1 de enero → hoy).
- T3 / filtros y página inválidos se ignoran, nunca error.
- T3 / CSV: mismos filtros que la tabla, sin paginar, sin anulados; BOM, `;`, CRLF, todo entre comillas, `'`
  delante de `= + - @ \t \r`; plata `12500,50` por aritmética entera; fecha `dd/mm/aaaa`. Nombre de archivo:
  `ingresos-<desde>-a-<hasta>.csv`, sin filtros ni datos de personas. Sin teléfono ni mail.
- T3 / ninguna suma de plata en TypeScript; `pageCount` es la única cuenta.
- T3 / solo admin en cada función, action y Route Handler (los handlers lo heredan de `requireRole` del
  controller; sin sesión redirige a ingresar). `failure` lleva solo `action`, `actorId`, `expenseId`.

## Decisiones y desvíos
- `today` va en las tres lecturas (el contrato lo pedía solo en `getBalance`): lo usa el formulario de egreso
  desde Egresos y es gratis.
- `getExpenses.activities` son las activas (como pide el contrato). Borde conocido: llegar a Egresos con
  `actividad=<id de una actividad desactivada>` filtra bien pero el selector de filtro no tiene esa opción.
  Si molesta, la vista puede ofrecerla o el controller devolver todas con `active`.
- `csvMoney` de un negativo llevaría `'` por el guardado de fórmulas; no ocurre (montos siempre positivos).
- No se valida que el id de actividad del filtro exista: un id inexistente da una lista vacía.
- Los Route Handlers no capturan errores: una RPC que falla da 500 de Next sin detalle (no hay datos de
  personas en esos errores) y `requireRole` redirige sin sesión.
- Sin cambios de esquema pedidos.

## Verificado a mano (dev :3100, sesión admin del seed)
`GET /api/balance/ingresos` y `/egresos` con período y filtros: 200, BOM, `;`, CRLF, `Content-Disposition`,
`Cache-Control: no-store`; parámetros basura caen al mes en curso; sin sesión 307 a `/ingresar`; sueldos de guía
salen una línea por actividad. El guardado de fórmulas y `csvMoney` se probaron con la función suelta. Las
lecturas del controller para páginas no se ejercitaron (todavía no hay páginas); sí por los CSV, que usan las
mismas RPC y el mismo normalizado.
