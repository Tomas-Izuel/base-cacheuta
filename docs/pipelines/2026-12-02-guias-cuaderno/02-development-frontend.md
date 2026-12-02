# 02 - Frontend: guías, el cuaderno (refinamiento aprobado)

Comp aprobado: `.impeccable/comps/guias.html` (+ `guias-desktop.png`, `guias-mobile.png`). Refinamiento dentro de "La agenda del día"; sin tareas en `01-tasks.md` (pedido directo).

## Archivos
- `src/views/guides/count-view.tsx` — Anotar bajadas.
- `src/views/guides/settlement-view.tsx` — Liquidación (`NotebookSheet`).
- `src/lib/dates.ts` — se agregó `formatDayParts(date)` -> `{ top: "Viernes 27", bottom: "de noviembre" }` (ningún helper existente daba las dos líneas).
- Sin primitivas nuevas en `src/views/shared/`: el palito (`Stick`/`Tally`) vive en `count-view.tsx` porque la liquidación no lo usa.

## Contratos consumidos
`GuideSettlement.days: GuideSettlementDay[]` (ya sumado por día + actividad), `runsByActivity`, `GuideDay.lines`. Matemática en cliente: solo conteos y `length`; toda la plata viene del servidor (`subtotalCents`, `pendingCents`).

## Comportamiento
- **Conteo**: tarjetas en 2 columnas desde `lg`, 1 en celular. Cada línea: `ActivityPill`, palitos, número en negrita (con "bajadas" solo para lector de pantalla), y a la derecha `Money` + nota en verde `ok` ("Pagada"/"Pagadas" si están todas, "N de M pagadas" si es parcial, nada si no hay pagadas).
- **Palitos**: uno por bajada, de a cinco; los primeros `paidRuns` en `bg-ok`, el resto en `activityTone(id).dot`. Tope `MAX_STICKS = 20` y después un "+"; el número siempre se muestra. `aria-hidden`; los grupos pueden envolverse en celular.
- **Leyenda** bajo la lista, solo si algún guía tiene líneas.
- **Liquidación**: con pendiente, la hoja siempre visible reemplaza el resumen por actividad y el "Ver el detalle por día". `sm` en adelante: `<table>` con `caption` sr-only, `th scope`, columnas = `runsByActivity`, "–" en celdas vacías (`aria-label="Sin bajadas"`), `tfoot` con totales (cantidad + subtotal por actividad, total pendiente). Debajo de `sm`: lista por día con puntos de color + total. Encabezado: "· N días con bajadas"; el monto no se corta; el botón Pagar ocupa todo el ancho en celular (`*:w-full` sobre un contenedor, sin tocar `pay-guide-dialog.tsx`).
- Historial de pagos: intacto.

## Desvíos del comp
- La leyenda usa el violeta de la primera paleta (`activityTone(1)`) fijo, no el color de una actividad cualquiera: si salía el verde de Cabalgata, se confundía con el verde de "pagada".
- Subtítulo de la liquidación: "1 día" en singular.
- La nota "Pagada" va bajo el monto en toda línea con pagadas, también en celular (igual que el comp).

## Riesgo conocido
El verde de Cabalgata (`#2db784`) y el verde `ok` de pagada son parecidos. Se distinguen por luminosidad y por la nota de texto "Pagada"/"N de M pagadas", pero no es una diferencia fuerte solo por color. Si molesta, cambiar el tono de esa actividad en `activity-pill.tsx` (fuera de este alcance).

## Verificación
`pnpm typecheck` y `pnpm lint` limpios. Una pasada visual (1440 y 390) en `/guias/conteo/2026-12-02` y `/guias/liquidacion`: sin scroll horizontal, sin errores de consola.
