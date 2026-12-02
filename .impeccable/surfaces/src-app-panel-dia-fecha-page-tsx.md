---
version: 1
slug: "src-app-panel-dia-fecha-page-tsx"
primary_target: "src/app/(panel)/dia/[fecha]/page.tsx"
related_targets: ["src/views/day/day-view.tsx","src/app/(panel)/reservas/[id]/page.tsx","src/views/payments/payment-form.tsx"]
---

# Vista del día

**Modo**: Operate. Es la pantalla de todos los días; `/` redirige acá con la fecha de hoy en hora argentina.

**Tarea**: a primera hora y durante el día, saber cuánta gente sale en cada horario y actividad, quién debe plata y cobrarle sin perderse; cargar una reserva en la salida correcta en un toque. Lo que la oficina marcó como difícil (2026-12-02): **cobrar y ver la plata** y **entender el día**. Referencias que ya usan sin problema: **Google Calendar y WhatsApp**.

**Contenido**: todas las reservas del día, separadas por horario y distinguidas por actividad, con titular, contacto, pasajeros, adicionales, estado, estado de pago y saldo. Cupo "ocupados de cupo" con aviso de excedido. Lo pendiente: por verificar, vencidas y salidas excedidas.

**Estados**: día sin salidas, salida de plantilla sin reservas, salida excedida, reserva por verificar o vencida, pagado o con saldo, salida que ya salió.

**Referencia visual del usuario (2026-12-02, "maybe smt like this")**: una app de agenda tipo "Skejulio Calendar". Panel izquierdo gris muy claro con el nombre arriba, un mini calendario del mes (flechas ‹ ›, días en grilla, el día elegido en círculo negro relleno) y debajo listas con casillas para filtrar calendarios. Área principal blanca con un control segmentado Día / Semana / Mes arriba, columna de horas a la izquierda (8 AM, 9 AM…), líneas horizontales finas por hora, y tarjetas de evento con fondo pastel (lila, verde menta, celeste) de radio ~16 px: arriba una pastilla blanca con ícono y nombre de la herramienta y un botón "⋯", después el título en semibold, una descripción gris de dos líneas y un pie con "Team" y avatares superpuestos. La hora actual es una pastilla negra con texto blanco ("11.20 AM") sobre la columna de horas y una línea negra fina que cruza la grilla. Mucho aire, tipografía grotesca limpia, sin sombras fuertes.

**Rechazado**: la banda con degradé y cuatro cifras, las tarjetas de vidrio (Liquid Glass) y la maqueta "tablero" con celdas de cupo y columna "Para resolver" (2026-12-02: "feo y complejo de entender").

## Direction contract

THESIS: el día es una agenda, como la vista de un día de Google Calendar: las horas bajan por la izquierda y cada salida es un bloque del color de su actividad. La reserva se abre al costado como una conversación de WhatsApp, con la plata arriba. Rechaza el panel de cuatro cifras sueltas iguales (en hoy, tres tarjetas con un dibujo distinto cada una: Resumen de Hoy).

OWN-WORLD: la referencia de agenda del usuario. Cromo gris muy claro #F4F5F7 en el panel izquierdo, área de trabajo blanca, tinta #1F2328, líneas de hora de 1 px #ECEDEF, sin vidrio ni degradés. Selección y "ahora" en negro (día elegido en círculo negro; pastilla negra con la hora y línea negra fina); el naranja de marca #C4470F marca la acción principal de cada pantalla ("Nueva reserva", "Cobrar", "Guardar"); todo lo demás va en contorno o tinta (decisión del usuario 2026-12-02, tras la revisión final). Salidas como tarjetas de evento pastel por actividad (radio 16 px): pastilla blanca con el pictograma y la actividad, "⋯", el título "14 de 24 personas", la deuda de la salida, y al pie las iniciales superpuestas de los titulares. Plata: "Debe $ X" en rojo #B42318, "Todo cobrado" en verde con tilde. Plus Jakarta Sans, números tabulares.

STORY: abre Hoy y ve las tres horas con sus bloques ("Rafting · 14 de 24 · Debe $ 117.600"); toca un bloque y al costado aparece la lista de reservas de esa salida como chats (iniciales, nombre, personas, lo que debe); toca una y ve arriba Total, Pagado y Falta con un solo botón "Cobrar $ X".

FIRST VIEWPORT: panel izquierdo (escritorio): logo y "Base Cacheuta", "Nueva reserva", mini calendario del mes con el número de reservas de cada día en una píldora chica en la esquina superior derecha (tope "+99"; elegir un día navega a ese día; es también el calendario), las actividades con su punto de color y casilla para filtrar, y abajo el menú (Hoy, Guías, Ajustes) y la sesión. Arriba del área: la fecha grande con ‹ Hoy › y el control Día / Mes. La grilla (decisión del usuario 2026-12-02): **los horarios son las columnas, uno al costado del otro** (12:00 | 14:30 | 17:00, con las personas de cada uno en la cabecera), y **las actividades de cada horario van apiladas** dentro de su columna, como los eventos de un día en la referencia; las salidas vacías son celdas fantasma "+ Agregar". La pastilla negra de "ahora" marca el horario actual y lo ya salido se atenúa. Derecha: panel de la salida elegida con sus reservas como chats. "Nueva reserva" y "+ Agregar" abren un **cajón lateral** en escritorio (ruta interceptada), sin salir del día. Celular: un bloque por horario apilado, la tira de la semana arriba, y la tarjeta abre la salida a pantalla completa.

FIRST VIEWPORT, agregado (decisión del usuario 2026-12-02): el mini calendario pinta de un azul pálido continuo (#E3EEFB, banda como de selector de rango) los días de cada temporada y trae una leyenda de texto debajo; la agenda avisa con un toast (id fijo "season") al llegar y cada vez que cambia la temporada a la vista, "Fuera de temporada" incluido. Vive en el FIRST VIEWPORT sin cambiar su composición.

FORM: vista de un día de Google Calendar con panel de conversación estilo WhatsApp; puesto 1 de la lista propia (elección de impeccable, la eligió el usuario); seed key 09f0daae. Firma: la salida como bloque de agenda con su ocupación y su deuda, y la línea de "ahora".

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Resumen de Hoy (pedido del usuario, 2026-12-02; reescrito el mismo día)

Primero fue una frase; el usuario la rechazó ("no quiero eso en texto") y pidió una fila de tarjetas de cifras como una captura de KPI (tarjeta blanca redondeada, ícono redondo arriba a la izquierda, etiqueta gris, cifra grande, pastilla chica de variación), pero con componentes distintos y con barras apiladas en capas para ingresos y egresos. Solo en el día de hoy; en otros días queda la línea gris de personas. Detalle de cada tarjeta, la leyenda siempre visible del gráfico y las reglas de responsive en DESIGN.md → Resumen de Hoy.

- **Tres tarjetas, tres dibujos**: Falta cobrar hoy (las tres salidas que más deben, con "y N más") · Rentabilidad de diciembre (el margen en %, "de cada $ 100 quedaron $ X", el margen de los mismos días del mes anterior (una pérdida se lee con "Pérdida" en rojo sobre la cifra en tinta) y la barra salió / por pagar a guías / quedó; enlace a Balance; el resultado en pesos va solo en el gráfico) · Ingresos y egresos (Día / Semana, barras apiladas con signo en tres capas: entró, salió, por pagar a guías; leyenda de una línea siempre visible, tooltip en dos columnas como desglose por actividad y categoría).
- **Celular**: solo Hoy y Mes; el gráfico se esconde por debajo de `md`. Con el panel de la salida abierto, las dos chicas arriba y el gráfico debajo a todo el ancho (por contenedor).
- **Datos**: `getDay` trae `todayFinance` (mes, mismos días del mes anterior, 30 días, 12 semanas), todo de `finance_summary`. Lo que falta cobrar sigue saliendo de `day_schedule.owedCents`. La vista no suma ni resta plata: el margen y su comparación salen de `marginPercent`.
- **Rechazado**: cuatro tarjetas iguales "número + etiqueta + sparkline", dibujos que no salgan de un dato, un resultado en pesos repetido en dos tarjetas.
