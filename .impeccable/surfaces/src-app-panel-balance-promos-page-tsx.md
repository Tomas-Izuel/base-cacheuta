---
version: 1
slug: "src-app-panel-balance-promos-page-tsx"
primary_target: "src/app/(panel)/balance/promos/page.tsx"
related_targets: ["src/views/finance/promos-view.tsx", "src/views/finance/promo-chart.tsx", "src/views/finance/balance-chrome.tsx"]
---

# Balance: Promos

**Modo**: Operate. Hereda la dirección de `src-app-panel-balance-page-tsx.md` (mismo cromo, período en la dirección, mismas tarjetas `surface`); no se reabre.

**Tarea**: ver cómo le fue a cada promo en el período, sin que la pantalla diga si "valió la pena". Compara y deja la conclusión a quien mira.

**Contenido** (una tarjeta por promo, las que vendieron primero): nombre, qué incluye y precio corto; arriba, grande, ventas de la promo y personas; después Vendido, A precio de lista, Diferencia con la lista (si la promo salió más cara que la lista: "Se cobró $ X más que la lista", en tono de aviso), Cobrado, Comisiones y "Quedó (cobrado menos comisiones)". Un gráfico de barras: período anterior contra este período partido en sin promo y con promo (descripción con los tres números para el lector de pantalla y leyenda con los números) y una frase armada con esos números. Sin ventas: "Sin ventas en este período." Sin promos: aviso con enlace a Ajustes, Promos.

**Pie fijo**: "Esto compara, no prueba que la promo haya traído más gente: cambian también la temporada, los feriados y el clima. Los egresos no se reparten por promo, así que 'Quedó' no es la ganancia final."

**No**: semáforos, "rentable" / "no rentable", más gráficos, egresos imputados, CSV.

**Celular**: cuatro pestañas no entran en 360 px; la fila de pestañas se desliza. Las tarjetas se apilan; los datos en una columna.
