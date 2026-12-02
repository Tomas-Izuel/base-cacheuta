---
version: 1
slug: "src-app-panel-balance-page-tsx"
primary_target: "src/app/(panel)/balance/page.tsx"
related_targets: ["src/app/(panel)/balance/ingresos/page.tsx","src/app/(panel)/balance/egresos/page.tsx","src/views/finance/"]
---

# Balance

**Modo**: Operate. La familia mira cómo va el negocio; la oficina carga los gastos.

**Tarea** (decisión del usuario, 2026-12-02): "ver la rentabilidad y los gráficos de ingresos y egresos". La pregunta de la pantalla es una sola: **¿ganamos plata en este período, y con qué?** La ganancia se ve en total y por actividad. Cargar un egreso es la acción principal.

**Contenido**: ingresos (pagos de reservas no anulados, por lo cobrado) y egresos (gastos cargados y pagos a guías) del período; gastos por categoría; ingresos por actividad; la serie día por día; la rentabilidad por actividad con la fila "General" para lo que no se cargó a ninguna. Cómo entró lo cobrado, por medio de pago y por cuenta. Resultados filtrable por actividad. Dos listas filtrables (Ingresos, Egresos) con CSV.

**Estados**: período sin movimientos, período con ingresos y sin egresos (o al revés), pérdida, bajadas de guías sin liquidar (no son egreso todavía), categoría sin gastos (en gris, monto $ 0), egreso anulado (tachado, con motivo).

**Referencia visual del usuario (2026-12-02, grabación)**: una dona de gastos por categoría con segmentos gruesos de puntas redondeadas separados por un hueco, un ícono por segmento, el total al centro (compacto, "$173,9 M", desde 10 millones; el monto exacto en el title y en la lista); al pasar o tocar un segmento los demás se apagan y el centro muestra esa categoría. Se adapta al modo claro de DESIGN.md (`docs/referencias-ui.md`).

## Direction contract

THESIS: el balance es una frase que se lee, no un tablero: "Del 1 al 30 de noviembre ganamos $ 1.230.000. De cada $ 100 que entraron, quedaron $ 25". Debajo, dos donas responden "en qué se fue" y "de dónde entró", y una tabla dice qué actividad deja plata.

OWN-WORLD: el mismo mundo del panel (cromo #F4F5F7, blanco, tinta #1F2328, Plus Jakarta Sans, números tabulares, radio 16 px). Suma una tercera familia de color, **categorías de gasto**, pasteles saturados distintos de los de actividad y de los de estado (ver DESIGN.md, The Three Families Rule). Entró en verde #2F9E63, salió en coral #E2766A, solo en el gráfico día por día y en la barra salió/quedó.

STORY: abre Balance en "Este mes"; lee la frase y la barra; ve que sueldos es el segmento más grande, lo toca y el centro dice "Sueldos $ 420.000 salieron"; baja a la tabla y ve que Cabalgata deja $ 38 de cada $ 100 y Rafting $ 22. Si hay bajadas sin liquidar, un aviso ámbar le dice que la ganancia todavía no las descuenta, con "Ir a Liquidación".

FIRST VIEWPORT: título "Balance" y, a la derecha, "Cargar egreso" (naranja, la acción principal). Debajo el control segmentado Resultados · Ingresos · Egresos (el mismo de Guías). Las pastillas de período (Este mes, Mes pasado, Temporada, Este año, Elegir fechas), la elegida en tinta. La tarjeta veredicto: el rango del período en gris, "Ganancia $ X" (o "Pérdida $ X" en `danger`) grande, la frase de entró/salió y la barra partida salió / por pagar a guías / quedó (el gris `chart-pending` solo si hay bajadas sin liquidar; la leyenda dice "Quedaría" y, en pérdida, el gris se pesa en pesos). La misma barra aparece en la tarjeta del mes de Hoy.

FILTRO: debajo de los atajos de período y arriba del veredicto, el selector "Actividad" (Todas / una). Con una actividad el veredicto, el aviso y las donas son solo de ella; se ocultan "De dónde entró" y la rentabilidad; el veredicto aclara que no cuenta los gastos generales y enlaza a Egresos `?actividad=0`. No viaja entre pestañas.

DEBAJO: aviso de bajadas sin liquidar (si hay). Dos tarjetas lado a lado en escritorio, apiladas en celular: "En qué se fue" (dona de egresos por categoría + lista de las ocho categorías como botones `aria-pressed`, Otros en gris si es $ 0) y "De dónde entró" (dona de ingresos por actividad, con el `-dot` de cada actividad). "Cómo entró" (sin filtro, ancho completo; con actividad, en el hueco de "De dónde entró"): una lista, sin colores, un bloque por medio (ícono, nombre, monto, % de lo que entró, N cobros) con sus cuentas debajo, y cada medio enlaza a Ingresos. "Día por día": barras de lo que entró y línea suave con puntos de lo que salió, ejes con pesos compactos (gutter de 56 px), leyenda centrada abajo. "Rentabilidad por actividad": tabla Entró · Salió · Quedó · Margen (porcentaje entero, "95%", en el tono de la plata; la frase "De cada $ 100…" queda en el veredicto), con la fila General y el total con borde de tinta; en celular cada actividad es un bloque apilado con el margen al lado del Quedó. La pastilla de cada actividad enlaza a Resultados filtrado por ella.

DONA: SVG a mano, un `<circle>` por segmento (r 116, trazo 40, `stroke-linecap="round"`, `stroke-dasharray` del largo del segmento con hueco de trazo + 10, rotada −90°). Solo el ícono en cada segmento, en tinta; nunca el monto encima. El centro pasa a formato compacto desde 10 millones de pesos. Elegir un segmento (o su fila) apaga los demás a #E8E9EC y el centro muestra nombre, monto y "salieron"/"entraron"; sin elección, el total. La lista es la fuente accesible; la dona es `aria-hidden` salvo su título. Con un solo segmento, círculo entero sin hueco; sin datos, anillo gris y "Sin gastos en el período".

INGRESOS / EGRESOS: misma cabecera y período; filtros (actividad, medio o categoría) en una fila; tabla paginada de 50 con fecha, detalle, actividad, medio o categoría y monto; "Descargar CSV" en contorno, con la misma consulta. Egresos: los anulados tachados con su motivo y el botón "Anular" (diálogo con motivo, el mismo de Guías). Los pagos a guías aparecen como egresos de Sueldos, sin "Anular" (se anulan en Liquidación).

FORM: la frase-veredicto con la barra partida, y la dona de la grabación. Comp: `.impeccable/comps/balance.html` (`balance-desktop.png`, `balance-mobile.png`, `balance-pick.png`).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict and DESIGN.md.
