# 02 — Frontend (T3): filtro de actividad y "Cómo entró"

Archivos: `src/views/finance/results-view.tsx`, `src/views/finance/income-methods.tsx` (nuevo), `src/views/finance/balance-chrome.tsx` (solo `FILTERS.results = ["actividad"]`), `src/app/(panel)/balance/page.tsx`, `DESIGN.md` (Balance), `.impeccable/surfaces/src-app-panel-balance-page-tsx.md`. Sin tests, sin primitivas nuevas en `shared/`.

## Comportamiento
- Selector "Actividad" (`FilterSelect`, "Todas") arriba del cuerpo de Resultados; `baseHref` = `/balance` con el período. Cambiar de período conserva la actividad; las pestañas no la arrastran.
- Con actividad: pastilla junto al rango; frase gris de gastos generales con enlace a Egresos `?actividad=0` (verificado: `expenseFilters` lo lee como "generales"; no se muestra el monto); aviso ámbar "bajadas de X"; "En qué se fue" lleva `actividad` en enlaces; "De dónde entró" y "Rentabilidad" ocultos; "Cómo entró" ocupa el hueco.
- Rentabilidad: la pastilla de cada actividad enlaza a Resultados filtrado (44 px). General no.
- "Cómo entró": un bloque por medio con ícono, monto (`Money compact`), `percent` y "N cobros"; cuentas solo si alguna tiene `accountId` ("Sin cuenta" para el resto); medio enlaza a Ingresos con `medio` (+ `actividad`); cuentas no enlazan. Sin cobros: "Sin cobros en el período."
- Toda cifra viene de `summary`; no se suma ni divide nada en la vista.

## Decisiones
- **Id inexistente**: se trata como filtrado, no como "todas". La RPC da ceros, así que mostrar "todas" mentiría con otros datos. Vacío "No hay movimientos de esa actividad en este período…" con "Ver todas las actividades"; el selector muestra "Una que ya no se usa" (comportamiento existente de `FilterSelect`). `activity` null: sin pastilla ni nombre.
- **Conteo de cobros**: se muestra. Significa cobros vigentes registrados, igual que la lista de Ingresos; un cobro de $ 0 (100% de descuento) cuenta. Está dicho en el comentario del componente y en DESIGN.md. Si se prefiere cotejar contra el banco, hay que filtrar `income > 0` en la RPC.
- `IncomeMethods` exporta solo el cuerpo; la `Card` queda en `results-view.tsx` (evita import circular) y se arma una sola vez (`methodsCard`).
- `VerdictBar`, `ResultWord` y `MarginSentence` sin cambios de firma. `Verdict` (privado) toma `activity`.
- `Money compact` hace que montos desde 10 M se abrevien ("$20,1 M") junto a otros enteros en la misma fila; es la regla existente.

## Verificación
`pnpm typecheck` limpio; `pnpm lint` 0 errores (3 warnings preexistentes en `.impeccable/comps`). Una ronda visual (1440 y 390, período 2026-09-21 a 2026-12-02): sin filtro, `actividad=1` (Rafting) y `actividad=999`; sin scroll horizontal, sin errores de consola. Capturas en `/private/tmp/claude-501/-Volumes-SSD-Work-base/bc8a49df-0f15-40e0-9eb6-73ce4009edd6/scratchpad/balance-filtros/`.

## Pendiente / notas
- En la tarjeta de ancho completo a 1440 las columnas miden ~230 px: el monto de cada cuenta baja a una segunda línea bajo su nombre (se lee bien; con actividad, en la columna más ancha, queda en una línea).
- No se probó una tarjeta con cuenta ni dos cuentas con la misma etiqueta (los datos de prueba no las traen).
