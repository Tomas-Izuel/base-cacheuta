# 05 · Dirección de diseño: crítica y especificación

Autor: líder de diseño (impeccable: `critique`, `audit`, `layout`, `typeset`, `bolder`, `colorize`, `delight`, `clarify`). Solo crítica y dirección: **no se tocó código**.
Lo decidido por Tomás **se mantiene**: Liquid Glass (paneles flotantes, borde de luz, cápsulas), pasteles muy livianos, Plus Jakarta Sans. Lo que faltaba era criterio: jerarquía, composición, ritmo, oficio de componentes y un punto de vista.

Maquetas estáticas (datos ficticios, mismas fichas que describe este documento):

| Qué | Archivo |
|---|---|
| Vista del día, escritorio 1440 (primera pantalla) | `.impeccable/comps/dia-desktop.png` |
| Vista del día, escritorio, completa | `.impeccable/comps/dia-desktop-full.png` |
| Vista del día, celular 390 (primera pantalla) | `.impeccable/comps/dia-mobile.png` |
| Fuente editable | `.impeccable/comps/dia.html` + `shared.css` (tokens, vidrio, papel, botones, insignias, medidor, celdas de lugares) |

`frame.html?src=dia.html&h=844` renderiza la maqueta dentro de un iframe de 390 px (Chrome headless no baja de 500 px de ventana).

---

## 0. En tres líneas

1. **El punto de vista: "el tablero de la base".** Un tablero de salidas leído de lejos por alguien de 55 años: la hora es lo más grande de la pantalla, cada salida muestra sus lugares como celdas (una por lugar), y cada reserva dice quién es, cuántos van y cuánto debe sin abrir nada.
2. **Vidrio solo donde flota y navega; papel donde viven los datos; color sólido donde se decide.** Hoy todo es la misma tarjeta de vidrio blanco: no hay jerarquía de superficies. El vidrio pasa a ser la capa de control (menú, cápsulas, banda del día, diálogos); el contenido va en papel opaco; el degradé de marca (naranja a bordó, oscurecido para pasar AA) aparece en cinco lugares exactos y en ningún otro.
3. **Menos cajas, más estructura.** Se terminan las tarjetas iguales apiladas, el hero de cuatro números y la lista de "Sin reservas todavía" repetida cinco veces: lo vacío colapsa a una línea, lo lleno se organiza en una línea de tiempo, y los números importantes son grandes.

---

## 1. Crítica por superficie

Puntaje: 10 heurísticas de Nielsen sobre 40 (como pide `critique`). Entre paréntesis, el veredicto de oficio. Capturas de referencia en `.impeccable/review/` y las que saqué de `localhost:3100`.

### 1.1 Lo que hace que todo parezca hecho sin criterio (causas raíz, valen para todas las pantallas)

1. **Una sola superficie para todo.** Banda, tarjetas de salida, tarjetas de ajustes, formularios, paneles de plata: todo es el mismo rectángulo blanco al 76 % con el mismo borde de luz. Cuando todo tiene el mismo peso, nada es importante. Liquid Glass de Apple es la capa de controles *encima* del contenido, no el contenido.
2. **Una sola altura de letra.** Casi todo mide 16 a 17 px; el título de una pantalla de ajustes (28 px, semibold) apenas se despega del cuerpo. La jerarquía la hacen el peso y poco más. No hay un número grande, no hay una hora grande salvo en la banda del día. Plus Jakarta Sans tiene 200 a 800 de peso y ni se usa 700 ni 800.
3. **Cuatro números iguales = plantilla.** "Salidas 1 / Pasajeros 30 / Para revisar 0 / Con saldo 1": mosaico de cuatro cajas idénticas, número de 28 px con la etiqueta arriba. Un "0" pesa lo mismo que un "30". Es la plantilla del dashboard.
4. **Lo vacío ocupa lo mismo que lo lleno.** Un día sin reservas muestra seis tarjetas de ~210 px cada una con "Sin reservas todavía." y un botón idéntico. La pregunta central ("cuánta gente sale en cada horario y de qué actividad") queda enterrada bajo repetición.
5. **Los botones son todos píldoras del mismo peso.** "Desactivar" (rojo pálido) aparece en cada fila de ajustes: el rojo, que debería reservarse para consecuencias, es el color por defecto de la acción más frecuente. El primario es un naranja quemado plano, sin relación con el degradé del logo.
6. **El degradé de marca no aparece.** La marca es naranja a bordó; la interfaz es durazno plano con un botón ladrillo. La identidad queda en un logo de 46 px.
7. **Lienzo desaprovechado.** Formularios de 536 px centrados en pantallas de 1440, sin nada al costado; en la reserva nueva el total aparece al final, cuando debería acompañar el formulario.
8. **Estados invisibles.** Los esqueletos de carga son blanco sobre durazno al 55 %: se leen como "vacío". La 404 no tiene menú, se pega arriba a la izquierda sin centrar. El calendario no existe (404), y es el 2.º ítem del menú.

### 1.2 Día (`/dia/<fecha>`), puntaje 24/40

| Heurística | /4 | Nota |
|---|---|---|
| Visibilidad del estado | 3 | La barra de cupo existe pero es gris sobre gris al estar vacía; "excedido" sí se ve. |
| Lenguaje del usuario | 4 | "Debe", "Pagado", "Para resolver": bien. |
| Control del usuario | 2 | Para ir a otra fecha solo hay Anterior/Hoy/Siguiente; no hay selector de fecha. |
| Consistencia | 3 | Coherente, pero porque todo es igual. |
| Prevención de errores | 2 | Nada impide ver 5 "Agregar reserva" idénticos y tocar el equivocado. |
| Reconocer antes que recordar | 3 | Pastilla de actividad ok; color sin letra. |
| Flexibilidad | 2 | Sin salto por horario ni por actividad. |
| Diseño minimalista | 1 | Seis tarjetas de "vacío". |
| Recuperación | 2 | n/a mayormente. |
| Ayuda | 2 | Texto vacío no guía ("Sin reservas todavía" sin acción clara). |

Lo que se ve amateur, directo:
- **Banda de 280 px** con título de 40 px en ciruela, tres píldoras de navegación con borde, un CTA y el mosaico de cuatro cajas: ocupa casi un tercio de la primera pantalla y dice poco. La esquina de 72 px es un capricho de una sola vez que no se repite en ningún otro lugar del sistema.
- **La barra de cupo** es de 8 px, gris al 0 %: el 90 % de las salidas muestran una línea gris vacía. No comunica "cuántos lugares quedan": hay que leer "0 de 12 lugares" en letra chica a la derecha.
- **Fila de reserva** de cuatro líneas sin estructura: nombre, "Debe $ 676.000" a la derecha en rojo, después "30 personas ☎ 2615550101 + Almuerzo" corrido, después "Transferencia" suelto, después el badge. El teléfono es texto, no un botón de 44 px (lo es en código, pero no se ve como botón). "Pago parcial" repite lo que ya dice "Debe".
- **Panel "Para resolver"** a la derecha: es lo más útil de la pantalla y es el elemento más pálido. Su contenido no tiene peso relativo (cupo excedido y reserva vencida se ven igual).
- **Horas** de 32 px en ciruela: bien de intención, pero flotan sin conexión; no hay línea de tiempo ni marca de "ahora".

### 1.3 Reserva nueva (`/reservas/nueva`), puntaje 21/40
- Columna única de 536 px en un lienzo de 1440. Tres secciones (Salida, Titular, Personas y adicionales) separadas solo por un h2 de 20 px: no se ve dónde termina una y empieza otra.
- "Actividad" es un desplegable; hay cinco actividades. Para quien tiene 55 años y usa la PC con mouse y dedo, cinco fichas grandes se eligen sin abrir nada.
- **"Horario"** muestra el texto "Elegí primero la actividad para ver sus horarios." donde debería haber tres botones grandes. El control más importante del formulario es una oración gris.
- **Cantidad de personas** es un campo de texto sin valor por defecto; para un número chico, un selector de + y − de 56 px evita errores.
- El total ("El total aparece cuando elegís...") está **al pie**, junto al botón. El precio debe acompañar el formulario todo el tiempo.
- Fecha: el `input type=date` del navegador, `dd/mm/aaaa`, con el ícono nativo. No dice "martes".
- Notas opcionales con la misma altura y peso que lo obligatorio.

### 1.4 Detalle de reserva (`/reservas/8`), puntaje 23/40
- Tres botones de acción de igual tamaño apretados al costado del título ("Marcar realizada" primario, "No se presentó", "Cancelar reserva"): rompe la regla de un solo botón principal, y la acción más probable (cobrar el saldo) no está.
- **"Datos" y "Plata" son dos tarjetas del mismo ancho y peso.** La plata es la razón de la pantalla. El saldo ($ 676.000) mide 18 px.
- "Pagos": un pago anulado se muestra **tachado** y en gris (monto, fecha, método): ilegible y feo, y "anulado" no es "borrado" (el principio del producto).
- "Cargar un pago" es otra tarjeta apilada más abajo. Hay que bajar para cobrar.
- No hay visual de qué parte está cobrada ni dónde queda la seña (30 %): son números sueltos.

### 1.5 Ajustes (actividades, adicionales, temporadas, cuentas), puntaje 22/40
- Cada actividad repite tres veces las etiquetas "Precio por persona / Cupo por salida / Pago al guía por bajada". Es una tabla pidiendo ser tabla: el encabezado debería estar una sola vez.
- "Desactivar" en rojo en cada fila (ver 1.1.5); "Editar" y "Desactivar" juntos y del mismo peso.
- **Pestañas** de ajustes: seis textos sueltos, el activo apenas con un durazno al 12 %: casi invisible.
- Temporadas: el botón "Agregar horario" está lejos de las celdas de horario que agrega; los rubros sin horarios ("Rappel / Trekking, Sin horarios en esta temporada.") ocupan igual que los que tienen.
- Descripción de 16 px en gris que en varias pantallas es tan larga como el contenido.

### 1.6 Usuarios (`/ajustes/usuarios`), puntaje 24/40
- Filas con etiquetas ("Administración", "Sos vos", "Todavía no eligió su contraseña") que no se diferencian entre rol, estado y atención. "Todavía no eligió su contraseña" es lo que más importa (hay que hacer algo) y se ve como un tag más.
- No hay avatar ni inicial: una lista de nombres es un muro de texto.
- "Cambiar mi contraseña" aparece como botón sin borde (ghost) a la altura de otras acciones; "Restablecer contraseña" y "Desactivar" van juntos.

### 1.7 Guías: bajadas del día (`/guias/conteo`), puntaje 22/40
- El formulario (tres campos y un botón) está en una tarjeta con el botón debajo, en vez de ser una línea de carga como el cuaderno que reemplaza.
- "Lo anotado este día" cae en una caja gris de texto cuando está vacía: "Todavía no anotaste bajadas este día. Usá el formulario de arriba." Sin cambio de ritmo ni jerarquía; correcto pero inerte.
- Navegación de día (Día anterior / Hoy / Día siguiente) es otra tira de píldoras distinta de la de la vista del día: tres componentes de fecha distintos en el sistema.

### 1.8 Guías: liquidación (`/guias/liquidacion`), puntaje 23/40
- Cada guía es una tarjeta, incluso las que **no tienen nada pendiente** ("Guía Ejemplo Dos / Todavía no se pagó / No tiene nada pendiente hasta..."): tres tarjetas casi idénticas y una sola con plata. Lo importante no se despega.
- El total a pagar ($ 120.000) está arriba a la derecha a 28 px, y el botón "Pagar a Guía Prueba R4" va debajo, desalineado, sin relación visual con la cifra.
- No hay un total general ("cuánto pago hoy en total").

### 1.9 Ingresar y cambiar contraseña, puntaje 21/40
- Una tarjeta chica y centrada sobre un lienzo vacío. Es la única superficie donde la marca puede expresarse y es la más tímida. El logo mide 90 px, no hay sentido de lugar (Cacheuta: río, montaña).
- Sin degradé en el botón, sin voz.

### 1.10 Calendario (`/calendario`), puntaje 8/40
- 404 sin menú (la página se rompe sin marco) y el menú lateral lo ofrece como segundo ítem. Es compromiso del 10/12 (T19).
- La propia 404 es un error de diseño: texto pegado arriba a la izquierda, sin centrar, sin el marco.

### 1.11 Navegación y marco (todas las pantallas)
- Menú lateral: ítem activo con durazno al 12 % sobre blanco al 68 %: lo activo es casi invisible. La acción más importante del sistema ("Nueva reserva") está solo en una pantalla.
- Pie del menú: "Administración local" en texto plano, sin rol ni avatar.
- Celular: la cápsula superior (logo, nombre, Salir) es de 64 px permanentes y ocupa espacio de pantalla sin función; el logo es un botón de 34 px.

---

## 2. Dirección

### 2.1 Punto de vista

**El tablero de la base.** Referencia de oficio: el tablero de salidas de una terminal, pero con la calidez de un lugar de familia. Tres decisiones lo sostienen:

- **La hora manda.** Las horas de salida son el elemento tipográfico más grande de la pantalla del día (36 px, peso 700, ciruela) y forman una línea de tiempo con un punto por horario y un marcador "Ahora".
- **Los lugares se ven.** Cada salida muestra su cupo como una fila de celdas, una por lugar: llena el color de la actividad, vacía un contorno. Cupo excedido: las celdas de más aparecen en rojo, separadas. Un raft de 24 es más largo que una cabalgata de 12: el largo ya cuenta algo.
- **La plata se ve.** Cada reserva tiene un medidor de lo cobrado con una marca en el 30 % (la seña) y el saldo en grande. Nada de leer cuatro líneas para saber si debe.

Liquid Glass bien entendido: el vidrio es la **capa que flota y navega** y deja ver el color de abajo (menú, barras en cápsula, banda del día, diálogos, filtros). El **contenido** (salidas, tablas, formularios) va en **papel**: opaco, legible, con sombra suave. Pasteles livianos con un contrapunto frío (bruma de río en la esquina baja derecha) para que el vidrio tenga algo que refractar y la pantalla tenga sol y agua, no solo durazno.

### 2.2 Jerarquía de superficies

| Capa | Qué es | Receta | Dónde |
|---|---|---|---|
| **Lienzo** | El fondo | Malla pastel existente + bruma de río `rgb(190 222 232 / .46)` abajo a la derecha. Grano 4 % (ya existe). | `body::before` |
| **Vidrio** (`.glass`) | Chrome que flota | Receta actual (blur 26 px, saturación 1.8, borde de luz, destello). **Solo acá hay blur.** | Menú lateral, cápsulas del celular, banda del día, cápsula de pestañas, barra de filtros, diálogos y hojas, menús desplegables |
| **Papel** (`.paper`, nueva) | Donde viven los datos | `background: rgb(255 255 255 / .94)`; `border: 1px solid rgb(118 22 78 / .10)`; `box-shadow: 0 1px 2px rgb(118 22 78 / .06), 0 12px 28px -16px rgb(118 22 78 / .20)`; radio 20 px. **Sin borde de luz, sin blur** (más liviano en PCs viejas). | Salidas, tablas de ajustes, paneles de plata, formularios, "Para resolver" |
| **Pocillo** (inset) | Campo o medidor hundido | Fondo `rgb(118 22 78 / .05)`, borde 1 px `--hair-2`. Inputs son blancos sólidos con borde `#8f7c83` (3.9:1). | Inputs, pistas de medidores, tira de horarios |
| **Sólido** | Lo que decide | Degradé de marca (botón primario, ítem activo del menú, punto de horario con gente, marcador Ahora). | Ver 2.4 |

Regla: **no hay tarjeta dentro de tarjeta.** Dentro del papel hay filas con divisor de 1 px; dentro de la banda de vidrio, la tira de horarios es un solo pocillo, no tres cajas.

Radios (se reducen de siete a cuatro): **cápsula** (botones, menú, pestañas), **28** (vidrio: menú, banda, diálogos), **20** (papel), **14** (controles), **8 a 12** (insignias, chips, monograma). Se elimina `24px 72px 24px 24px`.

### 2.3 Tipografía (Plus Jakarta Sans, familia única)

Base 16 px. **Nada debajo de 16 px** (clientela de más de 50). Peso en cuatro valores: 400, 500, 600, 700 (800 solo para el monograma). Escala fija en `rem`, sin `clamp` en las pantallas operativas, excepto el título del día entre móvil y escritorio por breakpoint.

| Token | Tamaño / interlínea | Peso | Tracking | Uso |
|---|---|---|---|---|
| `figure-xl` | 48/48 (móvil 36/36) | 700 | -0.03em | Total de personas del día (una sola vez por pantalla) |
| `display` | 40/44 (móvil 30/34) | 700 | -0.025em | Título de la vista del día |
| `time` | 36/36 (móvil 32/32) | 700 | -0.025em, tnum | Hora de cada horario |
| `page` | 30/36 (móvil 26/32) | 700 | -0.02em | `PageHeader` h1 |
| `figure` | 32/36 (móvil 28/32) | 700 | -0.02em, tnum | Saldo, total a pagar, cifra de un panel |
| `count` | 28/30 | 700 | -0.02em, tnum | Pasajeros en cada reserva |
| `section` | 20/28 | 700 | -0.01em | h2: "Plata", "Pagos", "Para resolver", nombre de actividad |
| `item` | 17/24 | 600 | 0 | Nombre del titular, título de fila, botones grandes |
| `body` | 16/24 | 400 | 0 | Texto corrido |
| `label` | 16/20 | 600 | 0 | Etiquetas de campo, botones, insignias |
| `muted` | 16/24 | 400 o 500 | 0 | Texto de apoyo, color `--ink-2` |

- **Números**: `font-variant-numeric: tabular-nums lining-nums` en todo lo que sea cifra, hora o monto (clase `.tnum`; el componente `Money` y `Time` la llevan).
- **Dinero**: `$` en peso 500 y color `--ink-2`, dígitos en 700 (en `figure`) o 600 (en filas). Siempre `formatMoney`. Un monto de deuda es `--danger` 7.5:1 sobre blanco; "Pagó todo" es `--ok` 6.4:1.
- **Títulos**: `text-wrap: balance`. Sin kicker, sin overline, sin mayúsculas sostenidas.
- **Medida** del texto corrido (descripciones): máx. 60ch.
- Ajuste global: `--muted-foreground` pasa de `#6b5560` a **`#5c4650`** (6.4:1 sobre el durazno más oscuro del lienzo; 8.6:1 sobre blanco). Para personas de más de 50, el texto de apoyo gana legibilidad sin cambiar el aspecto.

### 2.4 Color

Una sola temperatura cálida de base (durazno y rubor) + un contrapunto frío (bruma de río) + el degradé de marca como señal.

- **Degradé de marca** `--grad: linear-gradient(135deg, #b3420e, #76164e)`: el naranja `#EA6524` del logo no da AA con texto blanco (3.29:1), por eso la salida se oscurece. Contraste del blanco sobre el tramo más claro: **5.67:1**, sobre el más oscuro 10.5:1. **Aparece en cinco lugares y nada más:**
  1. botón primario (`btn-primary`, una vez por pantalla);
  2. ícono del ítem activo del menú (pocillo circular);
  3. punto de cada horario con gente en la línea de tiempo + el marcador "Ahora";
  4. avatar de la persona que inició sesión;
  5. fondo de la superficie de Ingresar (figura grande, no texto);
  (La tira de horarios *no* usa el degradé: usa el color de cada actividad.)
  Nunca texto con degradé.
- **Ciruela `#76164E`** para horas, ítem activo y énfasis tipográfico (10.5:1 sobre blanco). **Tinta `#2A1A22`** para títulos y datos.
- **Estados** (sin cambios, ya miden AA): `ok #2f6b3a / #e4f2e6` (5.5), `warn #8a5a12 / #fbf0dc` (5.2), `danger #9b2c2c / #fbe5e3` (6.2), `info #1f6f8b / #e3f1f6` (4.9). Un estado es siempre **ícono + palabra**, nunca solo color. Forma: rectángulo redondeado de 32 px de alto, radio 10.
- **Actividades**: se mantiene la familia actual (teal, indigo, violeta, tierra, oliva, pizarra; todas AA, 5.4 a 6.8:1 sobre su fondo suave). Cambia el *uso*: un **monograma** (cuadrado redondeado de 40 px con la inicial en blanco, peso 800) más el nombre, y una **banda de encabezado teñida** al 55 % con el color suave. El color es identidad; la letra y el nombre acompañan. Forma distinta a los estados (cuadrado con letra vs. rectángulo con ícono) para que un "verde" de actividad nunca se confunda con "Pagó todo". Riesgo conocido: oliva se parece al verde de `ok`; si pasa, cambiar `activity-olive` por una tinta berenjena `#7a3f66` sobre `#f5e6ef`.
- **Medidor de pago** (relleno por estado): sin cobrar, sin relleno; `deposit_partial` `#b7791f` (3.6:1 contra blanco, es un gráfico, lleva el monto al lado); `deposit_covered` `#1f6f8b`; `paid` `#2f6b3a`. Marca de seña: línea de 2 px en tinta al 55 % al 30 %.
- **Celdas de lugares**: vacía = contorno 1.5 px `#a08a94` sobre blanco (**3.2:1**); llena = color de la actividad; de más = `--danger`.

### 2.5 Espaciado y ritmo

Base 4. Escala: 4, 8, 12, 16, 24, 32, 40, 48, 64.

| Dónde | Valor |
|---|---|
| Márgenes de página | 16 (móvil), 24 (iPad), 32 (PC) |
| Entre secciones de una pantalla | 32 |
| Entre horarios de la vista del día | 40 (y 32 en celular) |
| Entre salidas del mismo horario | 14 |
| Relleno de fila de lista | 16 vertical, 20 horizontal (16 en celular) |
| Dentro de una fila (título a subtítulo) | 4 a 6 |
| Altura de controles | 44 (botón y chip tocable), 48 (campo), 52 (primario grande: "Nueva reserva", guardar), 56 (fichas de elección, selector +/−) |
| Pocillos de ícono | 36 (menú), 40 (fila, monograma), 44 (avatar) |

Ancho máximo del contenido: día 1500 (con el rail de 18.5 rem); detalle de reserva 1120; formularios y ajustes 1040 en dos columnas; nunca una columna de 536 px sola en una pantalla de 1440.

### 2.6 Iconografía

`lucide-react`, trazo 1.9, 20 px en controles, 22 px en el menú, 18 px dentro de insignias, 16 px solo como acompañante de un texto de 16. Sin emoji ni glifos. Íconos con palabra siempre (el menú y los botones). El monograma de actividad reemplaza a cualquier ícono de actividad: no se mapean nombres a íconos (las actividades son configurables).

### 2.7 Densidad

Es una pantalla de operación: se prioriza **ver todo el día sin bajar** en una PC de 1440×900 (el comp lo logra con dos salidas con reservas y un horario vacío colapsado). Lo lleno es denso (fila de 88 px), lo vacío es mínimo (línea de 60 px), el aire está entre grupos, no dentro.

### 2.8 Movimiento (mínimo, y con `prefers-reduced-motion` idéntico)

1. Transiciones de estado 150 ms (hover, foco, aperturas), `cubic-bezier(.16,1,.3,1)`.
2. Al montar una salida, las celdas llenas se encienden de izquierda a derecha en 400 ms **una sola vez** (reduced-motion: ya llenas).
3. Diálogos y hojas: 200 ms, escala 0.98 y opacidad; en celular suben desde abajo.
4. Al guardar una reserva o un pago y volver a la vista: la fila nueva se resalta con ciruela al 8 % que se desvanece en 1.2 s (aclara qué cambió).
5. Nada más. Sin entradas escalonadas, sin parallax, sin rebotes.

### 2.9 Delight (acotado)

- Marcador **"Ahora · 13:10"** en la línea de tiempo (solo en el día de hoy), entre los horarios que ya salieron ("Ya salió" con tilde verde) y los que faltan. Es información, y es lo que le da vida a la pantalla.
- Hora **pegajosa** (`position: sticky`) en la columna del horario mientras se recorre una salida larga.
- Silueta de **cordillera** (tres crestas en SVG, naranja, ciruela y bruma) solo en Ingresar, la 404 y los estados vacíos de página completa. No se usa como textura general.

---

## 3. Cambios a tokens y utilidades (para `src/app/globals.css`)

Agregar, sin romper lo existente:

```css
:root {
  --ink: #2a1a22;          /* = --foreground */
  --ink-2: #5c4650;        /* nuevo --muted-foreground */
  --grad: linear-gradient(135deg, #b3420e 0%, #76164e 100%);
  --hair: rgb(118 22 78 / .10);
  --hair-2: rgb(118 22 78 / .16);
  --paper: rgb(255 255 255 / .94);
  --cell-empty: #a08a94;
  --page-glow: /* las 5 manchas actuales con la de abajo a la derecha cambiada a bruma de río */
    ...,
    radial-gradient(56rem 46rem at 104% 100%, rgb(190 222 232 / .46), transparent 66%);
}
@utility paper {
  background: var(--paper); border: 1px solid var(--hair); border-radius: 1.25rem;
  box-shadow: 0 1px 2px rgb(118 22 78 / .06), 0 12px 28px -16px rgb(118 22 78 / .20);
}
@utility bg-brand-grad { background-image: var(--grad); }
```

Se retiran del uso: `glass-flat` (todas las tarjetas pasan a `paper`), el radio `1.5rem 4.5rem 1.5rem 1.5rem`, `--glass-bg-warm` sobre contenido. `glass` queda solo para el chrome de la tabla 2.2. Tailwind v4: variables en valores arbitrarios con `(--x)`.

`layout.tsx`: la fuente ya es variable; confirmar que se cargan los pesos 400 a 800 (omitir `weight`).

---

## 4. Especificación de componentes

Convención: **cambia** = existe y se modifica; **nuevo** = se crea. Todo en `src/views/shared/` salvo que diga `ui/` (shadcn, lane `shared`/hilo principal). Inventario actual: `shared/` {active-toggle, activity-pill, confirm-dialog, empty-state, form-alert, form-dialog, form-field, money-field, money, page-container, page-header, password-field, status-badge, submit-button, use-action-form}; `ui/` {alert-dialog, badge, button, card, checkbox, dialog, dropdown-menu, field, input, label, select, separator, sheet, skeleton, sonner, table, tabs, textarea}.

### 4.1 `PageHeader` (cambia)

Anatomía: `[volver?]` / título `page` + descripción `muted` (máx. 60ch) a la izquierda; **una** acción primaria a la derecha (≥ sm), debajo en celular. Sin banda propia: vive sobre el lienzo con 32 px de aire arriba y 24 abajo. Prop nueva `back={{ href, label }}`: enlace de 44 px con chevron ("Volver al día"), reemplaza los enlaces sueltos.

```
‹ Volver al día
Actividades                                     [ + Agregar actividad ]
Lo que ofrece la base. El pago al guía por bajada...
```

### 4.2 Banda del día `DayBand` (nuevo, en `views/day/`; vidrio)

Anatomía: panel de vidrio tintado (`--band-mesh` con durazno a la izquierda y orquídea a la derecha), radio 28, relleno 28/32.
1. Izquierda: `h1 display` ("Martes 1 de diciembre"), debajo el **`DateStepper`**.
2. Derecha: lectura del día: `figure-xl` ("52") + "personas hoy" y una línea de apoyo ("en 4 salidas y 2 horarios"). Si es 0: "0 personas hoy" y el texto "Todavía no hay reservas. Cargá la primera."
3. Abajo: **tira de horarios** (`LoadStrip`): un solo pocillo de 20 px de radio con tantos tramos como horarios. Cada tramo es un enlace de anclaje (`#h1200`) con: hora (`item`/24 px 700), "20 personas", una **barra apilada** de 10 px con un segmento por actividad (color de la actividad, ancho proporcional a las personas, escala = el horario más lleno del día = 100 %), y debajo "Rafting 14 · Cabalgata 6". Sin gente: línea punteada y "Sin reservas". Si alguna actividad del horario pasa su cupo: ícono triángulo + "Rafting pasa el cupo" en `--danger` (el cupo es por actividad, no por horario).
Estados: tramo en foco/hover blanco al 70 %; en celular, tres columnas con hora + "20 personas" (sin la línea de detalle) y la alerta como solo ícono con `aria-label`.
Cambia vs hoy: se eliminan las cuatro cajas "Salidas / Pasajeros / Para revisar / Con saldo". Lo que decían hoy lo cubren: pasajeros (cifra grande), salidas (apoyo), "para revisar" y "con saldo" (rail "Para resolver").

### 4.3 `DateStepper` (nuevo, reemplaza `bandButton`, la tira de `guides-nav` y la del conteo)

Cápsula blanca al 70 % con borde `--hair`, 52 px de alto (44 + 4 de relleno). Segmentos: `‹ Anterior` · **`Hoy`** (activo: blanco sólido, ciruela, sombra suave) · `Siguiente ›` · divisor · `📅 Fecha` (botón que abre el selector nativo de fecha, `showPicker()`). En celular: `‹` · `Hoy` (flexible) · `›` · `Fecha` (los chevrons llevan `aria-label`; "Anterior" y "Siguiente" siguen en el escritorio). Se usa también en Conteo de bajadas y, con mes, en el calendario.

### 4.4 Bloque de horario `TimeBlock` (cambia, línea de tiempo)

Anatomía (≥ md): dos columnas, 8 rem + 1fr.
- Izquierda, **pegajosa** (`top: 24px`): punto de 12 px a la izquierda (**degradé con halo blanco** si hay gente; blanco con contorno `#a08a94` si no), hora `time`, "20 personas" `muted` (sin salto de línea), y "✓ Ya salió" en `--ok` cuando la hora pasó (solo hoy).
- Una línea vertical de 2 px (`--hair-2`) une los puntos.
- Derecha: las salidas.
- Entre horarios, en el día de hoy: **`NowMarker`** (nuevo): cápsula degradé "Ahora · 13:10" + una línea que se desvanece. Prop `nowTime` que la página calcula con `lib/dates`.
Celular: una columna; la hora y "20 personas" van en una línea sobre las salidas; el punto sigue a la izquierda.

```
●  12:00                 ┌ Rafting  ▮▮▮▮▮▮▮▮▮▮▮▮▮▮▯▯▯▯▯▯▯▯▯▯          14 / 24 ┐
│  20 personas           │                                         quedan 10 │
│  ✓ Ya salió            ├───────────────────────────────────────────────────┤
│                        │ (LE) Lucía Ejemplo       4      ✓ Pagó todo        │
│                        │      ☎ 261 555 0111    pers.    ━━━━━━ Transferencia
│                        ├───────────────────────────────────────────────────┤
│                        │ ...                                               │
│                        └───────────────────────────────────────────────────┘
│                        ╌ (R) Rappel · 0 de 8 lugares          [ + Reservar ] ╌
```

### 4.5 Salida `DepartureBlock` (cambia `DepartureCard`) y `SeatStrip` (nuevo)

**Con reservas** (papel, ancho completo del bloque):
- Encabezado teñido (color suave de la actividad al 55 % sobre blanco), 14/20 de relleno, borde inferior `--hair`: `ActivityMark` (monograma 40 px) + nombre `section`; centro `SeatStrip`; derecha `count`: "14 / 24" (`figure` 24 px, "/ 24" en `muted`) y debajo "quedan 10" (`muted`). Si excede: cifra y "▲ excedido por 6" en `--danger`.
- Filas de reserva (4.6).
- Pie: "+ Agregar reserva a esta salida" (botón de texto ghost, 44 px, color `--primary`).

**Vacía** (`EmptySlotChip`, nuevo): una línea de 60 px, borde punteado 1.5 px `rgb(118 22 78 / .28)`, fondo blanco al 50 %: monograma 36 px + nombre (600) + "0 de 24 lugares" (`muted`) + botón outline **"+ Reservar"** (44 px) a la derecha. Las vacías de un horario se agrupan en una cuadrícula `auto-fit minmax(21rem, 1fr)`.

**`SeatStrip`**: una celda por lugar (`flex: 1 1 0; max-width: 14px; min-width: 4px; height: 16px; radio 4`), separación 3 px. Llena = color de la actividad; vacía = contorno 1.5 px `--cell-empty` sobre blanco (3.2:1); lugares de más = celdas `--danger` tras un hueco de 6 px. Para cupos de más de 30, una celda representa `ceil(cupo/30)` lugares. `aria-hidden`: el dato accesible es el texto "14 / 24, quedan 10". Una sola etiqueta `<div>` con N `<i>`; sin librería.

### 4.6 Fila de reserva `BookingRow` (cambia)

Escritorio (grid): `44px | 1fr | 4.5rem | 14.5rem`.
1. **Avatar** con iniciales (círculo 44, fondo `#f1e4eb`, texto ciruela 700). Es ancla de escaneo, no decoración.
2. **Principal**: nombre `item` (enlace estirado a la fila: abre el detalle) y debajo `.sub`: teléfono como botón de 44 px con ícono (`tel:`), extras como chips de 28 px ("Almuerzo", "Termas"). *Reservado para la entrega 2*: botón de WhatsApp (`wa.me`) junto al teléfono, 44 px.
3. **Pasajeros**: cifra `count` 28/700 + "personas" `muted`, centrado. Es el dato del guía.
4. **Plata** (alineado a la derecha), dos líneas:
   - línea 1: "Debe **$ 117.600**" (`--danger`, 700) · "✓ Pagó todo" (`--ok`) · o, si el estado de la reserva manda (abajo), la insignia;
   - línea 2: `PayMeter` de 72 px + medio de pago en `muted` ("Transferencia").
5. **Insignia única** (solo cuando el estado de la *reserva* manda): `Por verificar`, `Vencida`, `Cancelada`, `No se presentó` reemplazan la línea 1 y muestran debajo "A cobrar $ X". Regla (`rowStatus()` en `status-badge.tsx`): `expired` > `pending` > `cancelled`/`no_show` > estado de pago. El estado de pago (`Pago parcial`, `Señó`) **no** va como insignia en la vista del día: lo dicen "Debe $ X", el relleno del medidor (color) y su marca de seña; el texto accesible completo va en el `aria-label` del medidor. En el detalle y en listas sí se muestra `PaymentStatusBadge`.

Altura objetivo: 88 a 96 px. Hover: ciruela al 3.5 %. Foco: anillo 3 px `--primary` en toda la fila.
Celular: avatar + nombre + cifra de pasajeros en una línea; debajo teléfono (botón 44 px) + chips; debajo "Debe $ X" / insignia; al fondo, el medidor a ancho completo con el medio de pago a la derecha. Toda la fila toca al detalle salvo el teléfono.

### 4.7 Insignias de estado `StatusBadge` (cambia)

32 px de alto, radio 10, relleno `0 12 0 10`, texto `label` (16/600), **ícono 18 px a la izquierda** (lucide: `Clock` por verificar, `CircleAlert` vencida/sin seña/parcial, `CircleCheck` pagó/realizada/señó, `Ban` cancelada, `UserX` no se presentó). Mismo mapa de tonos que hoy. Las insignias no usan el nombre de la actividad ni son píldoras (las píldoras completas son navegación).

### 4.8 `Money` (cambia) y `PayMeter` (nuevo)

`Money`: props `size` (`sm` 16 | `md` 17 | `lg` 24 | `xl` 32), `tone` (`default | danger | ok | muted`), `strike` (anulado: línea + `muted`, **nunca** como único modo de decir "anulado": va acompañado de la insignia y el motivo). Símbolo `$` en 500 y `--ink-2`.

`PayMeter`: props `totalCents`, `coveredCents`, `depositCents`, `size` (`sm` 8 px × 72 px en filas; `lg` 12 px a ancho completo en el detalle). Estructura: pista (`#e9dde3`) + relleno por estado + marca de seña. `role="img"` con `aria-label` "Cobrado 30 por ciento; seña cubierta" en palabras. Animación del relleno 400 ms al montar (reduced-motion: sin animación).

### 4.9 Resumen y cifras: `Figure` (nuevo, reemplaza la caja de estadística)

No hay "tarjeta de métrica". Una cifra es un par `valor (figure) + etiqueta (muted)` sobre la misma superficie que la contiene, sin caja propia. Se usa: total de personas del día (banda), total a pagar de una liquidación, saldo en el detalle, "quedan 10". Si el valor es 0 y no hay acción pendiente, no se muestra (el silencio es información).

### 4.10 Navegación (cambia `AppShell`, `NavLinks`)

**Escritorio** (menú de vidrio flotante a 12 px, 276 px de ancho, radio 28):
1. Logo (46 px) + "Base Cacheuta" en ciruela 700 (20 px).
2. **"+ Nueva reserva"**: botón primario grande (52 px, ancho completo, degradé). Presente en todas las pantallas del panel (hoy solo está en la vista del día).
3. Cuatro ítems de 52 px, 17/600, ícono de 22 px en un **pocillo circular de 36 px**. Inactivo: sin fondo, ícono `--ink-2`, hover blanco al 55 %. **Activo: cápsula blanca con sombra, texto ciruela 700, y el pocillo del ícono con degradé y el ícono en blanco.** Alto contraste: ciruela sobre blanco 10.5:1; blanco sobre degradé ≥ 5.67:1.
4. Pie: avatar con iniciales (degradé) + nombre (600) + rol (`muted`: "Administración"); debajo "Cambiar contraseña" y "Salir" (44 px, ícono + palabra, `--ink-2`).

**Celular**:
- Arriba: logo + "Base Cacheuta" y a la derecha el avatar (44 px) que abre un menú (`DropdownMenu`) con nombre y rol, "Cambiar contraseña", "Salir". **No es fijo** (se va con el scroll) y desaparece el "Administración local" truncado.
- Abajo: cápsula de vidrio flotante con cinco lugares: **Hoy · Calendario · [ + ] · Guías · Ajustes**. El del centro es un círculo degradé de 64 px elevado 22 px ("Nueva reserva", `aria-label`). Activo: cápsula blanca con ciruela 700. Ítems de 60 px con ícono y palabra. Respeta `env(safe-area-inset-bottom)`.

### 4.11 Pestañas segmentadas `SegmentedTabs` (cambia `SettingsNav` y `GuidesNav`)

Cápsula de vidrio (44 px + relleno 4); segmento activo blanco sólido con texto ciruela 700 y sombra suave; inactivos `--ink-2` con hover blanco al 55 %. En celular se desliza horizontalmente con las puntas desvanecidas (máscara), sin barra de scroll visible, el activo siempre `scrollIntoView`. Reemplaza las seis palabras sueltas y la doble tira de Guías.

### 4.12 Lista de ajustes: `SettingsList` / `SettingsTable` (cambia)

Papel (no vidrio). **Escritorio**: tabla real con **encabezado una sola vez** (`muted` 600) y filas de 64 px:

```
 Actividad            Precio por persona   Cupo por salida   Pago al guía        Activa     
 ───────────────────────────────────────────────────────────────────────────────────────
 (C) Cabalgata        $ 24.500             12 personas       $ 12.000            [●━ ]   [ Editar ]
 (R) Rafting          $ 28.000             24 personas       $ 15.000            [●━ ]   [ Editar ]
 (T) Trekking         $ 15.000             15 personas       ⚠ Falta cargarlo    [●━ ]   [ Editar ]
 (T) Tirolesa  Inactiva   ...                                                     [ ━○]   [ Editar ]
```

- Primera columna: monograma + nombre `item`. Valores `item` 17/600 `tnum`. Pendientes de dato: insignia `warn` "Falta cargarlo" (no una etiqueta gris).
- **El switch "Activa" reemplaza a los botones rojos "Desactivar" / "Reactivar"** (`ActiveToggle` conserva su confirmación con consecuencia; solo cambia el control a un interruptor de 44×28 con la palabra "Activa"/"Inactiva" al lado). El rojo queda para cancelar/anular.
- "Editar" es el único botón de la fila (outline, 44 px).
- Inactivas: texto `--ink-2` + insignia `muted` "Inactiva" (no opacidad).
**Celular**: cada fila es un bloque con nombre arriba, hechos en cuadrícula de 2 columnas ("Precio por persona" / "Cupo", etc.; etiqueta `muted`, valor `item`), y abajo switch + "Editar". Sin tarjetas anidadas: filas separadas por divisor dentro de un único papel.
**Temporadas**: papel por temporada; encabezado (nombre `section`, "Del 1 de diciembre de 2026 al 31 de marzo de 2027" `muted`, "Editar fechas" outline, y "Eliminar" dentro de un menú "Más"). Por actividad: monograma, nombre y una fila de **chips de horario de 44 px** ("12:00 ×") seguidos de un chip punteado **"+ Horario"** (reemplaza al botón lejano). Actividades sin horarios: una línea `muted` "Sin horarios" + el mismo chip "+ Horario".
**Usuarios**: fila con avatar (iniciales; el propio con degradé), nombre `item`, mail `muted`, rol como insignia `info` y **estado de atención** como insignia `warn` ("Todavía no eligió su contraseña") con el botón **"Restablecer contraseña"** al lado; "Desactivar" como switch "Activo".

### 4.13 Formularios y diálogos (cambia `FormField`, `FormDialog`, `Input`, `Dialog`)

- **Campo**: etiqueta arriba en `label` (16/600, **color tinta**, no gris), campo de 48 px (`ui/input`: blanco sólido, borde `#8f7c83`, radio 14, foco con anillo 3 px `--primary`), ayuda `muted` **debajo** del campo (`aria-describedby`), error con ícono `CircleAlert` + texto `--danger` debajo (`aria-invalid`), mismo lugar para errores del servidor. Área mínima de toque 44 px también para checkbox y radio (fila completa clickeable de 56 px).
- **Fichas de elección** (`ChoiceTiles`, nuevo; para actividad y horario y medio de pago): botones de 56 px con radio 14, borde 1.5 px; activa = fondo blanco, borde ciruela 2 px y tilde. Actividad: monograma + nombre + precio ("$ 28.000 por persona"). Horario: hora `item` 20 px (700) y, si el controller lo da, "quedan 10". Reemplaza el desplegable de actividad, el texto de horario y los chips actuales.
- **Selector +/−** (`Stepper`, nuevo; cantidad de personas): botones circulares de 56 px alrededor de una cifra `count`, mín. 1.
- **Notas**: oculto detrás de "Agregar una nota" (ghost) hasta que se pide.
- **Fecha**: botón con la fecha formateada ("Martes 1 de diciembre") que abre el selector nativo + atajos "Hoy" y "Mañana".
- **Diálogo** (`ui/dialog`): vidrio, radio 28, título `section` 22/700, descripción `body`, relleno 24; pie: acción principal a la derecha (52 px en destructivos), "Cancelar" ghost a la izquierda. En celular: **hoja desde abajo** (`max-sm:` anclado abajo, `rounded-b-none`, máx. 92 dvh, agarre de 36×4 arriba).
- **Diálogos destructivos** ("Anular pago", "Cancelar reserva"): ícono en pocillo `danger-soft` de 44 px, título que dice la acción, una frase que dice la **consecuencia** ("La seña de $ 262.800 no se devuelve"), campo "Motivo" obligatorio, botón `danger` con la misma palabra que el título. Nunca "Eliminar".

### 4.14 Estados vacíos, de carga y de error (cambia `EmptyState`, `PanelLoading`, `error.tsx`, `not-found`)

- **Vacío de sección** (`EmptyState`): papel con borde punteado, frase `item` que dice qué pasa + `muted` que dice qué hacer + botón (si corresponde). Nunca "No hay nada".
- **Vacío de página completa** (día sin salidas configuradas, calendario sin temporada): papel centrado con la silueta de cordillera (SVG de tres crestas, 64 px de alto, tintas del lienzo), frase, botón. Es el único lugar fuera de Ingresar donde aparece la silueta.
- **Carga**: esqueletos con color visible, `rgb(118 22 78 / .08)` con relieve de papel (no blanco al 55 %), que **imitan la estructura real** (banda + tira + dos horarios con una salida cada uno). `role="status"`, `sr-only "Cargando…"`; brillo recorriendo la pista solo si no hay `prefers-reduced-motion`.
- **Error**: papel con ícono `CircleAlert` en pocillo `danger-soft`, frase que dice qué falló y qué hacer ("No pudimos cargar el día. Revisá la conexión y probá de nuevo."), botón "Probar de nuevo".
- **404**: dentro del marco del panel cuando hay sesión; centrada, con cordillera y "Ir a hoy".

### 4.15 Avatar y monograma (nuevo)

`Avatar`: círculo 44 con dos iniciales (nombre y apellido), `#f1e4eb` / ciruela 700; el usuario actual en degradé con texto blanco. `ActivityMark`: cuadrado redondeado (radio 12) de 40 px (36 en filas vacías), inicial en blanco peso 800 sobre `--fg` de la actividad; reemplaza a `ActivityPill`. Una actividad sin salida hoy sigue teniendo su color. Si dos actividades comparten inicial (Rafting, Rappel), el color y el nombre al lado las distinguen.

---

## 5. Plan por superficie

Anchos: **escritorio** ≥ 1280, **iPad** 768 a 1279, **celular** < 768 (menú inferior debajo de 1024).

### 5.1 Día (`/dia/<fecha>`) — maqueta hecha
- **Escritorio**: menú de vidrio a la izquierda; banda de vidrio (título, `DateStepper`, lectura del día, tira de horarios) arriba; debajo, dos columnas: línea de tiempo + rail "Para resolver" de 18.5 rem (pegajoso, papel, ítems con pocillo ícono `warn-soft`, título 600, detalle, botón "Revisar"). Sin pendientes: no hay rail y la línea de tiempo toma todo el ancho.
- **iPad**: igual, pero el rail pasa **arriba** de la línea de tiempo como una fila plegable ("Para resolver 3 ›", 56 px) en lugar de columna.
- **Celular**: top no fijo; banda con título 30 px, stepper de ancho completo, "52 personas hoy", tira de tres tramos; fila plegable "Para resolver"; línea de tiempo en una columna; barra inferior de cinco lugares.
- **Qué cambia**: se eliminan las cuatro cajas; las salidas vacías colapsan; el horario es protagonista; la reserva gana avatar, cifra de pasajeros, medidor; entra el marcador "Ahora".
- **Datos que faltan** (dependencia con backend): `DayBooking` necesita `depositCents` (o `coveredCents` + `depositCents`) para el medidor sin calcular plata en la vista; la página calcula `nowTime` con `lib/dates` solo cuando `date === today`.

### 5.2 Reserva nueva (`/reservas/nueva`) y detalle (`/reservas/[id]`)

**Nueva — escritorio** (ancho 1040, dos columnas 1fr + 20 rem):
```
‹ Volver al día
Nueva reserva
Cargá quién reserva, para qué salida y cuántas personas van.

┌ papel ───────────────────────────────────────┐  ┌ papel pegajoso (Resumen) ─────┐
│ Salida                                        │  │ Rafting · mar 1 dic · 14:30    │
│ [ (R) Rafting ][ (C) Cabalgata ][ (R) Rappel ]│  │ 4 personas × $ 28.000          │
│ Día   [ Martes 1 de diciembre ]  Hoy  Mañana  │  │ + Almuerzo 4 × $ 12.000        │
│ Horario  [ 12:00 ][ 14:30 ][ 17:00 ]           │  │ ────────────────────────────── │
├───────────────────────────────────────────────┤  │ Total        $ 160.000         │
│ Titular                                        │  │ Seña 30 %    $ 48.000          │
│ Nombre y apellido      Teléfono                │  │ [ Guardar reserva ]  (52 px)   │
│ Mail (opcional, pero conviene cargarlo)        │  └────────────────────────────────┘
├───────────────────────────────────────────────┤
│ Personas        ( − ) 4 ( + )                  │
│ Adicionales  ☐ Almuerzo   $ 12.000 por persona │
│ [ Agregar una nota ]                           │
└───────────────────────────────────────────────┘
```
Secciones separadas por divisor dentro de **un** papel (no tres cajas). El resumen se actualiza en vivo (el total viene del esquema/servidor como hoy). Celular: una columna; el resumen se vuelve una barra inferior pegajosa con "Total $ 160.000" y el botón "Guardar reserva" (52 px).

**Detalle — escritorio** (ancho 1120, 12 columnas; izquierda 7, derecha 5):
```
‹ Volver al día
Prueba Cupo                                     [ Cargar pago ]   [ Más opciones ▾ ]
(R) Rafting · Martes 1 de diciembre · 14:30     ✓ Confirmada

┌ Plata (papel, protagonista) ──────────────┐   ┌ Datos ─────────────────────────┐
│ Saldo                                      │   │ Teléfono  [☎ 261 555 0101]     │
│ $ 676.000   (figure, --danger)             │   │ Mail      Sin mail cargado     │
│ ━━━━━━━━━━┃━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │   │ Personas  30                    │
│ cobrado $ 200.000        seña $ 262.800 ┃  │   │ Precio por persona  $ 28.000    │
│ ⚠ Faltan $ 62.800 para cubrir la seña      │   │ Almuerzo  3 × $ 12.000          │
│ Total $ 876.000   Descuentos $ 10.000      │   └────────────────────────────────┘
├────────────────────────────────────────────┤   ┌ Cargar un pago (papel pegajoso) ┐
│ Pagos                                      │   │ Cuánto cubre / Cómo pagó (fichas)│
│ 1 dic · Transferencia a Banco de ejemplo   │   │ Descuento % · Comprobante        │
│ Cubre $ 200.000        Cobrado $ 200.000   │   │ Descuento $ 10.000 · A cobrar    │
│ [ Ver comprobante ]  [ Anular pago ]       │   │ [ Cargar pago ]                  │
│ 1 dic · Efectivo   [Anulado]  Monto mal... │   └──────────────────────────────────┘
└────────────────────────────────────────────┘
```
- **Una sola acción primaria**: "Cargar pago" (ancla al panel) si hay saldo; si no, "Marcar realizada". "No se presentó" y "Cancelar reserva" pasan a **"Más opciones"** (menú con las palabras; ambos abren el diálogo destructivo con motivo y consecuencia). Cancelar se mantiene visible en texto, en `--danger`, dentro del menú.
- **Plata** es el panel más grande: saldo en `figure` 32 px, `PayMeter lg` a ancho completo con marca de seña rotulada ("seña $ 262.800"), debajo cobrado / total / descuentos. El mensaje de seña es una línea con ícono, en palabras.
- **Pagos**: filas con divisor; **un pago anulado ya no se tacha**: se muestra completo con insignia `muted` "Anulado" y el motivo en una línea, montos en `--ink-2` (legibles, 6:1), sin `line-through` salvo en el monto *cobrado* para no sumar a la vista. Muestra "Lo cargó Administración local" en `muted`.
- **Cargar un pago** vive a la derecha, pegajoso, con **fichas** para medio de pago (Transferencia / Efectivo / Tarjeta, 56 px) y el cálculo en vivo (Descuento / A cobrar) en un pie de pocillo.
- **Celular**: orden: encabezado con "Cargar pago" (ancho completo, 52 px) y "Más opciones"; Plata; Pagos; Cargar un pago (plegado dentro de un `details` abierto si se llegó por "Cargar pago"); Datos.

### 5.3 Calendario (`/calendario`, T19)
- **Escritorio**: título de mes `page` + `DateStepper` en modo mes ("‹ Noviembre · **Diciembre** · Enero ›", `Hoy`); papel con cuadrícula de 7 columnas; cada celda de 96 px: número `item` arriba a la izquierda, a la derecha "30" `count` (personas, ocultar si 0), y abajo una **barra apilada** de 8 px por actividad (los mismos colores) proporcional al día más lleno del mes; hoy con anillo ciruela de 2 px; día con exceso de cupo con triángulo `danger`; fondos fuera del mes en `muted`. Toda la celda es un enlace a `/dia/<fecha>`.
- **iPad**: celdas de 80 px, sin barra apilada (solo número y cifra).
- **Celular**: cuadrícula compacta de celdas de 52 px (número + punto de color de la actividad principal + cifra), debajo del mes la **lista del día elegido** (mismas filas del día, resumida) para no obligar a saltar de pantalla; el toque en un día la actualiza, y "Abrir el día" va a la vista del día.
- Vista **semana** (jefe de guías, entrega 5) queda como variante del mismo componente.
- Datos: `CalendarDay` ya existe en `types.ts`; el backend (T19) debe devolver por día y actividad `occupied` y `capacity`.

### 5.4 Ajustes (actividades, adicionales, temporadas, cuentas) y Usuarios
`PageHeader` + `SegmentedTabs` (sticky, 44 px) + `SettingsTable` (4.12). Escritorio: ancho 1040; celular: bloques por fila. Usuarios con avatar y estado de atención. Los diálogos de alta y edición son hojas en celular. Sin cambio de contenido ni de acciones.

### 5.5 Guías: bajadas del día y liquidación
**Bajadas del día**: `SegmentedTabs` ("Anotar bajadas / Liquidación") + `DateStepper` (el mismo del día) + **una línea de carga** en papel: `Guía` (desplegable 48 px) · `Actividad` (desplegable) · `Bajadas` (selector +/−) · `[ + Anotar bajadas ]` (primario, 52 px); en celular, apiladas. "Lo anotado este día" agrupado **por guía**: encabezado con avatar, nombre, "8 bajadas" y el total en pesos (solo administración), y debajo las líneas ("Rafting · 4 bajadas × $ 15.000 · $ 60.000", insignia `ok` "Pagado" con ícono). Vacío: papel con frase y el foco llevado a la línea de carga.
**Liquidación**: barra de filtro de vidrio con "Hasta" (campo de fecha) + "Ver liquidación"; **resumen** `Figure`: "A pagar hasta el 1 de diciembre: **$ 120.000** · 1 guía". Cada guía **con plata pendiente** es un papel: encabezado (avatar, nombre, "Último pago: ..." `muted`), a la derecha la cifra `figure` y el botón "Pagar a Guía Prueba R4" (primario) pegados; cuerpo con tabla de actividad (monograma, "8 bajadas × $ 15.000", subtotal) y los `details` "Ver el detalle por día" y "Pagos anteriores (1)". Las guías **sin nada pendiente** se juntan en una sola línea al pie ("Sin pendiente: Guía Ejemplo Dos, Guía Ejemplo Uno"), no una tarjeta cada una. Los guías jamás ven plata (sin cambio de reglas).

### 5.6 Ingresar y cambiar contraseña
- **Escritorio**: pantalla partida. Izquierda (55 %): lienzo de marca, el logo grande (120 px), una frase ("Las salidas de hoy, en un solo lugar." como propuesta; confirmar con la clienta) y una **cordillera** de tres crestas en SVG en la parte baja (naranja `#EA6524` al 30 %, ciruela al 25 %, bruma de río). Derecha: tarjeta de **vidrio** de 440 px con "Ingresar", mail, contraseña con el ojo (44 px), botón primario degradé de 52 px.
- **Celular**: arriba 30 % de marca con la cordillera y el logo; la tarjeta de vidrio se monta sobre el borde inferior de esa franja; campos de 48 px.
- `cambiar-contrasena`: misma estructura con título "Elegí tu contraseña" y una frase que explica por qué (es temporal).
- Es la única superficie donde el degradé ocupa área grande (figura detrás del logo), nunca texto.

### 5.7 404 y errores
Centradas, con cordillera, dentro del marco del panel cuando haya sesión ("Ir a hoy", primario).

---

## 6. Contraste medido (calculado, no estimado)

| Par | Relación |
|---|---|
| Blanco sobre `#b3420e` (tramo claro del degradé) | **5.67** |
| Blanco sobre `#76164e` (tramo oscuro) | 10.53 |
| Blanco sobre `#ea6524` (naranja del logo) | 3.29, **no se usa con texto** |
| Tinta `#2a1a22` sobre durazno `#f6d9c7` (lienzo más oscuro) | 12.34 |
| `--ink-2` actual `#6b5560` sobre durazno `#f6d9c7` | 5.07 |
| `--ink-2` propuesto `#5c4650` sobre durazno / sobre blanco | **6.40 / 8.58** |
| `--ink-2` propuesto sobre vidrio blanco al 68 % | 7.84 |
| Ciruela `#76164e` sobre blanco / sobre durazno | 10.53 / 7.85 |
| `ok` / `warn` / `danger` / `info` sobre su fondo suave | 5.52 / 5.24 / 6.24 / 4.91 |
| `danger` / `ok` texto sobre blanco | 7.53 / 6.39 |
| Borde de campo `#8f7c83` sobre blanco | 3.90 |
| Actividades (teal, indigo, violeta, tierra, oliva, pizarra) sobre su suave | 5.43 / 6.26 / 6.18 / 6.78 / 5.42 / 6.54 |
| Celda de lugar vacía (`#a08a94`) sobre blanco | **3.2** (gráfico complementario; el dato está en texto) |
| Relleno de medidor `ok` / `info` / `warn` (`#b7791f`) sobre blanco | 5.1 / 5.67 / 3.64 (con monto al lado) |
| Pista de medidor `#e9dde3` sobre blanco | 1.3: decorativa, no lleva información sola |

La verificación final sobre el píxel real del lienzo (vidrio sobre malla) la hace el reviewer con el DOM renderizado.

---

## 7. Lanes de construcción (3 a 4 agentes, archivos disjuntos)

Orden: **L0 en serie primero**, después L1 a L4 en paralelo. Nadie edita `src/views/shared/**`, `src/views/panel/**` ni `globals.css` después de L0 (si falta una primitiva, se pide a L0).

### L0 — Fundaciones (primero, en serie; es el cuello de botella)
- **Dueños**: `src/app/globals.css`, `src/app/layout.tsx`, `src/components/ui/{button,badge,input,textarea,select,tabs,dialog,sheet,alert-dialog,field,skeleton,checkbox}.tsx` (lane `shared`: lo hace el hilo principal o se le da permiso explícito al agente), `src/views/shared/**`, `src/views/panel/**`.
- **Entrega**:
  1. Tokens (sección 3): `--grad`, `--hair`, `--ink-2`, `.paper`, bruma de río; retirar `glass-flat` de las tarjetas.
  2. `ui/`: botón primario degradé + `btn-lg` (52), campos de 48, diálogo → hoja en celular, pestañas segmentadas, esqueleto con color visible, switch (si falta `Switch` en `base-nova`, pedir el componente al hilo principal; **no** instalar).
  3. `shared/`: nuevos `ActivityMark`, `Avatar`, `SeatStrip`, `PayMeter`, `DateStepper`, `SegmentedTabs`, `ChoiceTiles`, `Stepper`, `Figure`, `EmptyPageState` (con cordillera) y el SVG `Ridgeline`; cambios a `PageHeader` (+`back`), `Money` (`size/tone/strike`), `status-badge.tsx` (íconos + `rowStatus()`), `EmptyState`, `FormField`, `FormDialog`, `ConfirmDialog` (ícono + consecuencia), `PageContainer`, `ActiveToggle` (interruptor), `SettingsList` → `SettingsTable`/`SettingsRow` (celdas de encabezado), `ActivityPill` se reemplaza por `ActivityMark` (se deja un alias por una rebanada y se borra al final).
  4. `panel/`: `AppShell` (botón "Nueva reserva", ítems con pocillo, pie con avatar y rol, barra superior móvil no fija con menú de usuario, barra inferior de cinco con el botón central), `NavLinks`, `SettingsNav` → `SegmentedTabs`, `PanelLoading` (esqueleto fiel).
  5. `not-found` y `error.tsx` de `(panel)` con marco.
- **Aceptación**: `typecheck` y `lint` limpios; ninguna vista existente rompe (las nuevas primitivas son aditivas, y las que cambian mantienen las props viejas hasta que las lanes migren); revisión visual rápida del menú y del botón en 1440 y 390.
- **No**: tocar `src/views/day|bookings|settings|guides|users|auth|payments`.

### L1 — Día y calendario
- **Dueños**: `src/views/day/**`, `src/views/calendar/**` (nuevo), `src/app/(panel)/dia/**`, `src/app/(panel)/calendario/**`.
- **Entrega**: `DayView` según 4.2 a 4.6 y 5.1 (`DayBand`, `LoadStrip`, `TimeBlock` con línea y `NowMarker`, `DepartureBlock`, `EmptySlotChip`, `BookingRow`, rail "Para resolver" plegable en iPad y celular); calendario según 5.3 (T19) con su `loading.tsx`.
- **Dependencias**: backend agrega `depositCents` a `DayBooking` y, para el calendario, `capacity` por actividad y día; `lib/dates` expone la hora actual de Buenos Aires.
- **Reglas**: la plata nunca se suma en la vista; la vista del día no recibe plata de guías; WhatsApp reservado para la entrega 2 (solo el espacio).

### L2 — Reservas y pagos
- **Dueños**: `src/views/bookings/**`, `src/views/payments/**`, `src/app/(panel)/reservas/**`.
- **Entrega**: reserva nueva con fichas, selector +/− y resumen pegajoso (5.2); detalle con una acción primaria, "Más opciones", panel de Plata con `PayMeter lg`, pagos sin tachar, "Cargar un pago" pegajoso con fichas de medio de pago y cálculo en vivo; diálogos destructivos con consecuencia y motivo.
- **Dependencias**: ninguna nueva de backend si el controller de horarios ya devuelve los horarios por actividad (hoy los devuelve); "quedan N" en las fichas de horario es opcional (pedido al backend si se quiere).

### L3 — Ajustes y usuarios
- **Dueños**: `src/views/settings/**`, `src/views/users/**`, `src/app/(panel)/ajustes/**`.
- **Entrega**: tablas de actividades, adicionales y cuentas con encabezado único y switch "Activa"; temporadas con chips y "+ Horario"; usuarios con avatar, insignias y "Restablecer"; diálogos como hojas en celular; `SegmentedTabs` pegajoso.

### L4 — Guías y acceso
- **Dueños**: `src/views/guides/**`, `src/views/auth/**`, `src/app/(panel)/guias/**`, `src/app/(auth)/**`, `src/app/ingresar/**`.
- **Entrega**: conteo con línea de carga y agrupado por guía, liquidación con resumen, guías sin pendiente colapsadas y cifra pegada al botón de pagar (5.5); Ingresar y Cambiar contraseña partidos con cordillera (5.6).

Después de L1 a L4: `code-reviewer` + una pasada de **`impeccable-finish-reviewer`** contra este documento y las maquetas (una ronda por lotes de 1440 y 390; contraste sobre píxeles reales; foco por teclado; `prefers-reduced-motion`), y recién ahí `DESIGN.md` se regenera con `document` desde lo construido (este archivo no lo reemplaza).

---

## 8. Riesgos y notas

- **Vidrio y rendimiento**: el blur queda en ~8 superficies (menú, cápsulas, banda, diálogos, filtros), no en cada tarjeta: mejora PCs viejas respecto de hoy. `prefers-reduced-transparency` ya vuelve a blanco.
- **Cupo por actividad, no por horario**: la tira de horarios muestra personas y marca el exceso por actividad. No dibujar nunca una barra de "cupo del horario" (no existe esa regla).
- **Estado de pago en la vista del día**: se comunica con "Debe $ X", medidor y `aria-label`; la insignia `Pago parcial` / `Señó` queda para el detalle y listas. Si Administración extraña la palabra en la fila, se agrega como texto de la línea 2 sin cambiar la estructura.
- **Letra del monograma**: iguales iniciales entre actividades (Rafting, Rappel) se resuelven con color + nombre. Si molesta, usar dos letras ("Ra", "Rp") con el mismo componente.
- **Lo que no se hizo**: no se comprobó el aspecto con datos reales (no existen); no hay maqueta de reserva nueva, detalle, ajustes ni ingresar (solo ASCII); la silueta de cordillera es una propuesta a dibujar en L0/L4, no un asset existente; la frase de Ingresar es propuesta y requiere visto bueno de la clienta.
