# 02 · Desarrollo frontend: balance (T4)

Fecha: 2026-12-02. Carril `frontend`. Sin tests ni migraciones. `pnpm typecheck` y `pnpm lint` limpios (quedan 3 avisos
de `.impeccable/comps/balance-comp.mjs`, el script de la maqueta, que no es del producto).

## Archivos

Páginas y layouts: `src/app/(panel)/balance/{layout,page,loading,error}.tsx`, `balance/ingresos/page.tsx`,
`balance/egresos/page.tsx`, `src/app/(panel)/guias/layout.tsx` (nuevo).
Vistas (`src/views/finance/`, el prompt pidió `finance` y no `balance`): `balance-chrome`, `period-bar`, `results-view`,
`donut`, `daily-chart`, `income-view`, `expenses-view`, `filter-select`, `pager`, `list-summary`, `add-expense-dialog`,
`void-expense-button`, `categories` (ícono + color por categoría, `CategoryChip`, `CategoryLabel`), `hrefs`
(`balanceHref`), `period-text`, `balance-loading`.
Compartidas: `src/views/shared/segmented-nav.tsx` (nuevo), `void-dialog.tsx` (nuevo); `view-switch.tsx` pasó a ser un uso de
`SegmentedNav`; `guides/guides-nav.tsx` y `guides/void-payment-dialog.tsx` pasaron a usar lo extraído.
Otros: `src/views/panel/nav-links.tsx` (Balance, `ChartPie`, tercera de cuatro) y `app-shell.tsx` (`grid-cols-4`),
`src/app/globals.css` (tokens `--category-*`, `--chart-income|expense|faded` y su mapeo en `@theme`),
`src/components/ui/chart.tsx` + `recharts` 3.8.0 en `package.json` (con `pnpm dlx shadcn@latest add chart`).

## Contratos consumidos

`getBalance` / `getIncome` / `getExpenses` (las páginas toman de acá solo `summary`, o `period`, `filters`, `list`,
`pageCount`, `activities`), `addExpense`, `voidExpense`, `expenseSchema`, `EXPENSE_CATEGORY_LABELS`, `resolvePeriod`,
`PeriodPreset`, rutas CSV `/api/balance/ingresos|egresos` con la misma query que la página.
**Cambio en backend por pedido del coordinador**: `getBalanceFrame()` en `finance.controller.ts` (solo admin; devuelve
`today`, `presets` y las actividades activas) para que el layout no dependa de `searchParams`. Es lo único que se tocó fuera
de `src/views`, `src/app/(panel)` y `components/ui/chart.tsx`.

## Decisiones

- **Encabezado persistente.** `balance/layout.tsx` monta `BalanceChrome` (cliente: título, "Cargar egreso", pestañas, período).
  Lee `usePathname()` / `useSearchParams()` (dentro de `Suspense`, como pide Next 16), calcula el período con `resolvePeriod` y
  conserva en los atajos los filtros de la pestaña (`actividad`/`medio` en Ingresos, `categoria`/`actividad` en Egresos).
  Las páginas solo devuelven el cuerpo; `loading.tsx` es solo el cuerpo. Verificado en el navegador: al ir de Resultados a
  Ingresos a Egresos y al cambiar el período, `h1`, `nav` y píldora siguen conectados al mismo nodo (sin recarga).
  `PeriodBar` sigue a la dirección con el patrón "estado derivado al renderizar" (como `AgendaHeader`).
- **Control segmentado único con píldora que se desliza.** `SegmentedNav` es el de Día / Mes generalizado (N segmentos
  iguales, 200 ms, sombra `thumb`, sin transición con "reducir movimiento"). Guías pasó a `guias/layout.tsx` con `GuidesNav`
  como cliente (`useSelectedLayoutSegment`); sus pantallas ya no lo dibujan. Cambio visual deliberado en Guías y Balance: la
  pestaña activa es la píldora blanca (como Día / Mes), no el relleno de tinta de la maqueta. Los atajos de período siguen en
  tinta (selección). Verificado deslizando en Balance, Guías y Día / Mes (la transformación de la píldora pasa por valores
  intermedios y llega al segmento).
- **Dona**: SVG a mano exactamente como DESIGN.md (radio 116, trazo 40, hueco 50, puntas redondas, empieza arriba; un solo
  segmento = anillo entero sin hueco ni puntas; sin datos = anillo `line` y la frase). Los ángulos salen de `cents / total`; ningún
  monto se suma en el cliente. Elegir: clic en el segmento, en su renglón (`aria-pressed`) o pasar el mouse / enfocar el renglón
  (vista previa en el centro, sin cambiar lo elegido); tocar de nuevo o afuera vuelve al total. El enlace de abajo pasa a
  "Ver <nombre> en la tabla" con la categoría o actividad elegida. Las categorías en $ 0 son renglones grises sin botón.
  Es el componente de las dos donas (`kind` category | activity decide el pictograma: `CATEGORY_STYLE` o `ActivityIcon`).
- **Día por día**: `ChartContainer` + `BarChart` de Recharts; ejes y tooltip con `formatMoney`; tramo día / semana / mes según
  `summary.bucket`; gutter de 84 px; leyenda propia arriba a la derecha; `role="img"` con frase resumen.
- **Cargar egreso** solo en Resultados y Egresos (Ingresos es solo lectura, plan 7.1). Categoría en `Select` con ícono y color.
  Ayuda de Sueldos: los pagos a guías ya se cuentan solos desde Liquidación.
- **Anular**: `VoidDialog` compartido (acepta `action`, textos y aviso de éxito); `VoidPaymentButton` (guías) y
  `VoidExpenseButton` son usos de él. Solo `source === "expense"` y no anulado; los pagos a guía muestran "Ver en Liquidación".
- **Filtros**: `FilterSelect` cambia la dirección con `router.push` (la dirección sigue siendo el único estado). Una actividad
  del filtro que ya no figura en la lista se muestra como "Una que ya no se usa" en vez de romper.

## Comportamientos visibles (por T4)

- Entrar a Balance muestra el mes en curso; el período y los filtros viajan en la dirección y se pueden compartir.
- Veredicto: "Ganancia"/"Pérdida"/"Resultado" con palabra, frase "De cada $ 100 …", barra salió/quedó (en pérdida, toda coral
  con "Salió más de lo que entró"). Aviso ámbar con "Ir a Liquidación" si `pendingGuideCents > 0`.
- Sin movimientos: `EmptyState` que explica de dónde salen los números; sin gráficos vacíos.
- Cada cifra por actividad de la tabla de rentabilidad lleva a Ingresos o Egresos filtrado (General = `actividad=0`).
- Tablas de 50 por página con paginador de enlaces, "Descargar CSV" con la misma query, anulados tachados con su motivo;
  en celular cada renglón se apila y no hay scroll horizontal de página.
- Solo admin: las páginas, el layout y las actions lo verifican en servidor; ocultar botones no es la protección.

## Desvíos

- Carpeta `src/views/finance/` (no `balance/`) por el prompt. Texto de ejes de 14 px (como la maqueta aprobada) por debajo del
  piso de 16 px, solo en los ejes del gráfico.
- Se probó la dona a mano con datos sembrados (varios segmentos, uno anulado, uno en cero) y se borraron de la base local.

## Sin verificar

Envío real del diálogo "Cargar egreso" (errores de campo del servidor, toast y cierre) y "Anular" con motivo: se vio el
diálogo abierto y el tipado, pero no se ejecutó la action desde el navegador. Tampoco se midió contraste con herramienta ni se
probó con teclado la dona de punta a punta. El 360 px no se capturó (sí 390).
