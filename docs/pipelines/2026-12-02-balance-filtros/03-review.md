# 03 — Revisión: Balance por actividad y "Cómo entró" (T1 y T2)

**Veredicto: APPROVED** para T1 (migración) y T2 (backend). T3 no está construida y no se revisó.

## Alcance

Árbol sin commitear, 2026-12-02:
`supabase/migrations/20261202223834_finance_summary_activity_methods.sql` (nueva, del hilo principal),
`src/lib/database.types.ts` (1 línea, regenerado), `src/models/types.ts` (+10), `src/models/finance.model.ts` (5),
`src/controllers/finance.controller.ts` (6). `pnpm typecheck` y `pnpm lint` corridos de nuevo: limpios. Sin tests.

## Bloqueantes

Ninguno.

## Lo que verifiqué contra la base local (solo lectura)

- Queda **una sola** `finance_summary(date, date, bigint)`: `security definer`, `stable`, `search_path=""`.
  Permisos: `postgres`, `service_role`, `authenticated`; nada para `public` ni `anon`.
- `anon` → `permission denied for function finance_summary`. Usuario autenticado que no es admin → `not_authorized`.
- La llamada de dos argumentos (Hoy) funciona.
- Con el rango 2026-09-21 a 2026-12-02 de los datos de prueba: Σ `incomeByMethod.cents` = `incomeCents`; en cada
  medio Σ `accounts.cents` = `cents` y Σ `accounts.count` = `count`; filtrada por una actividad, `incomeCents`,
  `expenseCents` y `marginPercent` son los de su fila en `byActivity` sin filtrar; `byActivity` trae 1 fila; la serie
  conserva sus tramos.
- Actividad inexistente (999999): ceros, `incomeByMethod` y `byActivity` vacíos, 32 tramos, sin error.
- `private.income_entries` sigue con `security_invoker=true`; `income_list` devuelve las mismas 12 claves (arma el
  objeto campo por campo, la columna nueva no se cuela en la lista ni en el CSV).
- Diff contra `20261202210556`: el cuerpo solo cambia en el filtro de los tres orígenes, las tres columnas nuevas de
  `m` y la clave `incomeByMethod`. Las demás claves quedan iguales.
- Los índices que usa ya existen (`payments_paid_on_idx`, `payments_account_id_idx`, `guide_counts_activity_id_idx`,
  `expenses_activity_id_idx`).

No probé: el caso de dos cuentas con la misma etiqueta ni una tarjeta con cuenta (los datos de prueba no lo traen;
el `group by method, account_id` lo cubre por lectura), ni la página en el navegador.

## La página actual con la forma nueva de `getBalance`

`src/app/(panel)/balance/page.tsx:7` desestructura `{ summary }` y sigue funcionando: `activityId` y `activities` se
ignoran. `requireRole("admin")` sigue primero. El título es "Balance", sin datos personales.

## Hallazgos (ninguno bloquea)

### 1. [minor] Entre este commit y T3, `?actividad=` filtra Resultados sin decirlo
`src/controllers/finance.controller.ts:77`, `src/app/(panel)/balance/page.tsx:7-8`

`/balance?actividad=3` escrito a mano muestra el veredicto, las donas y el gráfico solo de esa actividad (sin gastos
generales), presentados como el total de la empresa. Hoy ningún enlace lo genera: `FILTERS.results` es `[]` y las
pestañas no arrastran filtros (`balance-chrome.tsx:16`, `:34-36`), así que hay que tipear la dirección. Se cierra
con T3. Recomendación: no salir a producción con T2 sin T3.

### 2. [nit] El `as number` miente sobre un null
`src/models/finance.model.ts:13`

`p_activity_id: activityId as number` manda `null` casteado. `activityId ?? undefined` mide lo mismo, no castea y
omite la clave. Efecto práctico: si el código nuevo llega a un entorno antes que la migración, hoy rompen Balance
**y** Hoy (PostgREST no encuentra una función con `p_activity_id`); omitiendo la clave, Hoy seguiría andando. En
cualquier caso: aplicar la migración antes de desplegar.

### 3. [nit] `count` incluye cobros de $ 0
`supabase/migrations/20261202223834_finance_summary_activity_methods.sql:83`

Un pago con 100% de descuento por transferencia cuenta como un cobro de $ 0 en esa cuenta. El plan dice que "12
cobros" se coteja contra el resumen del banco, donde ese movimiento no existe. Coincide con cómo cuenta Ingresos, así
que no lo cambio de categoría; a decidir en T3 si importa (filtrar `income > 0` en el conteo o dejarlo).

### 4. [nit] `getBalance` lee actividades que nadie usa todavía
`src/controllers/finance.controller.ts:78`

Una consulta de más por carga de Resultados hasta que exista T3. Esperado por el contrato de `01-tasks.md`.

## Lo bueno

Drop y create en vez de sobrecarga, con los permisos repetidos sobre la firma nueva. El filtro se aplica antes de
sumar en los tres orígenes. Ninguna cuenta de plata en TypeScript; el controller reusa `idParam` y `toOption` sin
helpers nuevos, y un parámetro inválido nunca es error.
