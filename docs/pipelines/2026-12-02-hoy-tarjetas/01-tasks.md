# 01 — Tareas: tarjetas de Hoy

Plan: `00-plan.md`. Ninguna tarea escribe tests. Verificación: `pnpm typecheck` y `pnpm lint`. T2 y T3 corren en paralelo
contra el contrato de abajo; el typecheck cierra recién con las dos.

## Contrato compartido

- `FinanceSummary.series[]` suma `incomeBy: { activityId: number; cents: number }[]` y `expenseBy: { category: ExpenseCategory; cents: number }[]` (siempre arreglos, solo `cents > 0`) y `pendingGuideCents: number` (0 si no hay).
- `FinanceSummary` suma `pendingGuidePercent: number | null` (ya con tope; ver plan).
- `TodayFinance = { month: FinanceSummary; byDay: FinanceSummary; byWeek: FinanceSummary }`, exportado de `src/models/types.ts`.
- `getDay(date)` devuelve `{ schedule: DaySchedule; todayFinance: TodayFinance | null }` (`null` si la fecha no es hoy).

## T1 — Migración: desglose por tramo en `finance_summary`

- **Carril**: `schema`. **La escribe el hilo principal**, no los agentes.
- **Archivos**: una migración nueva en `supabase/migrations/`. No tocar las existentes.
- **Qué**: `create or replace` de `public.finance_summary(date, date)` con la forma de "Forma de la RPC" del plan.
- **Aceptación**:
  - Las claves actuales de la respuesta no cambian de nombre, tipo ni valor (Balance sigue igual).
  - Por tramo: Σ `incomeBy.cents` = `incomeCents`, Σ `expenseBy.cents` = `expenseCents`; tramo vacío da `[]`.
  - Solo movimientos vigentes; un pago o egreso anulado no aparece en ningún desglose.
  - El pago a un guía aparece como `sueldos`.
  - Σ `series[].pendingGuideCents` = `pendingGuideCents` de arriba; lo por pagar no entra en `expenseCents`, `resultCents` ni `expenseBy`.
  - `pendingGuidePercent`: `null` sin ingresos; nunca mayor que `greatest(marginPercent, 0)`; 0 en pérdida.
  - Sigue con `is_admin()`, `security definer`, `search_path = ''`; `anon` no la ejecuta.
- **Skill**: `supabase:supabase-postgres-best-practices`.
- **No hacer**: RPC nueva, tabla, índice, ni tocar `day_schedule`.

## T2 — Backend: ventanas y `getDay`

- **Carril**: `backend` (senior-backend-engineer). **Depende de**: T1 para probar en local; el código se escribe contra el contrato.
- **Archivos propios**: `src/models/types.ts`, `src/lib/period.ts`, `src/controllers/schedule.controller.ts`.
- **No tocar**: `src/views/**`, `src/app/**`, `supabase/**`, `src/models/finance.model.ts` (no hace falta).
- **Qué**:
  - Tipos del contrato en `types.ts`.
  - En `period.ts`, una función pura que, dado hoy (por defecto `todayInArgentina()`), devuelve los períodos `byDay` (hoy − 29 a hoy) y `byWeek` (lunes de hace 11 semanas a hoy). El lunes sale de `weekDates` de `src/lib/calendar-grid.ts`; no escribir otra cuenta de lunes.
  - `getDay`: si es hoy, las tres `financeSummary` en paralelo junto con `fetchDay`; si no, `todayFinance: null` sin llamar a finanzas.
- **Aceptación**:
  - `requireRole("admin")` sigue siendo lo primero; fecha inválida sigue en `notFound()`.
  - `byDay` devuelve 30 tramos de día y `byWeek` 12 de semana, el primero empezando en lunes, cualquier día de la semana que sea hoy. Probar a mano con hoy en lunes y en domingo.
  - "Hoy" y las ventanas en hora argentina (`todayInArgentina`), nunca `new Date()` suelto.
  - Ninguna suma, resta ni redondeo de plata en TypeScript.
  - Un día que no es hoy no hace ninguna llamada a `finance_summary`.
- **No hacer**: cuarta llamada para la variación (pregunta abierta 1), mapear o achicar `FinanceSummary`, `try/catch` que esconda un error de la RPC, cache.
- **Skills**: `ponytail:ponytail`.

## T3 — Frontend: tarjetas y gráfico

- **Carril**: `frontend` (frontend-react-craftsman). **Depende de**: contrato de T2.
- **Archivos propios**: `src/views/day/today-cards.tsx` (nuevo), `src/views/finance/flow-card.tsx` (nuevo), `src/views/day/day-view.tsx`, `src/views/finance/results-view.tsx`, `src/views/finance/daily-chart.tsx`, `src/views/finance/period-text.ts`, `src/app/(panel)/(agenda)/dia/[fecha]/page.tsx`, `DESIGN.md`, `.impeccable/surfaces/src-app-panel-dia-fecha-page-tsx.md`, `.impeccable/surfaces/src-app-panel-balance-page-tsx.md`, `src/app/globals.css` (solo el token `chart-pending`).
- **No tocar**: `src/models/**`, `src/controllers/**`, `src/lib/**`, `src/views/shared/**`, `src/components/ui/**` (las clases de Tabs van desde quien lo usa).
- **Qué**: la sección "Vistas" del plan, tal cual. Reusar: `Money`, `activityTone`, `ActivityIcon`, `CATEGORY_STYLE`, `EXPENSE_CATEGORY_LABELS`, `periodText`, `ChartContainer` / `ChartTooltip` / `ChartTooltipContent`, `Tabs`, la utilidad `surface`.
- **Aceptación**:
  - En hoy se ven las tres tarjetas y desaparece la frase; en cualquier otro día, solo la línea gris de personas.
  - **Hoy**: con deuda, cifra en `danger` y barra por salida; sin deuda y con reservas, "Todo cobrado" con tilde en `ok` y sin barra; sin reservas, "Todavía sin reservas".
  - **Mes**: Ganancia en `ok`, Pérdida en `danger`, en cero "Resultado" en tinta; la cifra siempre en tinta y en valor absoluto. Sin ingresos no hay barra ni frase "de cada $ 100". La tarjeta entera lleva a `/balance`, con foco visible.
  - **Ingresos y egresos**: Día muestra 30 barras y Semana 12, sin navegar ni recargar. Ingresos arriba de la línea de base por actividad, egresos abajo por categoría. Cada cifra del tooltip es un valor de `series` sin recalcular. Ventana en cero muestra el texto vacío, no un gráfico plano.
  - **Por pagar a guías**: en las barras de Hoy es la última capa bajo la línea de base, en `chart-pending`, con su renglón en el tooltip y una entrada de leyenda solo si la ventana tiene algo por pagar. La cifra grande y el "resultado" del tooltip no lo incluyen.
  - **Barra del veredicto** (Balance y tarjeta Mes): con `pendingGuidePercent > 0`, coral · gris · verde y leyenda "Salió A%" · "Por pagar a guías B%" · "Quedaría C%", con A + B + C = 100. Con 0 o `null`, igual que hoy ("Quedó"). En pérdida: coral y gris pesados por centavos, sin verde, leyenda gris en pesos. La frase "De cada $ 100…" y la cifra del veredicto no cambian en ningún caso. El aviso ámbar con "Ir a Liquidación" sigue.
  - `chart-pending` tiene 3:1 o más contra el blanco y se distingue de `category-otros` puesto al lado; queda anotado en `DESIGN.md` (colores de gráfico y Balance → Veredicto).
  - La dona "En qué se fue" y el gráfico "Día por día" no cambian.
  - Fuera de la barra, el veredicto de Balance se ve igual que antes, y `DailyChart` igual que antes de mover `tick` y `full`.
  - Teclado: Tab llega al control Día/Semana y al gráfico (una sola parada); las flechas recorren los tramos. Existe la tabla `sr-only` de la ventana activa.
  - Anchos: 390, 700 (panel de salida abierto) y 1440 px sin desborde horizontal; a 1440 la fila no pasa de 180 px de alto.
  - Familias de color: verde y rojo solo en palabras de plata; actividad con su `-dot`; categoría con su tono; ningún naranja.
  - Ningún dibujo decorativo: toda barra sale de un dato.
  - `DESIGN.md` ("Resumen de Hoy", The Three Families Rule, el "Don't" de la banda de cifras) y el brief del día quedan reescritos con esta decisión y su fecha.
- **No hacer**: pastilla de variación, sparklines, leyenda, eje Y, SVG a mano, dependencia nueva, `fetch` o import de modelos (salvo tipos y `finance.schema` como ya hace `categories.tsx`), sumar o restar centavos (negar el egreso para dibujarlo y restar dos porcentajes enteros para el verde, sí).
- **Skills**: `impeccable` (antes de maquetar), `ponytail:ponytail`. Leer los tipos de `node_modules/recharts` para `stackOffset`, `radius` y `accessibilityLayer`: no de memoria.
