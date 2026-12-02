# 02 — Backend (T2): actividad en el resumen

Archivos: `src/models/types.ts`, `src/models/finance.model.ts`, `src/controllers/finance.controller.ts`. Sin tests, sin migración nueva.

## Contrato expuesto

- `FinanceSummary.incomeByMethod: { method: PaymentMethod; cents; count; percent: number | null; accounts: { accountId: number | null; label: string | null; cents; count }[] }[]` (siempre arreglo; `[]` sin cobros). Lo calcula la RPC (T1); acá no se suma ni se divide nada.
- `financeSummary(period, activityId: number | null = null)` -> manda `p_activity_id`. Las cuatro llamadas de `getDay` (Hoy) no cambian y compilan.
- `getBalance(query)` -> `{ summary, activityId: number | null, activities: { id; name }[] }`. `requireRole("admin")` sigue primero. `actividad` se lee con `idParam(...) || null`: ausente, 0, negativa, con letras o repetida (toma el primero) = todas, nunca error. Resumen y lista de actividades (todas, activas o no) en paralelo.

## Decisiones

- Un id de actividad inexistente no es error: la RPC devuelve ceros y `activityId` igual se devuelve (la vista puede no encontrarlo en `activities`; ahí debe tratarlo como "sin movimientos").
- Sin filtro de cuenta en Ingresos, sin `try/catch`, sin cache (preguntas del plan: defaults).

## Verificación

`pnpm typecheck` limpio; `pnpm lint` 0 errores (3 warnings preexistentes en `.impeccable/comps/balance-comp.mjs`).
