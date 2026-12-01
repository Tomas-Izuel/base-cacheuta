---
version: 1
slug: "src-app-panel-dia-fecha-page-tsx"
primary_target: "src/app/(panel)/dia/[fecha]/page.tsx"
related_targets: ["src/views/day/day-view.tsx"]
---

# Vista del día

**Modo**: Operate. Es la pantalla de todos los días; `/` redirige acá con la fecha de hoy en hora argentina.

**Tarea**: a primera hora y durante el día, saber cuánta gente sale en cada horario y actividad, quién debe plata y qué hay que resolver; cargar una reserva en la salida correcta en un toque.

**Contenido** (pedido de la clienta): todas las reservas del día, separadas por horario y distinguidas por actividad, con titular, contacto, pasajeros, adicionales, estado, estado de pago y saldo. Cupo "ocupados de cupo" con aviso de excedido. Panel "Para resolver": por verificar, vencidas y salidas excedidas.

**Estados**: día sin salidas, salida de plantilla sin reservas, salida excedida, reserva por verificar o vencida, pagado o con saldo.

## Direction contract

THESIS: el día como horario de salidas, con la marca como banda de trabajo. Rechaza el dashboard genérico de métricas sueltas y gráficos de adorno: cada número de la banda es una pregunta de la mañana.

OWN-WORLD: banda superior con el degradé del logo (naranja profundo #C4470F a bordó #76164E) y esquina superior derecha más redondeada que el resto, eco de la mancha del logo. Fondo cálido #F7F3F2, tarjetas blancas de radio grande con sombra suave. Fugaz One solo para la fecha y las horas; Work Sans para todo lo demás, con números tabulares. Cada actividad tiene un color estable (pastilla y barra de cupo).

STORY: la persona ve la fecha, cuántas salidas y pasajeros hay, cuánto falta cobrar y cuántas cosas revisar; baja por los horarios y ve quién debe; toca "Nueva reserva" o "Agregar reserva a esta salida".

FIRST VIEWPORT: banda a todo el ancho del contenido con la fecha grande arriba a la izquierda, debajo Anterior, Hoy y Siguiente; "Nueva reserva" en blanco a la derecha (debajo en celular); cuatro cifras en fila (2×2 en celular). Debajo, columna de horarios con la hora grande a la izquierda y las tarjetas de salida; "Para resolver" a la derecha en pantallas anchas y antes de los horarios en celular.

FORM: estructura elegida por Tomás (inspiración "Luma Clinic" de `docs/ui inspo/`), sin sorteo de concept-seed: dirección fijada por el usuario. Firma: la columna de horarios en ritmo de horario de salidas, con la hora en Fugaz One.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
