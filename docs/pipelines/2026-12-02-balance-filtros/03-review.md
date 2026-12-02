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

---

# T3 — Frontend: filtro de actividad y "Cómo entró"

**Veredicto: CHANGES REQUESTED.** Un solo bloqueante, de una clase de Tailwind. El resto está para commitear.

## Alcance

Árbol sin commitear, 2026-12-02: `src/views/finance/results-view.tsx` (+68 −37), `src/views/finance/income-methods.tsx`
(nuevo, 64 líneas), `src/views/finance/balance-chrome.tsx` (1), `src/app/(panel)/balance/page.tsx` (2), `DESIGN.md` (+4),
`.impeccable/surfaces/src-app-panel-balance-page-tsx.md` y `02-frontend.md`. `supabase/seeds/` quedó fuera.
`pnpm typecheck` y `pnpm lint` corridos de nuevo: typecheck limpio, lint 0 errores (3 warnings viejos en
`.impeccable/comps/balance-comp.mjs`). Sin tests en el diff.

No se reabrieron las tres decisiones del usuario (sin filtro por cuenta, sin cifra de lo excluido, `actividad` no
viaja entre pestañas): las tres están respetadas.

## Bloqueantes

### 1. [major] El enlace de cada medio mide 40 px de alto, no 44
`src/views/finance/income-methods.tsx:30-33`

El `Link` es `block` sin relleno y envuelve un `CardHead` cuyo elemento más alto es el círculo `size-10` (40 px). El
área de toque queda en 40 px. Es el único control interactivo de la tarjeta nueva y el piso del repo es 44 px
(`DESIGN.md:390`, "Toda zona de toque, 44 px como mínimo"); en el mismo archivo vecino, `Figure` y la pastilla de
rentabilidad ya llevan `min-h-11` (`results-view.tsx:182`, `:202`).
Escenario: en el celular, con Transferencia, Efectivo y Tarjeta apilados, el dedo que apunta al nombre del medio
tiene 40 px de alto para acertar.
Arreglo: darle 44 px al enlace (`flex min-h-11 items-center` con el `CardHead` ocupando el ancho, o `py-0.5`). No
tocar `CardHead`: lo usa Hoy. Medido por lectura de clases, no en el navegador.

## Hallazgos que no bloquean

### 2. [minor] En la fila de medios conviven tres formatos de plata
`src/views/finance/income-methods.tsx:39`

En la captura de escritorio sin filtro: "$20,1 M", "$11 M" y "$ 5.306.802,50" lado a lado. `Money compact` abrevia
desde 10 millones; por debajo muestra el entero con centavos. Son las tres cifras que se comparan entre sí. Es la
regla existente de `Money` y el log lo declara; a decidir si acá conviene no usar `compact` (los montos entran: la
columna mide 230 px o más) para que las tres se lean igual.

### 3. [nit] Desborde horizontal en pantallas de menos de 328 px
`src/views/finance/income-methods.tsx:23`

`minmax(16rem,1fr)` exige 256 px; con 16 px de margen de página y 20 de tarjeta, en un viewport de 320 px quedan
248 y la tarjeta desborda 8 px. En 360 y 390 entra. `minmax(min(16rem,100%),1fr)` lo cierra.

### 4. [nit] El hover tapa el círculo del ícono
`src/views/finance/income-methods.tsx:32`

`hover:bg-chrome` sobre un enlace cuyo ícono ya vive en un círculo `bg-chrome`: al pasar el mouse el círculo
desaparece, y el fondo queda pegado al contenido porque el enlace no tiene relleno. Se acomoda junto con el punto 1.

### 5. [nit] `a.label ?? "Cuenta"` es una rama que no ocurre
`src/views/finance/income-methods.tsx:49`

Con `accountId` no nulo la etiqueta siempre viene. Lo pide el tipo (`label: string | null`); se puede dejar.

## Lo que verifiqué contra las reglas del encargo

- **Centavos en TS**: el diff no suma, resta ni divide plata. `Math.abs(resultCents)` y `Math.abs(marginPercent) * 100`
  son anteriores y no cambiaron. Montos, `percent` y `count` salen de `summary` tal cual.
- **Modelos en vistas**: `income-methods.tsx` importa `PAYMENT_METHOD_LABELS` de `@/models/payments.schema` (valor, no
  tipo). Es un esquema compartido, no un `.model.ts`, y es el mismo import de `income-view.tsx:7`,
  `payment-list.tsx:14` y `departure-panel.tsx:7`. No es hallazgo. Ningún `.model.ts` importado.
- **Firmas**: `VerdictBar`, `ResultWord` y `MarginSentence` no tienen una línea tocada. Solo cambió `Verdict` (privado).
- **DRY**: `FilterSelect` con el mismo envoltorio que `income-view.tsx:66`; `FILTERS.results = ["actividad"]`;
  `balanceHref`, `ActivityPill`, `Money`, `CardHead` + `FIGURE`, `METHOD_ICONS`, `formatCount`, `EmptyState` y la `Card`
  local. Nada nuevo en `shared/`, ninguna dependencia, sin estado de cliente.
- **Accesibilidad**: el selector lleva etiqueta por `FormField`; la pastilla de rentabilidad tiene `min-h-11` y el foco
  visible sale del `:focus-visible` global (`globals.css:178`); los enlaces tienen nombre ("Transferencia", el nombre
  de la actividad, "Ver los gastos generales", "Ver todas las actividades"); íconos y flecha con `aria-hidden`. Falla
  solo el punto 1.
- **Datos personales**: las direcciones llevan `desde`, `hasta`, `actividad`, `medio` y `categoria`. Las etiquetas de
  cuenta se muestran en pantalla y no viajan a la URL. Título fijo "Balance".
- **`?actividad=999`**: el controller lo pasa, la RPC da ceros, la vista muestra el vacío con "esa actividad" y
  "Ver todas las actividades", el selector dice "Una que ya no se usa", sin pastilla ni frase de gastos generales.
  `0`, letras o más de 9 dígitos: se ignoran y se ve "Todas".
- **Enlaces y pestañas destino**: medio → `/balance/ingresos?…&medio=<m>[&actividad=<id>]`, que `incomeFilters` lee;
  gastos generales → `/balance/egresos?…&actividad=0`, que `expenseFilters` lee como generales; categorías y "Ver los
  egresos" suman `actividad`; `balanceHref` descarta el null, así que sin filtro no viaja nada de más.
- **Período y pestañas**: `PeriodBar` conserva `actividad` (atajos y formulario de fechas); las pestañas no la arrastran.
- **Capturas del agente** (390 y 1440, sin filtro, Rafting y 999): coinciden con el plan; en 390 todo apilado y sin
  scroll horizontal.

No probé: la página en un navegador propio (leí el código y las capturas del agente), una tarjeta con cuenta ni dos
cuentas con la misma etiqueta (los datos de prueba no las traen).

## Lo bueno

El diff es chico y no inventa nada: una tarjeta armada una vez (`methodsCard`) y ubicada según el filtro, el id
inexistente tratado como filtro y no como "todas", y la aclaración de los gastos generales escrita en pantalla.

### Resolución T3 (hilo principal)

- Bloqueante 1: el enlace de cada medio pasa a `flex min-h-11 items-center` con `px-2 -mx-2 py-0.5`; hover en `bg-ink/5` para no tapar el círculo del ícono (nit 4).
- Nit 3: `minmax(min(16rem,100%),1fr)`.
- Quedan como están: formato compacto junto a cifras enteras (regla existente de `Money compact`) y el `?? "Cuenta"`.
