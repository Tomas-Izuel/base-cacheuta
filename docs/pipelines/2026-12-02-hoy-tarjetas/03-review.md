# 03 — Revisión: tarjetas de Hoy

**Veredicto de la primera pasada: CHANGES REQUESTED** (veredicto final al pie: APPROVED)

Dos motivos: el tooltip del gráfico se corta contra el borde de abajo del viewport en tamaños de notebook con el panel
abierto (pedido explícito del usuario: nunca fuera del viewport), y el árbol cambió mientras se revisaba (tarjeta Mes,
`daily-chart.tsx`, `money.ts`), así que hay código y documentos que esta revisión no cubre.

## Resumen

- Revisado: el diff sin commitear al momento del pedido (16 archivos modificados, 188+/179−, más `today-cards.tsx`,
  `flow-card.tsx`, `card-head.tsx`, `date-stepper.tsx` y la migración `20261202210556_finance_summary_layers.sql`).
- `pnpm typecheck`: pasa. `pnpm lint`: 0 errores (3 avisos en `.impeccable/comps/`, ignorado).
- Medido en Chromium headless a 1440×900, 1366×768, 1280×720, 1024×768, 800×900 y 390×844, con y sin `?salida=20`.
  No se probó Safari ni un iPad real.
- **No revisado** (cambió durante la revisión): la tarjeta Mes nueva ("Rentabilidad de diciembre"), `MarginSentence`,
  el rediseño de `daily-chart.tsx` (barras + línea, leyenda propia) y `formatMoneyCompact` en `src/lib/money.ts`.

## El reporte del scroll vertical ("termina scrolleando a una parte totalmente vacía")

**Causa más probable: `src/views/day/panel-frame.tsx:27`, y es anterior a este diff** (commit `5128236`).

El panel de la salida es `sticky top-0 h-dvh overflow-y-auto` dentro del `div.flex` de `day-view.tsx:53`, que está
**debajo** del `AgendaHeader`. El documento mide entonces, como mínimo, encabezado + 100dvh. Con el panel abierto:

- Al cargar, el panel (y su barra de scroll) arranca en y = 84 y termina en y = 984 con un viewport de 900: sale del
  viewport por abajo. A 1024 px de ancho el encabezado mide 141 px y sale 141.
- Si el contenido de la izquierda es más corto que el viewport, la página igual se desplaza esos 84 / 141 px y lo que
  aparece es blanco. Medido simulando un día corto con el panel abierto: `docH` 984 contra `vh` 900 a 1440; 909 contra
  768 a 1024. El contenido terminaba en y = 550.

Por qué no se reprodujo en `/dia/2026-12-02?salida=20`: hoy las tarjetas nuevas (203 + 345 px con el panel abierto)
hacen la columna izquierda más alta que el viewport y tapan el problema. Se ve en cualquier día que no sea hoy con una
salida abierta y pocos horarios.

**Arreglo concreto:** que el panel no fuerce 100dvh de alto en el flujo. El `aside` queda como columna estirada (ancho,
`shrink-0`, borde izquierdo) y adentro un `div` con `sticky top-0 max-h-dvh overflow-y-auto`. Así la fila mide lo que
mide el contenido, y solo crece si el panel tiene muchas reservas (y en ese caso el scroll muestra reservas, no blanco).

Descartados, con medición:

| Sospechoso | Resultado |
|---|---|
| `sr-only` alrededor del `<table>` (`flow-card.tsx:178`) | El envoltorio mide 1×1 con `overflow: hidden` y recorta la tabla (368 px de ancho adentro). No suma alto ni ancho al documento. Es un bloque absoluto con overflow oculto: Safari lo recorta igual. |
| Tooltip de recharts con `allowEscapeViewBox` y: true | Inactivo mide 0 de alto (el contenido devuelve `null`): no deja alto fantasma. Activo sí se sale del viewport: ver hallazgo 1. |
| `overflow-x-auto` de `NowScroller` (`day-view.tsx:76`) | Sin scroll vertical interno en ningún tamaño medido. |
| Gráfico oculto en celular, fila del botón `invisible` | No agregan alto desplazable. |
| `min-h-dvh` del marco | Correcto. |

Segundo candidato, también anterior al diff: la parte de arriba del menú lateral (`src/views/panel/app-shell.tsx:35`,
`overflow-y-auto`) tiene scroll interno de 108 px a 1440×900 y de 288 px a 1280×720. Muestra contenido real (la lista
de actividades), no blanco, pero es un scroll vertical interno que puede confundirse con el reportado.

## Hallazgos

### 1. Mayor — el tooltip se corta contra el borde de abajo del viewport
`src/views/finance/flow-card.tsx:157-162`

El giro a la izquierda en las barras de la derecha funciona (medido a 1440, 1024 y 800, con y sin panel: siempre dentro
de la tarjeta). El problema es vertical: con `allowEscapeViewBox.y = true` recharts no da vuelta ni limita en y.

- 1366×768 con el panel abierto: el gráfico queda en y 539–635 y el tooltip en 597–869. Los últimos 101 px quedan
  fuera del viewport.
- 1280×720 con el panel abierto: 260 px fuera.
- Con un solo renglón de ingreso y uno de egreso el tooltip ya mide 272 px. Con 6 actividades y 8 categorías pasa de
  500.

Escenario: la oficina tiene una salida abierta en una notebook de 1366×768, pasa el mouse por la barra de ayer y no
llega a leer "Resultado" ni "Por pagar a guías" sin desplazar la página (y al desplazar pierde el hover).

Arreglo sugerido: fijar el tooltip al gráfico (`position={{ y: 0 }}`) y decidir la dirección con una variante de
contenedor en la raíz de `FlowTooltip`, que ya vive dentro del `@container`: en fila (`@4xl`) hacia abajo, donde sigue
la agenda; apilado, hacia arriba (`-translate-y-full`), donde hay unos 330 px de tarjetas. Si el desglose puede pasar
de ~300 px, partirlo en dos columnas (Entró | Salió).

### 2. Menor — los tramos vacíos no muestran tooltip; "Sin movimientos" es código muerto
`src/views/finance/flow-card.tsx:24-30, 64, 68, 89`

Recharts esconde el tooltip cuando el `payload` viene vacío (`Tooltip.js:144`, `hasPayload`). Una fila sin ninguna
clave de barra no genera payload, así que `FlowTooltip` nunca llega a la rama `empty`. Medido: sobre un día sin
movimientos aparece la banda gris del cursor y ningún texto. Con teclado pasa lo mismo: las flechas recorren 28
tramos mudos antes de llegar al 1 y 2 de diciembre (en los tramos con datos el teclado sí funciona, verificado).

Arreglo: en `rowOf`, escribir siempre `row.pending = -item.pendingGuideCents` (0 si no hay). Todas las filas tienen
payload y la rama "Sin movimientos" empieza a servir. Si no se quiere eso, borrar la rama.

### 3. Menor — el control Día / Semana mide 36 px de alto donde se toca
`src/views/finance/flow-card.tsx:127-132`

La lista mide 44 px pero cada pestaña mide 36 (`h-full` dentro de `p-1`). La tarjeta se ve desde `md`, o sea en iPad.
`segmented-nav.tsx:34` usa `h-11` por opción. Arreglo: `h-auto` en la lista y `h-11` en cada pestaña, como el control
que imita.

### 4. Menor — ramas para un `activityId` nulo que el tipo y el esquema excluyen
`src/views/finance/flow-card.tsx:26, 75, 115, 210`

`series[].incomeBy[].activityId` es `number` en `types.ts` y `private.income_entries` sale de joins internos con
`departures.activity_id NOT NULL` (verificado en la base local). Sobran el `!== null` de la línea 26, el ternario con
`var(--category-otros)` de la 75, el `.filter` de la 115 y los `?? "Otra"`. Borrarlos.

### 5. Menor — tres copias de "Ganancia / Pérdida / Resultado" y dos de la cifra de 28 px
`src/views/finance/flow-card.tsx:119, 143-144` · `src/views/finance/results-view.tsx` (`Verdict`) · `src/views/day/today-cards.tsx:14`

La palabra con su tono está escrita igual en `Verdict` y en `FlowCard`. La clase de la cifra está como constante
`FIGURE` en `today-cards.tsx` y otra vez como literal en `flow-card.tsx:144`. Arreglo: un componente chico exportado
junto a `VerdictBar` (palabra + tono) y exportar `FIGURE` desde `card-head.tsx`, que ya comparten las tres tarjetas.

### 6. Menor — documentos desfasados con el código
`DESIGN.md` ("Resumen de Hoy", Balance → Día por día) · `.impeccable/surfaces/src-app-panel-dia-fecha-page-tsx.md` · `02-frontend.md`

Describen la pastilla de variación en pesos y "la única cuenta de plata de la vista es la resta de los dos
resultados"; la tarjeta Mes ya no hace esa resta. D17 del plan dice que "Día por día" no cambia y está cambiando.
Actualizar los tres junto con el código.

### 7. Detalles

- `src/views/finance/flow-card.tsx:118, 132`: `stroke: "#ffffff"` y `bg-white` a mano; usar `var(--background)`.
- `src/views/finance/flow-card.tsx:148`: un solo `TabsContent` con `value={tab}`; la pestaña inactiva queda sin
  `aria-controls`. Funciona, pero no es el patrón de Tabs. Aceptable si se deja anotado.
- `src/views/finance/period-text.ts`: `tick` y `full` ahora son exportados con nombres que no dicen nada fuera del
  archivo (`bucketTick`, `bucketLabel`); línea en blanco de más al final.
- `src/lib/period.ts:27`: el valor por defecto `today = todayInArgentina()` no lo usa nadie (el único llamador pasa
  la fecha).
- `src/views/day/agenda-header.tsx:78` a 390 px en hoy: el botón invisible ocupa 133 px a la izquierda del control
  Día / Mes, que queda corrido al medio sin motivo visible. No rompe nada.
- `src/views/day/today-cards.tsx:70`: mayúscula inicial con `replace`; el resto del repo usa `first-letter:uppercase`.

## Para el cambio de la tarjeta Mes (lo que tiene que respetar)

- Sin cuentas de plata en la vista: la versión nueva no resta centavos, bien. `MarginSentence` multiplica el
  porcentaje por 100 para escribir "$ 82": es la misma frase de Balance, que quede en un solo lugar.
- Margen negativo: hoy la cifra sale "-35%" en tinta bajo la etiqueta "Rentabilidad". Que se lea como pérdida (palabra
  en `danger`, cifra en tinta, signo menos tipográfico), igual que Balance.
- "82%", "quedaron $ 82" y "Quedó 82%" de la leyenda de `VerdictBar` dicen lo mismo tres veces en la misma tarjeta.
- `previousMonth.marginPercent === null` esconde la comparación: correcto, cubre mes anterior sin ingresos.
- Sin ingresos: "Sin ingresos todavía" y sin barra: correcto (`VerdictBar` devuelve `null`).
- La tarjeta entera es un enlace: mantener el foco visible (lo da el `:focus-visible` global) y que el texto del
  enlace no supere dos frases.
- Texto de 16 px o más y familias de color: ningún tono de categoría ni de actividad en esta tarjeta.

## Bloqueantes

1. Hallazgo 1: el tooltip dentro del viewport a 1366×768 y 1280×720 con el panel abierto.
2. Volver a revisar lo que cambió durante esta revisión (tarjeta Mes, `daily-chart.tsx`, `money.ts`) con los
   documentos al día (hallazgo 6). En `daily-chart.tsx`, mirar en particular el texto de la leyenda pintado con el
   tono del gráfico: DESIGN.md reserva el color en texto para las palabras de plata.

Para decidir aparte: el scroll en blanco de `panel-frame.tsx:27` es anterior a este diff. Es el reporte del usuario y
el arreglo es chico; puede ir en este commit o en uno propio.

## Lo que está bien

- **Migración**: comparada renglón por renglón con la anterior. Mismas claves y valores; solo suma `incomeBy`,
  `expenseBy`, `pendingGuideCents` por tramo y `pendingGuidePercent`. Sigue con `is_admin()`, `security definer`,
  `search_path = ''`. `create or replace` conserva los permisos: `anon` recibe "permission denied", `authenticated`
  ejecuta, sin grant a `public`. Invariantes verificadas en local para mes, 30 días, 12 semanas, mes anterior vacío y
  año: Σ capas = total por tramo, Σ `pendingGuideCents` de los tramos = el de arriba, 30 tramos de día y 12 de semana
  desde lunes, `pendingGuidePercent` nulo sin ingresos.
- **Plata**: centavos enteros de punta a punta; ninguna suma en TypeScript. La barra del veredicto pesa con
  porcentajes de la base y la leyenda suma 100 (`100 − margen` + pendiente + `margen − pendiente`). Pérdida, margen 0
  y tope del pendiente dan una barra coherente.
- **Capas**: las vistas no importan modelos (solo tipos y `finance.schema`), el controller verifica el rol antes de
  todo y un día que no es hoy no llama a `finance_summary`. Ventanas en hora argentina.
- **Encabezado**: `DateStepper` y `BackToNow` reemplazan dos copias del mismo `nav`. El botón `invisible` sale del
  orden de tabulación y del lector de pantalla y no corre nada.
- **Accesibilidad**: barras decorativas `aria-hidden`, tabla `sr-only` con las 30 filas, gráfico en una sola parada
  de tabulador, leyenda siempre visible.
- **Responsive**: sin desborde horizontal en ningún tamaño medido; el gráfico se esconde en celular.
- Sin restos de `TodaySummary` ni de `monthResult`.

---

# Re-review (2026-12-02)

**Veredicto final: APPROVED**

Revisado el árbol actual completo, incluido lo que antes quedó afuera. `pnpm typecheck` pasa; `pnpm lint` 0 errores
(los mismos 3 avisos en `.impeccable/comps/`). Medido de nuevo en Chromium headless con mi propio arnés, sin apoyarme
en las capturas del agente. Safari y un iPad real siguen sin probar.

## Bloqueantes anteriores

| # | Estado | Evidencia |
|---|---|---|
| 1. Tooltip fuera del viewport | Resuelto | `flow-card.tsx:70, 165`. Apilado, 1366×768 con panel: tooltip en y 371–643 (antes 597–869). En fila, 1440 y 1366: y 165–437. En x, siempre dentro de la tarjeta. A 1280×720 con panel termina en y 754, igual que el propio gráfico, que ya está bajo el pliegue: no baja más que la barra que se mira. |
| 2. Código sin revisar y documentos desfasados | Resuelto | Revisados tarjeta Mes, `MarginSentence`, `ResultWord`, `VerdictBar showKept`, `daily-chart.tsx` y `formatMoneyCompact`. `DESIGN.md`, los dos briefs y `02-frontend.md` describen lo que hay. |

## Scroll en blanco (`panel-frame.tsx`)

Resuelto. Día que no es hoy con `?salida` (`/dia/2026-12-20?salida=4`): el documento mide exactamente el viewport a
1440×900, 1024×768 y 1280×720, sin scroll. Panel largo (simulado con 40 renglones): el interior se limita a 100dvh y
desplaza por dentro (`scrollHeight` 2809 contra 900).

Queda un resto menor: con panel largo y columna izquierda corta, la página todavía baja lo que mide el encabezado (85
px; 142 a 1024). Lo que aparece es más panel, no blanco a la derecha. No bloquea.

## Lo nuevo

- **Tarjeta Mes** (`today-cards.tsx:64-105`): sin cuentas de plata. Margen negativo: "Pérdida" en `danger` y la cifra
  en tinta sin signo, como Balance. Sin ingresos no hay barra ni comparación. `showKept={false}` saca el "Quedó X%"
  repetido y lo conserva como "Quedaría" cuando hay gris. Correcto.
- **`MarginSentence` / `ResultWord`** (`results-view.tsx:84-99`): una sola versión de cada uno, usadas por Balance,
  la tarjeta Mes y `FlowCard`. `FIGURE` sale de `card-head.tsx`.
- **`daily-chart.tsx`**: barras + línea monotone, cifras de `series` sin recalcular. Leyenda con texto en el tono de
  la serie: 9,87:1 (Entró) y 9,08:1 (Salió) sobre blanco, 16 px. Cumple AA y la excepción está en `DESIGN.md:346`. Es
  `aria-hidden` y el gráfico tiene `role="img"` con descripción. Sin desborde horizontal a 390.
- **`formatMoneyCompact`** (`money.ts:14-19`): solo formato de eje; divide para mostrar, no para calcular.
- **Resto de los hallazgos**: tramos vacíos muestran "Sin movimientos" (hover verificado); pestañas de 44 px; ramas
  de `activityId` nulo borradas; `bucketTick` / `bucketLabel`; `todayWindows` sin valor por defecto.

## Menores que quedan (no bloquean)

- `today-cards.tsx:86`: `ResultWord cents={marginPercent}` recibe un porcentaje en una prop llamada `cents`. Funciona
  por el signo; el nombre engaña.
- `02-frontend.md:26` todavía nombra "la pastilla de variación" al explicar el alto de la fila.
- A 1024×768 el aviso de temporada (toast, anterior a este diff) tapa el extremo derecho del gráfico y se queda con el
  hover de las últimas barras mientras está a la vista.
- `flow-card.tsx:153`: la pestaña inactiva sigue sin `aria-controls`.
- Ejes de "Día por día" en 14 px: ya estaba así antes de este diff.
