# 02 — Frontend (T3): tarjetas de Hoy

Las respuestas del usuario del plan mandan sobre `00-plan.md`; después se sumaron dos pedidos más (abajo).

## Archivos
- Nuevos: `src/views/day/today-cards.tsx` (fila, tarjetas Hoy y Mes), `src/views/finance/flow-card.tsx` (cliente, Ingresos y egresos), `src/views/finance/card-head.tsx` (ícono redondo + etiqueta, compartido por las tres).
- Editados: `day-view.tsx` (prop `todayFinance`, se borró `TodaySummary`), `dia/[fecha]/page.tsx`, `results-view.tsx` (exporta `VerdictBar`, gana el tramo gris), `period-text.ts` (recibe `tick` y `full`, suma `periodShort`), `daily-chart.tsx` (los importa; sin cambio visual), `globals.css` (`--chart-pending` `#8b9099`, 3,2:1 sobre blanco), `DESIGN.md` y los briefs del día y de Balance.

## Comportamiento
- Solo hoy: tres tarjetas en lugar de la frase; otros días, la línea gris.
- **Hoy**: `owedCents` en `danger` + barra por salida que debe (`-dot` de su actividad); "Todo cobrado" en `ok`; "Todavía sin reservas".
- **Mes** (cambiado por pedido del usuario, "ganancia e ingresos y egresos es redundante"): "Rentabilidad de diciembre", cifra grande = `marginPercent` ("82%", en tinta), debajo `MarginSentence` ("De cada $ 100 que entraron, quedaron $ 82."; "se perdieron" en pérdida), pastilla gris con el margen de `previousMonth` ("Del 1 al 2 de noviembre: 76%"; oculta si es null) y `VerdictBar`. Un margen negativo: "Pérdida" en `danger` sobre la cifra en tinta, sin signo. `VerdictBar` con `showKept={false}` no repite "Quedó X%" (con gris sí dice "Quedaría Y%"). Sin ingresos: "Sin ingresos todavía" en gris, "Salieron $ X" si hubo egresos, sin barra. Toda la tarjeta enlaza a `/balance`. El resultado en pesos queda solo en la tarjeta de Ingresos y egresos; la vista ya no resta ningún monto.
- **Ingresos y egresos**: Día (30) / Semana (12) con `Tabs`, sin navegar. Recharts `stackOffset="sign"`, un `<Bar>` por actividad y por categoría presentes, `radius` 4 y trazo blanco para el hueco, lo por pagar al final en gris. Cifra = `resultCents` de la ventana. Ventana en cero: "Todavía no hay movimientos".
- **Tooltip** = desglose, hecho a mano con las cifras de `series` (sin `ChartTooltipContent`, que no sabe agrupar por capa). Va al lado de la barra y se da vuelta a la izquierda cuando no entra (`allowEscapeViewBox={{ x: false, y: true }}`: recharts lo clava dentro del ancho del gráfico y lo da vuelta solo). Verificado con la última barra a 1440 y con el panel abierto: sale a la izquierda, dentro de la tarjeta y del viewport.
- **Leyenda siempre visible** (pedido del usuario, reemplaza el "sin leyenda" del plan): "Entró" con cada actividad y "Salió" con cada categoría y "Por pagar a guías" (solo las de la ventana activa; cambia con Día / Semana).
- **Barra del veredicto**: coral · gris · verde con porcentajes de la base; "Salió A%" · "Por pagar a guías B%" · "Quedaría C%"; sin gris, "Quedó"; en pérdida, coral y gris por centavos y "Por pagar a guías $ X". Balance la usa igual.
- **Responsive por contenedor** (`@container`): ≥ 56 rem tres en fila (`minmax(12.5rem,0.8fr) 1.4fr 2fr`); ≥ 36 rem Hoy y Mes juntas y el gráfico abajo; menos, una debajo de otra. El gráfico lleva `max-md:hidden` (celular: solo Hoy y Mes).
- A11y: cada tarjeta es una `section` con etiqueta; las barras partidas son `aria-hidden`; Tabs da `tablist`; el gráfico es una sola parada (`role="application"`, `tabindex=0` de recharts); tabla `sr-only` (envuelta en un `div`, si no el `table` se salía del ancho) con las cifras de la ventana.

## Decisiones
- Rango bajo la cifra: "Últimos 30 días" / "Últimas 12 semanas" en vez de `periodText` (más claro; el rango exacto queda en el `caption` de la tabla `sr-only` y las fechas en gris bajo el gráfico).
- `MarginSentence` se extrajo de `Verdict` en `results-view.tsx` y la usan Balance y la tarjeta Mes. Cambio mínimo en Balance: "quedaron / se perdieron" ahora decide por el signo de `marginPercent` y no de `resultCents` (solo difiere con una pérdida menor a 0,5%).
- `incomeBy[].activityId` puede ser `null` en los tipos: se dibuja sin capa propia y el tooltip lo llama "Otra"; con los datos reales no pasa (todo ingreso tiene actividad).

## Alto de la fila
~250 px a 1440 (el plan decía 180). Lo agrandan la pastilla de variación (cuando hay mes anterior), la leyenda de la barra del mes y la leyenda del gráfico. A 1440 con el panel abierto: 203 px las dos chicas + 345 el gráfico. A 390: 171 + 203 px, el gráfico oculto.

## Pendiente / no verificado
- Los datos locales tienen un solo día con movimiento: no se vio el gráfico con 30 barras reales ni la pastilla del margen del mes anterior (está vacío), ni el caso "Sin ingresos todavía".
- Teclado: el `svg` toma foco (`role=application`), pero en el arnés headless las flechas no abrieron el tooltip; confirmar a mano.
- El gráfico oculto en celular igual se monta (queda `display: none`); recharts puede avisar por ancho 0 en desarrollo.
- Servidor de desarrollo: Turbopack no recompiló `globals.css` con la sola edición; hizo falta otro cambio de contenido.

## Balance → Día por día (pedido aparte, 2026-12-02)
`daily-chart.tsx` pasa a `ComposedChart`: barras `income` (verde) + `Line` monotone con puntos `expense` (coral), eje Y compacto con la nueva `formatMoneyCompact` (`src/lib/money.ts`), gutter de 56 px, leyenda propia centrada abajo (la de arriba a la derecha de `results-view.tsx` se quitó). Mismos tramos, mismos `tick` / `full`, mismo tooltip con ambas cifras y mismo `role="img"` con descripción. El texto de la leyenda usa `color-mix` con negro para llegar a AA; el marcador queda en el tono puro. No se tocó la tarjeta de Hoy.

## Revisión (03-review.md), una pasada
- `panel-frame.tsx`: el `aside` queda como columna estirada y el interior es `sticky top-0 max-h-dvh overflow-y-auto` (era `h-dvh` en la columna: el documento medía encabezado + 100dvh y un día corto dejaba bajar hasta el blanco).
- Tooltip del gráfico: anclado en y al gráfico (`position={{ y: 0 }}`); en fila baja, apilado sube (`-translate-y-full` con `mt-24`, variante de contenedor `@4xl`); el giro a la izquierda sigue. Tramos vacíos tienen tooltip ("Sin movimientos"): `rowOf` siempre escribe `pending`. Límite: un desglose con muchas capas (más de unas 12 filas) puede pasar los ~330 px de arriba cuando está apilado.
- Día / Semana: pestañas de 44 px (`h-11`, lista `h-auto`). Un solo `TabsContent` con el valor activo: la pestaña inactiva no lleva `aria-controls` (el patrón de Tabs pide uno por pestaña; acá el panel es el mismo gráfico y es aceptable).
- Código: sin ramas de `activityId` nulo; `ResultWord` (junto a `VerdictBar`) y `FIGURE` (en `card-head.tsx`) compartidos; `tick` / `full` ahora `bucketTick` / `bucketLabel`; colores de fondo por token; `todayWindows` sin valor por defecto.
- `agenda-header.tsx`: en celular el control Día / Mes se alinea a la derecha, así el hueco de "Volver a hoy" (invisible en hoy) no lo deja corrido al medio.
- La leyenda de "Día por día" con el color de la serie es una excepción pedida por el usuario, registrada en DESIGN.md.
