# 02 — Backend (T2)

Cambia el contrato de 01-tasks por la respuesta 1 del usuario: cuarta llamada `previousMonth`.

- `src/models/types.ts`: `FinanceSummary.series[]` suma `incomeBy {activityId:number, cents}[]`, `expenseBy {category, cents}[]`, `pendingGuideCents`; `FinanceSummary` suma `pendingGuidePercent: number | null`; nuevo `TodayFinance = { month, previousMonth, byDay, byWeek }` (todos `FinanceSummary`).
- `src/lib/period.ts`: `todayWindows(today = todayInArgentina())` pura, devuelve `{ month, previousMonth, byDay, byWeek }` como `Period`. `previousMonth` = del 1 del mes anterior al mismo día, con tope en su último día. `byDay` = hoy−29..hoy. `byWeek` = `weekDates(today)[0]` − 77 días..hoy (sin segunda cuenta de lunes).
- `src/controllers/schedule.controller.ts`: `getDay(date): Promise<{ schedule: DaySchedule; todayFinance: TodayFinance | null }>`. Solo si `date === todayInArgentina()` hace las 4 `financeSummary` en paralelo con `fetchDay`; si no, ninguna llamada. `requireRole("admin")` y `notFound()` primero, como antes. Sin cuentas de plata en TS ni try/catch.
- Verificado a mano (lunes 2026-11-30, domingo 2026-12-06, miércoles 12-02, 31 de marzo → 02-01..02-28, 2024 bisiesto → 02-29): la RPC da 30 tramos `day` para `byDay`, 12 tramos `week` empezando 2026-09-14 (lunes) para `byWeek`, 28 tramos para febrero.
- Typecheck: único error que queda es de vistas, `src/app/(panel)/(agenda)/dia/[fecha]/page.tsx(14)` lee `monthResult` (el frontend lo pasa a `todayFinance`). Lint sin errores.
