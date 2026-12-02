# Carril B: Guías y Balance (2026-12-02)

Hallazgos del audit: 6, 7, 8, 12 (dona), 14 (solo la leyenda), 18, 19. Sin tests, sin commit. `pnpm typecheck` y `pnpm lint` limpios (3 warnings viejos de `.impeccable/comps`).

## Archivos
- Nuevos en `src/views/guides/`: `guide-search.tsx` (campo "Buscar guía", `matchesName` sin tildes/mayúsculas, estado vacío), `settlement-table.tsx` (cliente: búsqueda, tabla, bloques apilados, totales, expandir), `count-list.tsx` (cliente: búsqueda + "Faltan anotar (N)").
- `settlement-view.tsx`: queda el servidor. Arma el detalle de cada guía (`GuideDetail` = `NotebookSheet` + historial con `PaymentItem`, sin cambios de contenido) y se lo pasa a la tabla como `ReactNode`; así el cuaderno solo se monta al abrir la fila. Contenedor `className="max-w-7xl"` (pedido del usuario; `PageContainer` ya mergea className, no se tocó el archivo compartido).
- `count-view.tsx`: la tarjeta pasó a `GuideCountCard` y la grilla a `CountList`; la leyenda de palitos sube arriba de la lista.
- `results-view.tsx`: `Margin` ("95%"), encabezado "Margen", bloque apilado "$ X · 95%", `text-[2.5rem]` pasa a `text-[2rem]` (paso de la escala). `ResultWord`, `VerdictBar`, `MarginSentence`: sin cambios de firma ni de texto.
- `donut.tsx`: centro compacto desde 10 M (`COMPACT_FROM_CENTS`), monto exacto en `<title>`.
- `list-summary.tsx` + `income-view.tsx` + `expenses-view.tsx`: `formatCount` ("9.780 cobros"). Ojo: `income-view.tsx` y `expenses-view.tsx` no figuran en ningún carril; el cambio es de una línea cada uno y no choca con A.
- DESIGN.md (Balance, y sección nueva "Guías (liquidación y conteo)") y `.impeccable/surfaces/src-app-panel-balance-page-tsx.md`. El brief de Guías no se tocó.

## Comportamiento
- Liquidación: tabla en `surface` con borde a los costados, encabezado en cromo, columnas Guía · Último pago · Bajadas · A pagar · Pagar · Detalle, filas de 64 px, primera fila de totales (borde de tinta). "Ver detalle"/"Ocultar" (`aria-expanded`, `aria-controls`) abre una fila `colSpan=6` tintada, con el cuaderno en un recuadro sangrado y el historial. Si la búsqueda deja uno solo, se abre sola. < 768 px: bloques apilados (monto, último pago, Pagar + Ver detalle en una fila). Pagar y Anular siguen siendo los mismos componentes: no se confirmó ningún pago ni anulación.
- Búsqueda: estado local, la URL no cambia (verificado). "Borrar" dentro del campo y "Borrar la búsqueda" en el vacío.
- Margen: "95%" sin espacio. El audit decía "95 %" con espacio pero el resto del código (VerdictBar "Salió 18%", dona "47%", DESIGN.md "82%") va pegado: se eligió pegado.
- Dona: "$173,9 M" / "$340 M" desde 10 M.

## Desvíos y deuda
- Totales de la tabla: suma de centavos en la vista (`shortcut:` comentado). Las reglas piden RPC: dependencia cruzada si la liquidación llega a paginarse.
- La búsqueda quedó arriba de la tabla, no en la misma fila que "Pagar hasta el" (ese vive en el header del servidor).
- Audit 14 hecho solo en la leyenda; no se compactaron las tarjetas "Sin bajadas" ni se cambió la grilla `items-start`.
- Último pago se muestra sin día de la semana ("28 de noviembre", con año si no es el actual) para que entre en una línea.
