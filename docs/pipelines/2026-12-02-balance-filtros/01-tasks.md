# 01 — Tareas: Balance por actividad y "Cómo entró"

Plan: `00-plan.md`. Ninguna tarea escribe tests. Verificación: `pnpm typecheck` y `pnpm lint`.
Orden: T1 → `pnpm db:types` (hilo principal) → T2 → T3. **T3 no arranca hasta que el carril B de sizing
(`docs/pipelines/2026-12-02-sizing-datos-reales/00-audit.md`) esté commiteado**: los dos editan `results-view.tsx`.

## Contrato compartido

- `FinanceSummary` suma `incomeByMethod: { method: PaymentMethod; cents: number; count: number; percent: number | null; accounts: { accountId: number | null; label: string | null; cents: number; count: number }[] }[]`. Siempre arreglo; `[]` sin cobros.
- `financeSummary(period, activityId?)`: segundo argumento opcional, `number | null`. Las llamadas de Hoy no cambian.
- `getBalance(query)` devuelve `{ summary, activityId: number | null, activities: { id: number; name: string }[] }` (todas las actividades, activas o no).
- Parámetro de la dirección: `actividad` (entero positivo). Ausente, 0 o inválido = todas.

## T1 — Migración: `finance_summary` por actividad y por medio

- **Carril**: `schema`. **La escribe el hilo principal**, no los agentes. Después corre `pnpm db:types`.
- **Archivos**: una migración nueva en `supabase/migrations/`. No tocar las existentes.
- **Qué**, en este orden:
  1. `create or replace view private.income_entries`: las mismas columnas en el mismo orden más `p.account_id` **al final**, con `with (security_invoker = true)`.
  2. `drop function public.finance_summary(date, date)`.
  3. `create function public.finance_summary(p_from date, p_to date, p_activity_id bigint default null)`: el cuerpo de `20261202210556`, con el filtro `(p_activity_id is null or activity_id = p_activity_id)` en los tres orígenes (ingresos, egresos, `guide_counts` sin pagar) antes de cualquier suma, más la clave `incomeByMethod` de "La RPC" del plan.
  4. `revoke execute … from public, anon` y `grant execute … to authenticated` sobre la firma nueva `(date, date, bigint)`.
- **Aceptación**:
  - Queda **una sola** `finance_summary`; llamarla solo con `p_from` y `p_to` funciona (Hoy) y `anon` no la ejecuta.
  - Con `p_activity_id` null, todas las claves anteriores devuelven lo mismo que antes.
  - Con una actividad: `incomeCents`, `expenseCents`, `resultCents` y `marginPercent` son los de su fila en `byActivity` sin filtrar; `byActivity` trae a lo sumo esa fila; ningún egreso general entra en ninguna clave; `pendingGuideCents` y el de cada tramo cuentan solo sus bajadas; `pendingGuidePercent` conserva el tope (nunca mayor que `greatest(marginPercent, 0)`).
  - Actividad sin movimientos o inexistente: ceros y arreglos vacíos (la serie conserva sus tramos), sin error.
  - `incomeByMethod`: solo cobros vigentes; Σ `cents` = `incomeCents`; Σ `accounts.cents` = `cents` del medio y Σ `accounts.count` = `count`; agrupa por `account_id` (dos cuentas con la misma etiqueta son dos renglones); un cobro anulado no cuenta ni suma; `percent` null si `incomeCents` = 0.
  - Sigue con `is_admin()`, `stable`, `security definer`, `search_path = ''`, y `invalid_range` como hoy.
  - `income_list` y el CSV de ingresos dan lo mismo que antes.
- **Skill**: `supabase:supabase-postgres-best-practices`.
- **No hacer**: sobrecarga de la función, RPC nueva, tabla, índice, tocar `income_list` / `expense_list`.

## T2 — Backend: actividad en el resumen

- **Carril**: `backend` (senior-backend-engineer). **Depende de**: T1 y los tipos regenerados.
- **Archivos propios**: `src/models/types.ts`, `src/models/finance.model.ts`, `src/controllers/finance.controller.ts`.
- **No tocar**: `src/views/**`, `src/app/**`, `supabase/**`, `src/lib/database.types.ts` (generado), `src/controllers/schedule.controller.ts` (sus llamadas quedan como están).
- **Qué**: los tipos del contrato; `financeSummary` pasa `p_activity_id` cuando hay actividad; `getBalance` lee `actividad` con el `idParam` existente (0 → null, como en `incomeFilters`), y devuelve `activityId` y `activities` con `settings.listActivities()` y `toOption`, que ya están en el archivo.
- **Aceptación**:
  - `requireRole("admin")` sigue siendo lo primero de `getBalance`.
  - `actividad` ausente, `0`, negativa, con letras o repetida: se ignora, nunca es un error.
  - Ninguna suma, resta, porcentaje ni redondeo de plata en TypeScript.
  - `getDay` compila y devuelve lo mismo sin tocarlo.
- **No hacer**: helper nuevo para leer el parámetro, mapear o achicar `FinanceSummary`, filtro por cuenta en `incomeFilters` (pregunta 1), cache, `try/catch` que esconda un error de la RPC.
- **Skills**: `ponytail:ponytail`, `supabase:supabase`.

## T3 — Frontend: filtro de actividad y tarjeta "Cómo entró"

- **Carril**: `frontend` (frontend-react-craftsman). **Depende de**: T2 y **del commit del carril B de sizing**. Antes de empezar, `git status` de `src/views/finance/`: si `results-view.tsx`, `donut.tsx` o `list-summary.tsx` tienen cambios sin commitear, frena y avisa.
- **Archivos propios**: `src/views/finance/results-view.tsx`, `src/views/finance/income-methods.tsx` (nuevo), `src/views/finance/balance-chrome.tsx` (solo `FILTERS.results`), `src/app/(panel)/balance/page.tsx`, `DESIGN.md` (sección Balance) y `.impeccable/surfaces/src-app-panel-balance-page-tsx.md`.
- **No tocar**: `src/models/**`, `src/controllers/**`, `src/lib/**`, `src/views/shared/**`, `src/components/ui/**`, `donut.tsx`, `daily-chart.tsx`, `period-bar.tsx`, `filter-select.tsx`, `income-view.tsx`, `expenses-view.tsx`, `src/views/day/**`. **No cambia nombre ni firma de `ResultWord`, `VerdictBar` ni `MarginSentence`** (los usa Hoy).
- **Qué**: las secciones A y B del plan, tal cual. Reusar `FilterSelect`, `balanceHref`, `ActivityPill`, `METHOD_ICONS`, `PAYMENT_METHOD_LABELS`, `Money`, `formatCount`, `EmptyState`, la `Card` de `results-view.tsx` y la utilidad `surface`.
- **Aceptación**:
  - El selector "Actividad" (con "Todas") está arriba del cuerpo de Resultados; elegir una cambia la dirección a `?actividad=<id>` conservando el período, y cambiar de período conserva la actividad. Una actividad que ya no se usa se sigue pudiendo elegir.
  - En la tabla de rentabilidad, el nombre de cada actividad enlaza a Resultados filtrado por ella (la fila General no), con área de toque de 44 px y foco visible.
  - Con actividad: el veredicto la nombra y lleva la frase de los gastos generales con su enlace a Egresos `?actividad=0`; el aviso ámbar nombra la actividad; "De dónde entró" y la tabla no se muestran; los enlaces de "En qué se fue" llevan `actividad`; el vacío nombra la actividad y ofrece "Ver todas las actividades".
  - Sin actividad, la pantalla es la de hoy más la tarjeta "Cómo entró" entre las donas y "Día por día".
  - "Cómo entró": un bloque por medio con ícono, nombre, monto, `percent` y "N cobros" (singular con 1); debajo, las cuentas solo si alguna tiene `accountId`; el renglón sin cuenta dice "Sin cuenta". Cada medio enlaza a Ingresos con `medio` (y `actividad` si hay); las cuentas no enlazan. Sin cobros: "Sin cobros en el período".
  - Toda cifra sale de `summary` tal cual: nada se suma ni se divide en la vista.
  - Ningún color nuevo: tinta, gris y los íconos. En celular todo apilado, sin scroll horizontal, texto de 16 px o más.
  - `DESIGN.md` y el brief describen el filtro, lo que se oculta al filtrar y la tarjeta nueva.
- **No hacer**: tercera dona o barra de colores por medio, filtro por cuenta en Ingresos, arrastrar `actividad` en las pestañas, estado de cliente para el filtro, componente nuevo en `src/views/shared/`, reordenar los bloques existentes.
- **Skills**: `impeccable`, `ponytail:ponytail`.
