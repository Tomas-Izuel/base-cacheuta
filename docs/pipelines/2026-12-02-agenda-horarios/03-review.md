# 03 — Review: horarios de Temporadas y agenda de hoy

**Veredicto: CHANGES REQUESTED**

Un bloqueante (el piso de ancho de la grilla cuenta columnas que el filtro de actividades esconde). El resto son
menores que conviene resolver en la misma pasada porque el arreglo es más corto que el código actual.

## Alcance revisado

Solo estos cambios sin commitear (el módulo de Balance del árbol de trabajo queda afuera):

- `src/views/settings/seasons-view.tsx` (+5 −29)
- `src/views/day/day-view.tsx` (+11 −4)
- `src/views/day/now-scroller.tsx` (nuevo, 30 líneas, cliente)

`eslint` sobre los tres archivos: limpio. `tsc --noEmit`: sin errores en `views/day` ni `views/settings`.
No se probó en el navegador: todo lo de abajo sale de leer el código.

## Hallazgos

### 1. Bloqueante — el piso de ancho ignora el filtro de actividades
`src/views/day/day-view.tsx:73`

`--cols-min` se calcula con `columns.length`, pero cada columna va dentro de `ActivityGate`, que devuelve `null`
cuando todas sus actividades están destildadas (`src/views/panel/activity-filter.tsx:62`). El piso queda calculado
con columnas que no están en el DOM.

Escenario: día con 10 horarios, 5 de rafting y 5 de cabalgata, todos distintos. Se destilda cabalgata. Quedan 5
columnas, pero la grilla sigue con `min-width: 130rem` (2080 px). En una pantalla de 1440 px el área útil es de
unos 1070 px: antes las 5 columnas entraban sin scroll; ahora cada una mide 416 px, se ven dos y media y aparece
scroll horizontal que no hace falta. Es una regresión justo en el caso que motivó el cambio (muchos horarios).

Arreglo sugerido: que el piso lo calcule CSS con las columnas que existen. `md:min-w-min` debería dar lo mismo
(bajo restricción de min-content los tracks `1fr` valen su mínimo, 13rem por columna presente) y además permite
borrar la variable `--cols-min`, el `style` y el import de `CSSProperties`. Hay que verificarlo en el navegador,
con y sin filtro, con y sin panel abierto.

### 2. Menor — con el filtro puesto, "Ahora" puede no encontrarse
`src/views/day/day-view.tsx:85`, `src/views/day/now-scroller.tsx:18`

El ancla es una sola columna. Si esa columna está escondida por el filtro, `querySelector` no encuentra nada y
la agenda queda en scrollLeft 0. El filtro vive en el marco y sobrevive al cambio de día, así que el caso es real.

Escenario: 15:00, cabalgata destildada, el próximo horario (16:00) es solo de cabalgata y el siguiente (17:00) es
de rafting. Al abrir Hoy se ven los horarios de la mañana, no el de las 17:00.

Arreglo sugerido: marcar con `data-now-anchor` todas las columnas desde la primera que falta (`i >= ancla`);
`querySelector` ya devuelve la primera que esté en el DOM. No suma código.

### 3. Menor — el efecto puede saltar una vez mientras la persona mira
`src/views/day/now-scroller.tsx:23`, `src/views/day/day-view.tsx:71`

`active` es dependencia del efecto y pasa de `false` a `true` cuando sale el primer horario. `now` no se refresca
solo, pero sí en cada re-render del servidor (una action que revalida la ruta).

Escenario: 11:58, primer horario a las 12:00, la persona deslizó la grilla hasta las 17:00 para cargar una reserva.
Guarda a las 12:01: la página se revalida, `active` cambia y la grilla salta sola al horario de las 14:30. Contradice
"nunca pelea con el scroll de la persona".

Arreglo sugerido: sacar la prop `active`. Que `day-view` ponga el ancla solo cuando `nowIndex > 0` y el efecto
dependa solo de `date`. Es una prop menos y un caso menos.

### 4. Nit — a verificar: scroll heredado al cambiar de día
`src/views/day/now-scroller.tsx:16`

Si Next no remonta la página al cambiar `[fecha]`, la caja conserva el scrollLeft de hoy al ir a otro día (mañana
arrancaría mostrando la tarde). Si la remonta, `date` como dependencia está de más. Verificar en el navegador cuál
de las dos pasa; no lo comprobé.

### 5. Nit — `DESIGN.md` no cuenta el comportamiento nuevo
`DESIGN.md:384`

"Grilla del día" dice que la grilla se desliza si sobran columnas, pero no que se desliza de borde a borde del área
principal ni que Hoy arranca en "Ahora". Son decisiones del usuario del 2026-12-02 y van ahí, como las de temporada
y feriado.

## Lo que se revisó y está bien

- **Ancla**: no es hoy → sin ancla y sin scroll. Ningún horario salió (`nowIndex === 0`) → no se mueve. Todos
  salieron → ancla en la última columna, que es donde está la pastilla. Correcto en los tres casos.
- **Solo con scroll horizontal**: el corte `scrollWidth <= clientWidth` deja quieto el celular (columnas apiladas).
- **Abrir una salida** no vuelve a deslizar: el efecto no depende de la salida elegida.
- **Hidratación**: el componente no lee `window` al renderizar; el salto es instantáneo, así que
  `prefers-reduced-motion` no aplica.
- **Sangrado**: `-mx-4 px-4 sm:-mx-6 sm:px-6` coincide exactamente con el `px-4 sm:px-6` del contenedor; el
  encabezado y el resumen de personas conservan su margen, como se pidió.
- **Temporadas**: la lista queda mejor que antes para lectores de pantalla (ya no hay ítems de relleno con `–`);
  cada chip dice su hora y el "Quitar" nombra hora y actividad, así que la fila de cabecera `aria-hidden` no se
  lleva nada. La columna `auto` queda alineada porque todos los botones dicen "Agregar horario". Se fueron 24
  líneas netas y dos imports.
- Capas: `NowScroller` es el único pedazo cliente, sin fetch ni modelos. Comentarios en rioplatense y con el porqué.
  Sin tests, sin dependencias nuevas.

## Bloqueantes

1. `src/views/day/day-view.tsx:73` — el piso de ancho de la grilla tiene que seguir a las columnas visibles, no a
   `columns.length` (hallazgo 1).

## Resolución (hilo principal, 2026-12-02)

- **Bloqueante, piso de ancho:** se sacó `--cols-min` (y el `style` y el import de `CSSProperties`); la grilla lleva `md:min-w-min`, así el piso sale de las columnas que se ven. Medido de nuevo con el filtro apagado a 1440, 1920 y 390: las mismas medidas (primera columna en x=344 junto al título, 24 px de aire a la derecha, sin desborde de página).
- **Ancla escondida por el filtro:** `data-now-anchor` va en todas las columnas desde la primera que falta; `querySelector` toma la primera visible.
- **Salto por `active`:** se sacó la prop; el efecto depende solo de `date`.
- **DESIGN.md:** la Grilla del día anota el borde a borde y que hoy abre en "Ahora".
- **Scroll heredado entre días:** el segmento `[fecha]` cambia de parámetro y la página se vuelve a montar; `date` queda como guarda barata.
