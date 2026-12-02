# 03 — Revisión: Resumen de Hoy

**Veredicto: CHANGES REQUESTED**

Dos arreglos de presentación en `TodaySummary` (una clase cada uno, más o menos). Datos, capas, permisos y SQL están bien.

## Alcance revisado

Solo el cambio "Resumen de Hoy" del árbol sin commitear (el módulo Balance lo cubre otra revisión):

- `supabase/migrations/20261202190421_day_owed_total.sql`
- `src/models/types.ts` (la línea `owedCents` de `DaySchedule`)
- `src/controllers/schedule.controller.ts` (`getDay`)
- `src/app/(panel)/(agenda)/dia/[fecha]/page.tsx`
- `src/views/day/day-view.tsx` (`TodaySummary`)
- Spec: `.impeccable/surfaces/src-app-panel-dia-fecha-page-tsx.md` ("Resumen de Hoy") y `DESIGN.md`

`pnpm typecheck` pasa y eslint sobre los tres archivos no informa nada. No levanté la app: lo visual sale de leer las clases y de la captura `2026-12-01-desktop.png` (1440 px).

## Hallazgos

### 1. Major — el punto medio queda colgado cuando la línea no entra entera (iPad apaisado, panel de salida abierto)
`src/views/day/day-view.tsx:163-174`

Desde `sm` la línea es `flex-row flex-wrap` y cada punto medio es un ítem flex propio. Cuando los tres tramos no entran en un renglón, el salto cae entre ítems y un punto queda solo al final del primer renglón (o al principio del segundo). El comentario del componente y el spec dicen "los puntos medios solo aparecen cuando entran en una misma línea"; eso hoy solo se cumple por debajo de 640 px.

Escenario: en la captura de 1440 px la línea mide unos 741 px (x 344 a 1085) con cifras de seis dígitos. En iPad apaisado (1024 px) el contenido es 1024 − 320 de barra lateral − 48 de padding = 656 px: "30 personas en 1 salida · Falta cobrar $ 676.000 ·" y abajo, solo, el enlace del mes. Lo mismo en escritorio con el panel de la salida abierto, y con cifras de siete dígitos en anchos mayores.

Arreglo sugerido (el más chico que cumpla): que el separador no sea un ítem suelto. O bien subir el corte de `sm` al ancho en que la frase entra siempre (no alcanza si el panel abierto angosta la columna, habría que usar container query), o bien el truco clásico de separador como `::before` del tramo con el contenedor recortando el margen izquierdo, para que el punto que cae al inicio de un renglón no se vea.

### 2. Minor (pedido arreglar) — los tramos se centran, no se alinean por la línea de base
`src/views/day/day-view.tsx:164` (`sm:items-center`)

El tramo gris es solo texto de 17 px; los otros dos llevan una cifra de 20 px, así que su caja de renglón es más alta y su línea de base queda más abajo. Al centrar las cajas, el texto gris queda 1 a 2 px más arriba que "Falta cobrar" y "Diciembre:". Se ve en la captura. (Nota: el tramo gris hereda 17 px del `<p>`, no 16; el tamaño cumple el spec, lo que falla es la alineación.)

Arreglo sugerido: `sm:items-baseline`. Ojo con dos tramos al cambiarlo: "Todo cobrado" es `inline-flex` con el ícono primero, y su línea de base pasaría a ser la del SVG (el texto quedaría corrido); y el enlace tiene `min-h-11` con `items-center`, verificar que su texto siga en la misma línea de base. Mirarlo en los tres casos: falta cobrar, todo cobrado, sin reservas.

### 3. Minor — "Diciembre: ganancia de $ 0" cuando el mes no tiene movimientos
`src/views/day/day-view.tsx:137,153-154`

El día 1 sin cobros ni egresos (o cualquier mes en cero) la línea dice "ganancia de $ 0". Balance ya resolvió ese caso distinto: con `resultCents === 0` dice "Resultado", en tinta, sin llamarlo ganancia (`src/views/finance/results-view.tsx:48-49`). Hoy y Balance son "la misma voz" según el spec y acá se contradicen: quien entra al enlace ve "Resultado $ 0".

Arreglo sugerido: un tercer caso para cero con las mismas palabras que Balance (por ejemplo "Diciembre: resultado de $ 0"), y dejarlo escrito en el spec, que hoy no lo contempla. No hace falta traer ingresos y egresos para distinguir "sin movimientos" de "empatado".

### 4. Nit — lectores de pantalla: los tramos se leen pegados
`src/views/day/day-view.tsx:164-173`

Los puntos van con `aria-hidden` (correcto) pero los tramos son `span` dentro de un mismo `<p>`, así que se anuncia "30 personas en 1 salida Falta cobrar $ 676.000" sin pausa. El nombre del enlace está bien ("Diciembre: ganancia de $ 187.000", el chevron y el tilde ocultos). Si se toca el marcado por el hallazgo 1, conviene que los tramos sean elementos de bloque o una lista para que cada uno se anuncie aparte. Cómo se lee "$ 676.000" depende de `Money`, que es compartido y queda fuera de este cambio.

### 5. Nit — sobrantes en `TodaySummary`
- `day-view.tsx:155`: `loss && "text-danger"` en el `Money` repite el color que ya hereda del `span` padre.
- `day-view.tsx:141,146,150,153` y `166`: las `key` de cada tramo no sirven, porque lo que se lista es el `span` envolvente con `key={i}`.
- En celular (`flex-col`) el enlace se estira a todo el ancho: tocar el blanco a la derecha del texto navega a Balance. Con `self-start` el área queda en el texto y sigue midiendo 44 px de alto.

### 6. Nit, sin acción — cosas que miré y dejo como están
- `finance_summary` arma toda la respuesta de Balance (por actividad, por categoría, serie diaria) para usar un número, en la pantalla más visitada. Es reutilizar lo que hay y el período es de 31 días como mucho; no justifica otra RPC hoy. Si esa RPC falla, se cae la pantalla del día entera: aceptable mientras las dos migraciones viajen juntas.
- "Falta cobrar" y las personas son del día entero aunque el filtro de actividades oculte columnas. Ya era así con la línea de personas.
- `page.tsx` y `getDay` calculan "es hoy" cada uno por su lado; un pedido que cruza la medianoche podría dar `now` sin `monthResult` o al revés. Los dos casos renderizan bien.

## Bloqueantes

1. Hallazgo 1: punto medio colgado al envolver (iPad apaisado y panel abierto).
2. Hallazgo 2: alineación por línea de base de los tres tramos.

El hallazgo 3 no bloquea, pero es una decisión de texto que conviene cerrar en la misma pasada.

## Lo que está bien

- **SQL**: `day_schedule` es idéntica a la de `20261202131355_day_owed.sql` salvo la clave `owedCents` y el comentario de cabecera (`calendar_range` no se redefine, bien). La regla del total es la misma que la de cada salida, y como toda salida del día entra en `k`, el total es la suma de las columnas. `create or replace` con la misma firma conserva el revoke/grant; sigue con `is_admin()` y `search_path = ''`.
- **Plata**: centavos enteros, sumas en la base; en TypeScript solo hay un `Math.abs` para mostrar.
- **Tiempo**: "hoy" con `todayInArgentina()`; el período es del 1 del mes a hoy con `resolvePeriod()`, el mismo valor por defecto de Balance, así que el enlace lleva al mismo número.
- **Capas**: página fina, vista sin fetch (solo importa tipos), el controller verifica rol y pide las dos lecturas en paralelo, y solo hoy.
- **Diseño**: una frase y no tarjetas de cifras, como pide el spec; cifras tabulares; enlace de 44 px; en celular cada tramo en su renglón.
- Sin tests, sin dependencias nuevas, sin datos personales.

## Resolución (hilo principal, 2026-12-02)

- **Punto colgando al bajar de renglón:** la línea es una lista (`ul`/`li`, también para lectores de pantalla); desde `sm` cada tramo lleva su punto adelante (`::before`) y la lista corre a la izquierda lo que mide el punto dentro de una caja que recorta, así el primero de cada renglón nunca se ve. Medido a 1440, 700 y 390 sin desborde.
- **Línea de base:** `sm:items-baseline`; el tilde de "Todo cobrado" es ícono en línea, no flex. Visto en captura: la parte gris y la cifra comparten base.
- **"ganancia de $ 0":** en cero dice "resultado de $ 0", como Balance.
- **Restos:** sin el `text-danger` repetido ni las `key` muertas; el enlace ya no se estira a todo el ancho en celular (es `inline-flex` dentro de su ítem).
