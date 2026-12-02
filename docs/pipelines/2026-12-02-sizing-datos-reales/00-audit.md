# Auditoría de escala: la interfaz con datos reales

Fecha: 2026-12-02. Alcance: Hoy, calendario del marco, Guías (Anotar bajadas y Liquidación) y Balance.
Solo auditoría: no se tocó ningún archivo de código y no se escribieron tests.

Base de datos local con carga fuerte de prueba: ~9.500 reservas, 2.784 salidas, 25 guías, 1.164 conteos, 600 egresos.
Capturas con el arnés CDP headless en 1440×900, 1920×1080 y 390×844. Todas están en
`/private/tmp/claude-501/-Volumes-SSD-Work-base/bc8a49df-0f15-40e0-9eb6-73ce4009edd6/scratchpad/e2e-exp/audit/`
(se citan abajo como `audit/<archivo>`). El detector empaquetado de impeccable corrió sobre `src/views` y `src/app`.

Una advertencia de contexto antes de leer los hallazgos. El volumen de prueba es mucho mayor que el real: 18 horarios por día
(el cliente real tiene 3 a 5 por temporada), 118 reservas en un día, 183 millones en 30 días. Por eso cada hallazgo dice si
sobrevive a una escala real o si solo duele con la carga de prueba. Los P0 y P1 son los que duelen también con un negocio de
un décimo de este tamaño.

## Puntaje de salud

| # | Dimensión | Puntaje | Hallazgo clave |
|---|-----------|---------|----------------|
| 1 | Accesibilidad | 3 | Contadores del calendario a 12 px (el piso es 16); celdas de día de 40 px de alto; segmentos del gráfico de Hoy a 1,5 a 2,4:1 de contraste y sin otro código que el color |
| 2 | Rendimiento | 2 | Liquidación pinta 23 guías con su cuaderno entero (13.833 px de alto, 98 botones, sin paginar ni buscar); el gráfico de Hoy dibuja 339 rectángulos de 4 px |
| 3 | Responsive | 3 | Sin desborde horizontal en ninguna pantalla a 390 px; pero Hoy mide 9.990 px, el mes 7.016 px y las iniciales de las tarjetas se montan |
| 4 | Tematización | 3 | Tokens bien usados; un `#ffffff` literal en `HolderAvatar`, un tamaño fuera de la escala, y el easing con rebote del detector |
| 5 | Integridad de implementación | 3 | Sistema coherente y propio del producto; la deriva está en la leyenda y las 15 capas de color de Hoy, que rompen la regla de las tres familias de color |
| **Total** | | **14/20** | **Bueno: atender las dimensiones débiles (rendimiento y datos a escala)** |

## Veredicto de integridad de implementación

**Pasa, con reservas.** El sistema es del producto y no intercambiable: cromo gris, tinta, naranja solo en la acción principal,
tarjetas pastel por actividad, plata en tabulares, `Money` y `formatMoney` compartidos. El detector sacó un solo problema real y
un aviso:

- `src/app/globals.css:139` `--ease-spring: cubic-bezier(0.25, 1.12, 0.4, 1)` (rebote). Es el easing del contador de
  `quantity-stepper.tsx:18,24` y de `globals.css:271,273`. Verificado: no es un falso positivo, pero no afecta nada de lo
  auditado acá. P3.
- `src/views/finance/results-view.tsx:109` `text-[2.5rem]` fuera de la escala de DESIGN.md (aviso, no cuenta como falla).
  Verificado: es el tamaño móvil de la cifra del veredicto. P3.

Lo que sí falla es de proporción y no lo ve ningún detector: tarjetas con leyendas de 17 ítems, insignias que se pisan
con los números, barras de 6 px.

## Resumen ejecutivo

- Puntaje: **14/20 (Bueno)**.
- Hallazgos: **P0 0 · P1 7 · P2 9 · P3 6** (22 en total; los 8 pedidos por el usuario están en P1 o P2).
- Los cinco que más pesan:
  1. Hoy → Ingresos y egresos: leyenda de 17 ítems (132 px de alto) y gráfico de 254×96 px con 15 capas de color casi invisibles.
  2. Liquidación: 23 tarjetas con la hoja del cuaderno desplegada, 13.833 px de scroll, sin búsqueda; hay que pasarla a tabla con fila desplegable.
  3. Insignias del mini calendario: 12 px, se montan sobre el número vecino y sobre la letra del día de la semana.
  4. Tarjetas de salida: las iniciales se desbordan y se tapan entre sí; "6 reservas" y "7 de 12 personas" se parten en dos líneas.
  5. Hoy en 1440: la agenda tiene 18 columnas de 208 px y solo se ven 5; lo que ya salió ocupa el lugar de lo que falta.
- Siguiente paso: dos carriles disjuntos (sección final). Carril A arregla el marco y Hoy; Carril B, Guías y Balance.

## Qué se revisó

| Pantalla | 1440 | 1920 | 390 | Archivos |
|---|---|---|---|---|
| `/dia/2026-12-02` | sí | sí | sí | `audit/1440-dia-0212.png`, `audit/1440-dia-0212-full.png`, `audit/1920-dia-0212.png`, `audit/390-dia-top.png`, `audit/390-dia-cards-crop.png` |
| `/dia/2026-12-05` (sábado) | sí | sí | sí | `audit/1440-dia-0512.png`, `audit/1920-dia-0512.png`, `audit/390-dia-0512-full.png` |
| `/dia/2026-12-02?salida=12172` (panel abierto) | sí | no | no | `audit/1440-dia-sal-ok.png` |
| Tooltip del gráfico de Hoy | sí (2×) | no | no | `audit/1440-flow-hover.png` |
| Mini calendario ampliado | sí (2×) | no | no | `audit/1440-minical-2x.png` |
| `/calendario/2026-12` | sí | sí | sí | `audit/1440-cal-12.png`, `audit/390-cal-12.png` |
| `/guias/liquidacion` | sí | sí | sí | `audit/1440-liq.png`, `audit/1440-liq-mid.png`, `audit/390-liq-top.png`, `audit/1440-liq-full.png` |
| `/guias/conteo/2026-12-02` y `/2026-11-28` | sí | sí | sí | `audit/1440-conteo-1128.png`, `audit/390-conteo-top.png` |
| `/balance` (Este mes) | sí | sí | sí | `audit/1440-bal-full.png` |
| `/balance?desde=2026-09-21&hasta=2026-12-02` | sí | no | sí | `audit/1440-bal-wide-full.png`, `audit/390-bal-wide-full.png` |
| `/balance/ingresos` | sí | sí | no | `audit/1440-bal-ing-top.png` |

Qué no pude o no hice, dicho claro:

- **"Temporada" en Balance no estresa nada.** La temporada de verano arranca el 1 de diciembre y el rango se recorta a hoy, así
  que da lo mismo que "Este mes" (2 días, 2 barras gigantes). Para ver el escala usé un rango propio del 21 de septiembre al
  2 de diciembre (primavera + verano). No probé "Este año".
- **El id de salida que pasaron no fue el que primero capturé.** La primera ronda abrió `?salida=` sobre el 5 de diciembre
  (id de otro día) y no mostró panel; la repetí sobre el 2 de diciembre en 1440. El panel abierto en 1920 y en 390 (que en
  celular es una ruta a pantalla completa) no se capturó.
- **No encontré una tarjeta con "+N" para la prueba del panel**; usé la primera salida del día (7 de 12 personas, 07:00).
  El desborde de iniciales está documentado con las capturas de la grilla (`audit/1440-dia-0212.png`: "LL ST FZ VE +2") y del
  celular (`audit/390-dia-cards-crop.png`: "BE LC GC RD +2").
- **Objetivos táctiles**: conté los elementos de menos de 44 px (35 a 38 en escritorio, 8 en Hoy a 390). Deduzco que 35 son las
  celdas de día del mini calendario (`month-grid.tsx:97` `h-10`) por la cuenta (5 filas × 7), pero no listé cada uno.
- **Contraste**: medí por cálculo solo los colores del gráfico (abajo). No medí texto sobre cada fondo con herramienta.
- **No ejercité** teclado, gestos táctiles, `prefers-reduced-motion`, ni lectores de pantalla. El detector no cubre eso.
- 1920 de Liquidación y de Conteo se capturaron pero no se inspeccionaron en detalle (misma estructura que 1440).
- El círculo "N" abajo a la izquierda de algunas capturas es el indicador de desarrollo de Next, no de la app.

---

## Hallazgos por severidad

### P1 — Mayor

#### [P1] 1. Insignias de cantidad del mini calendario: grandes, feas y pisan el número (pedido 1)

- **Ubicación**: `src/views/panel/booking-counts.tsx:79-89` (`CountBadge`, clase en la línea 84), usada en `mini-calendar.tsx:27` y `week-strip.tsx:53`; la celda en `src/views/shared/month-grid.tsx:84` (círculo `size-9`) y `:97` (fila `h-10`).
- **Categoría**: Responsive / Accesibilidad / Integridad.
- **Evidencia**: `audit/1440-minical-2x.png`. Cada insignia mide 22×20 px (30×20 con tres cifras), texto `text-xs` (12 px), `absolute -top-1.5 -right-2`. Con cifras de 75 a 203 la píldora sobresale de la celda, tapa el borde derecho del número de al lado ("1" queda bajo el "92") y en la tira de la semana del celular (`audit/390-dia-top.png`) tapa la letra del día. Con 3 cifras roza la columna vecina. El día elegido queda con la insignia "118" montada sobre el círculo negro.
- **Impacto**: ruido en lo primero que se ve del marco, en todas las pantallas. Y la cifra no sirve para decidir: "118 contra 92" no cambia nada para quien elige un día. 12 px rompe el piso de 16 px.
- **Estándar**: piso de CLAUDE.md (cuerpo nunca menos de 16 px); WCAG 1.4.4 (cifras que no escalan).
- **Decisión de diseño**: sacar la cifra de la celda. En su lugar, una **barra de carga de 3 escalones** pegada al borde inferior de la celda, fuera del círculo: 3 px de alto y 8 / 14 / 20 px de ancho, tinta al 40 % (`bg-ink/40`), según el tercio del mes en que cae la cantidad (terciles de los días con reservas del mes que se ve; días sin reservas, nada). La fila del mini calendario pasa de `h-10` a `h-11` (44 px, que además la lleva al mínimo táctil). El punto rojo del feriado queda adentro del círculo como hoy; la barra va afuera, así no compiten. La cantidad exacta queda en el `aria-label` del enlace (ya está en `dayLabel`) y en `title`, y se lee entera en el mes y en la agenda. La leyenda de abajo suma una línea de texto de 16 px: "Barra: más o menos reservas". El mismo componente lo usa la tira de celular: ahí la barra va debajo del círculo, sin pisar la letra.
- **Cambia el brief**: `.impeccable/surfaces/src-app-panel-dia-fecha-page-tsx.md` y DESIGN.md dicen "el número de reservas de cada día en la esquina superior derecha". Esta decisión lo reemplaza; el implementador lo deja asentado en DESIGN.md.
- **Comando sugerido**: `/impeccable layout`, después `/impeccable polish`.

#### [P1] 2. Hoy → Ingresos y egresos: la leyenda lista cada categoría (pedido 2)

- **Ubicación**: `src/views/finance/flow-card.tsx:48-58` (`LegendGroup`) y `:212-229` (bloque "Siempre a la vista").
- **Categoría**: Integridad / Responsive.
- **Evidencia**: `audit/1440-dia-0212.png`. Son 17 ítems en dos grupos: 6 actividades + 10 de "Salió" (8 categorías + "Por pagar a guías"; ver la leyenda en 1440: 7 y 10 ítems). Mide 52 + 80 = **132 px** a 1440 y 76 px con el panel abierto, y es lo que fija la altura de las tres tarjetas (370 px). El mismo desglose ya está en el tooltip (`audit/1440-flow-hover.png`).
- **Impacto**: la leyenda más larga de la pantalla describe el gráfico más chico, y empuja la agenda 100 px hacia abajo.
- **Decisión de diseño**: la leyenda siempre visible pasa a **tres ítems, en una sola línea**: `■ Entró   ■ Salió   ■ Por pagar a guías` (cuadradito de color + texto de 16 px; el tercero solo si `pendingGuideCents > 0`). El desglose por actividad y por categoría vive únicamente en el tooltip (`FlowTooltip`, `:62-100`), que ya lo trae. Se borran `LegendGroup` y el cálculo de `activityIds` / `categories` para la leyenda. Para que la leyenda de tres sea cierta, los segmentos dejan de ser 15 colores: ver el hallazgo 3.
- **Comando sugerido**: `/impeccable distill`.

#### [P1] 3. Hoy → Ingresos y egresos: los segmentos no se ven (pedido 3)

- **Ubicación**: `flow-card.tsx:158-159` (`ChartContainer ... h-24`, `barCategoryGap="14%"`), `:122` (`layer` con `strokeWidth: 2` y `radius: 4`), `:170-177` (una `Bar` por actividad y por categoría), `:144` (`@4xl:grid-cols-[auto_1fr]`), `today-cards.tsx:23`.
- **Categoría**: Accesibilidad / Integridad.
- **Evidencia**: `audit/1440-dia-0212.png` y `audit/1440-dia-sal-ok.png`. A 1440 el SVG mide **254×96 px**, con **339 rectángulos** para 30 barras (≈4 px de ancho; el trazo blanco de 2 px se come la mitad de cada segmento fino) y la cifra "$ 183.731.686" se queda con la mitad del ancho de la tarjeta. Contraste calculado de los colores de las capas contra blanco: sueldos 2,3; termas 1,86; comida 1,51; alquiler 2,37; transporte 2,21; nafta 1,50; servicios 1,61; otros 1,61; actividades 1,96 a 4,7. Ninguna capa pastel llega a 3:1, y el color es el único código del segmento.
- **Impacto**: parece confeti; no se lee cuánto entró contra cuánto salió, que es la pregunta de la tarjeta.
- **Estándar**: WCAG 1.4.11 (contraste de objetos gráficos, 3:1) y la regla de las tres familias de DESIGN.md (15 colores de capa en 96 px).
- **Decisión de diseño**:
  - **Tres capas, no quince.** Arriba de la línea de base, `chart-income` (#2F9E63, 3,39:1); abajo, `chart-expense` (#E2766A, 2,99:1, ya está en tokens) y `chart-pending` (#8B9099, 3,21:1) para lo por pagar a guías. Un solo `Bar` por capa; `rowOf` suma al nivel que ya trae `incomeCents`, `expenseCents` y `pendingGuideCents`, así que **no se calcula plata en la vista**. El desglose queda en el tooltip.
  - **Alto 96 → 128 px** (`h-32`), sin trazo blanco (`strokeWidth` 0) y con `minPointSize={2}` en cada `Bar`, para que un tramo chico no desaparezca.
  - **Ancho**: la cifra del resultado sube arriba a todo el ancho de la tarjeta y el gráfico se estira debajo, en la fila siguiente (hoy comparten fila desde `@4xl`). Resultado: gráfico ≈ 467 px de ancho a 1440, 30 barras de 12 a 14 px.
  - **Altura de la tarjeta**: cabecera + cifra + gráfico 128 + eje + leyenda de una línea ≈ 300 px (hoy 370). Las tres tarjetas bajan juntas 70 px.
  - **Cifra grande**: ver el hallazgo 12 (compacto a partir de 10 millones).
  - Si la oficina prefiere conservar las capas por actividad: mínimo `h-40`, 14 barras como máximo (cortar `series` a las últimas 14), `minPointSize` 3 y la leyenda de actividades fuera, con los colores `-dot` más oscuros. No lo recomiendo: no pasa 3:1.
- **Cambia el brief**: el resumen de Hoy dice "barras apiladas con signo, leyenda siempre visible, tooltip como desglose". Se mantiene el signo y el tooltip; la capa pasa de categoría a tipo. Documentar en DESIGN.md → Resumen de Hoy.
- **Comando sugerido**: `/impeccable distill`, después `/impeccable layout`.

#### [P1] 4. Tarjetas de salida: las iniciales se desbordan y "6 reservas" se parte (pedido 4)

- **Ubicación**: `src/views/day/departure-card.tsx:99-104` (pie), `:90` (título `text-xl`), `src/views/shared/holder-avatars.tsx:42-56` (`AvatarStack`, `max = 4`, `size-8`, `-space-x-2`), `src/views/day/day-view.tsx:97` (columnas `minmax(13rem,1fr)`).
- **Categoría**: Responsive.
- **Evidencia**: `audit/1440-dia-0212.png` ("LL ST FZ VE" con "+2" montado fuera del borde derecho de la tarjeta de 17:30; "AV JH DH LB" se sale a la columna de al lado), `audit/1920-dia-0212.png` (lo mismo en 15:00 y 16:00), `audit/390-dia-cards-crop.png` ("BE LC GC RD +2" con las "D" y "C" cortadas por el círculo siguiente). Ancho útil de la tarjeta a 208 px: 208 − 32 − 32 = 144 px; la pila de 4 iniciales más el "+N" ocupa 32·5 − 8·4 = 128 px, y a "3 reservas" le quedan 16: por eso se parte en dos líneas ("3 / reservas", `audit/1440-dia-0212.png`, columna de 16:30). "7 de 12 personas" también salta a dos líneas ("personas" cae solo) en el 100 % de las tarjetas de 208 px.
- **Impacto**: la tarjeta es el elemento más repetido de la pantalla central; en un día cargado se ven 30 con el mismo defecto. Las iniciales tapadas por el solapamiento son ilegibles (aunque es decorativo, se ve roto).
- **Decisión de diseño**:
  - **Pie en una sola línea que nunca se desborda**: "6 reservas" con `whitespace-nowrap` y las iniciales con `min-w-0 overflow-hidden`. `AvatarStack` pasa a `max = 3` por defecto y a **2 cuando el contenedor es angosto** (`@max-[15rem]`, que el `DepartureCard` ya usa como contenedor), círculos de 28 px, con `-space-x-1` y `ring-2 ring-white`, de modo que el solapamiento no coma letras. "+N" va en el mismo tamaño.
  - **Título**: "7 de 12" en `text-xl` y la palabra "personas" como texto gris de 16 px en la misma línea (`"7 de 12 personas"` → `<b>7 de 12</b> <span class="text-muted-foreground">personas</span>` con `flex-wrap`, y si no entra, "personas" baja sola pero queda bajo un número, no cortando uno). Con eso la tarjeta pasa de ~240 px a ~200 px.
  - **El hueco de `HolderAvatar`**: usa `#ffffff` literal (`holder-avatars.tsx:30`); pasar a `var(--background)`.
- **Comando sugerido**: `/impeccable adapt`.

#### [P1] 5. "Falta cobrar hoy": la barra multicolor no tiene leyenda y no mide nada (pedido 5)

- **Ubicación**: `src/views/day/today-cards.tsx:52-58` (`owing.map`, `flex: s.owedCents`, `min-w-1.5`).
- **Categoría**: Integridad.
- **Evidencia**: `audit/1440-dia-0212.png` y `audit/390-dia-top.png`. 14 salidas con deuda dan 14 segmentos; a 1440 miden `[6, 6, 8, 8, 6, 6, 6, 6, 17, 6, 12, 13, 6, 21]` px: el 70 % está clavado en el mínimo de 6 px, así que el ancho **no es proporcional a la deuda** y solo se ve una hilera de puntos de colores. El color es la actividad (6 colores repetidos en 14 segmentos) y nadie sabe qué significa ni cuál salida es.
- **Impacto**: la tarjeta que responde "quién debe plata" hoy es la que menos se entiende; el usuario lo marcó.
- **Decisión de diseño**: **sacar la barra y poner las tres salidas que más deben**, como lista: punto de color de la actividad, "Rafting 14:30" y el monto a la derecha en rojo (`Money`, tabulares). Debajo, un enlace de texto "y 11 salidas más" que lleva a la agenda (queda en la misma pantalla; el primero de la lista es un enlace a esa salida con `?salida=`). Es un ranking, no un gráfico: sale de `schedule.slots` ya ordenado por `owedCents` (ordenar no es sumar, la vista sigue sin calcular plata). El hueco vertical que hoy deja la barra al fondo de la tarjeta (270 px vacíos) se llena con las tres filas. Si no hay deuda, "Todo cobrado" como hoy.
- **Cambia el brief**: la tarjeta pasa de "barra partida por salida que debe" a "las tres salidas que más deben".
- **Comando sugerido**: `/impeccable clarify`.

#### [P1] 6. Liquidación: 23 tarjetas con el cuaderno desplegado (pedidos 6 y 7)

- **Ubicación**: `src/views/guides/settlement-view.tsx:42-46` (lista de `GuideCard`), `:68-142` (`GuideCard`), `:145-250` (`NotebookSheet`), `:27` (orden).
- **Categoría**: Rendimiento / Integridad.
- **Evidencia**: `audit/1440-liq.png`, `audit/1440-liq-mid.png`, `audit/390-liq-top.png`. La página mide **13.833 px** a 1440 y **16.195 px** a 390; cada guía ocupa 485 a 996 px (la hoja de bajadas va siempre abierta) y la página renderiza 98 botones. No hay forma de buscar a un guía ni de ver la lista entera: hay que bajar 14 pantallas para llegar al último. El total que se debe pagar no está en ningún lado.
- **Impacto**: la liquidación se hace un día por semana y hay que pagarle a cada uno; con 25 guías el trabajo es ir de uno en uno. Hoy se pierde el hilo. Incumple "Toda lista se pagina" (CLAUDE.md, Arquitectura).
- **Decisión de diseño**: **una tabla con filas desplegables.**
  - Tabla (`src/components/ui/table.tsx`, ya instalada) con columnas: **Guía** (avatar chico + nombre + "Desactivado" si corresponde) · **Último pago** · **Bajadas pendientes** (número) · **A pagar** (monto, derecha, tabulares) · **Pagar** (botón naranja `Pagar $ X`, 44 px; solo si hay pendiente) · una flecha ▾ al final. Las filas con deuda arriba, como hoy (`:27`).
  - Cada fila se despliega con un botón de ancho completo (`aria-expanded`, `aria-controls`; no `<details>` porque la fila de una tabla no puede contener otra tabla): al abrirla aparece una segunda fila (`colSpan`) con **la hoja del cuaderno y el historial de pagos tal cual están hoy** (se reutilizan `NotebookSheet` y `PaymentItem` sin cambios de contenido). Cerrada por defecto; abierta sola cuando el filtro deja un solo guía.
  - **Fila de totales arriba de la tabla**, en el mismo estilo del `Total` del cuaderno: "N guías · A pagar $ X".
  - **Celular** (< `md`): la misma fila como bloque apilado: nombre y monto a la derecha, "Último pago" abajo, botón Pagar de ancho completo, y la flecha para desplegar. El cuaderno del celular (la lista por día) se reutiliza adentro.
  - Altura: 23 filas × 64 px ≈ 1.500 px con todas cerradas, contra 13.833 px.
  - Con 25 guías no hace falta paginar la tabla si cada fila mide 64 px; sí si se cargan más de 50: dejar el filtro y no el paginador, que complicaría el "A pagar" total.
- **Comando sugerido**: `/impeccable layout`, después `/impeccable adapt`.

#### [P1] 7. Liquidación y Anotar bajadas: no hay búsqueda (pedido 7)

- **Ubicación**: `src/views/guides/settlement-view.tsx:30-47`, `src/views/guides/count-view.tsx:96-135` (grilla de tarjetas) y `:80-94` (cabecera).
- **Categoría**: Integridad.
- **Evidencia**: `audit/1440-conteo-1128.png` (25 tarjetas en dos columnas, 2.752 px a 1440, 5.454 px a 390), `audit/390-conteo-top.png`.
- **Impacto**: al cierre del día la oficina anota por guía, con la planilla de papel al lado; tiene que recorrer 25 tarjetas. Y el día de pago, ir a buscar a un guía lleva varias pantallas.
- **Decisión de diseño**: un **campo de búsqueda por nombre** arriba de la lista, en las dos pantallas.
  - Un `Input` de shadcn con ícono de lupa, etiqueta visible "Buscar guía" (no solo placeholder), 44 px de alto, filtra mientras se escribe, sin tildes ni mayúsculas, y un botón "Borrar" cuando tiene texto. Si no hay resultados, un estado vacío con palabras: "Ningún guía se llama así. Probá con otro nombre."
  - **El texto no va a la URL**: los nombres de guías son datos personales (CLAUDE.md, Ley 25.326). Es un campo de estado local (`'use client'`, solo el campo y el filtro; la lista llega del servidor como props y se filtra en el cliente, una sola lectura).
  - En **Anotar bajadas** suma un conmutador "Faltan anotar (N)" al lado de la búsqueda: muestra solo los guías sin renglones del día, que es lo que la oficina necesita al cerrar. Sin búsqueda ni conmutador activo, queda como hoy.
  - En Liquidación, el campo convive con el selector "Pagar hasta el" (`until-form.tsx`); van en la misma fila en escritorio y apilados en celular.
- **Comando sugerido**: `/impeccable shape` (el campo), después `/impeccable layout`.

---

### P2 — Menor

#### [P2] 8. Rentabilidad por actividad: "De cada $ 100" → porcentaje (pedido 8)

- **Ubicación**: `src/views/finance/results-view.tsx:153` (`percent100`), `:193` (encabezado), `:207` y `:223` (celdas).
- **Categoría**: Integridad.
- **Evidencia**: `audit/1440-bal-full.png`: la columna dice "$ 95", "$ 99", "$ 98", "$ 82"; es un porcentaje disfrazado de pesos, y a la derecha de "Quedó $ 8.369.440" se lee como otro monto. "General" muestra "–".
- **Decisión de diseño**: el encabezado pasa a **"Margen"** y las celdas a `95 %` (con espacio, igual que el resto de la pantalla: "47 %" en la dona), tabulares y alineadas a la derecha, con el mismo color de plata que `Quedó` (verde, rojo si es pérdida; `resultTone`). Los márgenes de `null` quedan en "–". En el bloque apilado del celular (`:224-265`) se suma al lado del `Quedó` ("$ 8.369.440 · 95 %"). `marginPercent` ya llega entero desde la base: no se calcula nada en la vista. La frase `MarginSentence` (`:83-87`) se conserva: es la tesis del veredicto y la usa Hoy.
- **Comando sugerido**: `/impeccable clarify`.

#### [P2] 9. El filtro de actividades del marco no se puede usar en pantallas de 900 px de alto

- **Ubicación**: `src/views/panel/app-shell.tsx:35` (columna con `overflow-y-auto`), `src/views/panel/activity-filter.tsx:36-60`.
- **Categoría**: Responsive.
- **Evidencia**: `audit/1440-dia-0212.png`: en 1440×900 el mini calendario, la leyenda y la lista de seis actividades no entran, y la lista queda en una ventana de ~60 px de alto que muestra "Cabalgata" y medio "Kayak"; hay que hacer scroll adentro de una ventana chica para llegar a las otras cuatro. En 1920×1080 se ven cinco de seis.
- **Impacto**: el filtro es la herramienta para ver una sola actividad en una agenda con 18 columnas; hoy no se alcanza.
- **Recomendación**: pasar las actividades de una lista de renglones de 44 px a una **grilla de dos columnas** de casillas (`grid-cols-2`, nombre truncado, 44 px de alto): seis actividades ocupan 3 filas (150 px en vez de 300 px). Acortar la leyenda de temporadas a una línea ("Temporada: Verano 2026-27") cuando entra una sola.
- **Comando sugerido**: `/impeccable adapt`.

#### [P2] 10. Mini calendario y tira de la semana: celdas de 40 px

- **Ubicación**: `month-grid.tsx:97` (`h-10`), `week-strip.tsx:38` (`h-16`, correcto).
- **Categoría**: Accesibilidad / Responsive.
- **Evidencia**: 35 de los 36 elementos de menos de 44 px contados en escritorio son las celdas de día (7 columnas × ~42 px de ancho × 40 px de alto).
- **Recomendación**: `h-11` (se resuelve junto con el hallazgo 1). El círculo de 36 px se queda; la celda táctil es la que sube.
- **Comando sugerido**: `/impeccable adapt`.

#### [P2] 11. Hoy en 1440: 18 columnas de 208 px y solo se ven 5

- **Ubicación**: `src/views/day/day-view.tsx:90-122` (grilla `md:auto-cols-[minmax(13rem,1fr)] md:grid-flow-col`), `now-scroller.tsx`.
- **Categoría**: Responsive.
- **Evidencia**: `audit/1440-dia-0212.png` (arranca en 16:30, con "Ya salió" en las 5 de la izquierda y media columna cortada); `audit/1440-dia-0212-full.png` (la grilla mide 3.744 px de ancho para 1.096 px de pantalla); `audit/390-dia-0212-full.png` (9.990 px de alto: 18 secciones apiladas).
- **Impacto**: el scroller sabe llevar a "ahora", pero la pantalla central muestra 5 de 18 y las salidas que ya salieron ocupan lugar donde se ve lo que falta. Con los 3 horarios reales del cliente el problema se achica; con 6 o 7 horarios en temporada alta vuelve.
- **Recomendación**: los horarios que ya salieron se **pliegan en una columna angosta** (rail de 4 rem con la hora y la cantidad de personas, sin tarjetas), y un botón "Ver los 11 que ya salieron" la despliega. Los que faltan conservan el ancho de 13 rem. En celular, las secciones que ya salieron arrancan **colapsadas** en una sola línea ("11 horarios ya salieron · ver"), con "Ahora" justo debajo. La pastilla "Ahora" y su línea quedan como están.
- **Comando sugerido**: `/impeccable layout`.

#### [P2] 12. Importes de 9 dígitos: tarjetas de Hoy y centro de la dona

- **Ubicación**: `flow-card.tsx:149` (`Money` en `FIGURE`), `src/views/finance/donut.tsx:91,142` (`amountText.length > 11 ? "text-2xl" : "text-[1.875rem]"`), `results-view.tsx:107-111` (veredicto), `src/lib/money.ts:14-18` (`formatMoneyCompact` ya existe).
- **Categoría**: Responsive.
- **Evidencia**: `audit/1440-dia-0212.png` ("$ 183.731.686" ocupa la mitad de la tarjeta del gráfico), `audit/1440-bal-wide-full.png` ("$ 340.019.977,50" en el centro de la dona se sale del hueco y toca los segmentos violeta y verde de los costados; "$ 166.144.577,50" en el veredicto, con centavos).
- **Impacto**: con el volumen real (un décimo, o menos) no pasa; con el de prueba es el defecto más visible de Balance.
- **Recomendación**: a partir de **10 millones** de pesos, las cifras de tarjetas y del centro de la dona usan el formato compacto (`$ 183,7 M`, con el monto exacto en `title` y en texto solo para lector de pantalla); el veredicto y las tablas siguen con el monto completo (es el dato que la familia copia a mano). Carril B resuelve el centro de la dona; Carril A, las tarjetas de Hoy; ambos con `formatMoneyCompact` de `src/lib/money.ts` directo, sin tocar `money.tsx`.
- **Comando sugerido**: `/impeccable adapt`.

#### [P2] 13. Mes en celular: 213 px por día, 7.016 px en total

- **Ubicación**: `src/views/calendar/month-view.tsx:96-110` (lista de celular con `ActivityLines long`).
- **Categoría**: Responsive.
- **Evidencia**: `audit/390-cal-12.png`: cada día lista las 6 actividades en renglones de 32 px.
- **Recomendación**: en celular, un renglón por día de ~64 px: número y día de la semana, total de personas, y a la derecha los puntos de color de las actividades con su cantidad (`● 62 ● 35 …`, que envuelven a la línea siguiente si no entran). El detalle por actividad se abre tocando el día, como hoy. En escritorio, cada celda con 6 actividades (`:136-141`, `min-h-32`, ~390 px por semana, `audit/1440-cal-12.png`) se queda: es lo que pidió la oficina. Si crece más de 6, recortar a las 4 mayores y "+2".
- **Comando sugerido**: `/impeccable adapt`.

#### [P2] 14. Conteo diario: la grilla de 2 columnas deja huecos y la leyenda queda lejos

- **Ubicación**: `src/views/guides/count-view.tsx:96` (`grid items-start gap-4 xl:grid-cols-2`) y `:137-148` (leyenda de palitos).
- **Categoría**: Responsive.
- **Evidencia**: `audit/1440-conteo-1128.png`: tarjetas de alturas distintas con `items-start` dejan un hueco bajo "Carolina Díaz" (≈90 px) y otro bajo cada fila corta. En celular, 25 tarjetas de 150 px (5.454 px) donde 10 son "Sin bajadas anotadas".
- **Recomendación**: los guías **sin renglones del día** pasan a una fila baja de una línea (nombre + botón "Anotar bajadas", 64 px), sin tarjeta alta; los que ya tienen conteos mantienen la tarjeta. Con la búsqueda y el conmutador del hallazgo 7, el recorrido se acorta. La leyenda de palitos sube arriba de la lista (hoy está al final, 2.700 px más abajo).
- **Comando sugerido**: `/impeccable layout`.

#### [P2] 15. Rentabilidad de diciembre (tarjeta de Hoy): el "$ 76" se parte en dos líneas

- **Ubicación**: `src/views/day/today-cards.tsx:84-105` (`MonthCard`) y `results-view.tsx:83-88` (`MarginSentence`).
- **Evidencia**: `audit/1440-dia-0212.png`: "De cada $ 100 que entraron, quedaron / $ 76." con el monto solo en la segunda línea; la cifra grande "76%" ya lo dice.
- **Recomendación**: en la tarjeta, reemplazar la frase por "Lo que quedó de lo que entró" (corta, una línea) y dejar la frase completa en el veredicto de Balance. El `Money` de `$ 76` no debe partirse del "quedaron": `whitespace-nowrap` en el trozo.
- **Comando sugerido**: `/impeccable clarify`.

#### [P2] 16. Tooltip del gráfico de Hoy: 550 px de alto

- **Ubicación**: `flow-card.tsx:62-100` (`FlowTooltip`).
- **Evidencia**: `audit/1440-flow-hover.png`: el desglose de un día con 6 actividades y 8 categorías ocupa ~550 px y tapa la tarjeta de al lado y la mitad de la agenda.
- **Recomendación**: con tres capas el tooltip puede quedar con el desglose (es donde debe vivir), pero acotado: dos columnas (Entró / Salió) en vez de una, tope de 6 renglones por columna con "y 3 más" y fondo opaco. En celular el gráfico no se muestra (`max-md:hidden`).
- **Comando sugerido**: `/impeccable layout`.

---

### P3 — Pulido

17. **`globals.css:139` `--ease-spring` con rebote** (detector, verificado): cambiar a `cubic-bezier(0.22, 1, 0.36, 1)`. Afecta `quantity-stepper.tsx` y `globals.css:271,273`. No es de ningún carril: lo toma el hilo principal.
18. **`results-view.tsx:109` `text-[2.5rem]`** fuera de la escala: usar el paso documentado (`amount` de 2 rem o `amount-hero` de 3 rem). Carril B.
19. **"1254 cobros"** en `audit/1440-bal-ing-top.png` sin separador de miles: "1.254 cobros". Carril B (`list-summary.tsx` es de finance; ver "Archivos compartidos").
20. **`HolderAvatar` con `#ffffff` literal** (`holder-avatars.tsx:30`): `var(--background)`. Carril A (va con el hallazgo 4).
21. **Iniciales de 14 px** (`text-sm`, `holder-avatars.tsx:48,51`): decorativas y `aria-hidden`, pero rompen el piso de 16 px; con el círculo de 28 px el texto de 14 px es lo máximo que entra. Dejarlo como excepción documentada en DESIGN.md, o subir a 16 px y el círculo a 32 px con `max = 2`.
22. **Gráfico "Día por día" en rangos de 30 días o más** (`audit/1440-bal-wide-full.png`): bien resuelto (barras semanales, eje compacto "$80 M"); sin cambios. Es un hallazgo de que ya funciona.

---

## Patrones sistémicos

1. **Las cifras que crecen rompen el contenedor en lugar de achicarse.** Insignias de 3 cifras (hallazgo 1), "$ 183.731.686" en una tarjeta (12), el centro de la dona (12) y la leyenda de 17 ítems (2) fueron diseñados con un dato corto. Regla para el implementador: todo texto que depende de datos tiene un tope (compacto, "+N", "y N más") y nunca fija la altura de la tarjeta.
2. **Listas sin tope en pantalla.** Liquidación, Conteo y la agenda del día renderizan todo (13.833 px, 5.454 px, 3.744 px de ancho) y no hay búsqueda ni filtro. El criterio de CLAUDE.md ("Toda lista se pagina") pide un tope visible: tabla con fila desplegable (6), búsqueda (7), horarios que ya salieron plegados (11).
3. **Color como único código.** Segmentos del gráfico (3), la barra de "Falta cobrar" (5) y las capas de la leyenda (2): 15 tonos pastel que no pasan 3:1. La familia de categorías (DESIGN.md) vale en la dona, donde el ícono y la lista dicen lo mismo; no en un gráfico de 96 px.
4. **Plata calculada en la vista: no se rompe.** Ninguna recomendación pide sumar ni restar en una vista (el ranking de deudas ordena, el margen sigue viniendo de `marginPercent`, el desglose del tooltip sigue viniendo de `series`).

## Lo que funciona y hay que mantener

- Sin desborde horizontal en ninguna pantalla a 390 px (`scrollWidth` = 390 en todas).
- `PageContainer`, `Money`, `EmptyState`, `DateStepper` y el control segmentado se comportan igual en las tres resoluciones.
- Balance es la pantalla que mejor aguanta la escala: la dona con lista, la tabla con la fila "General" y el total, el eje compacto en el día por día y el aviso ámbar de bajadas sin liquidar (`audit/1440-bal-full.png`).
- La tabla accesible oculta del gráfico de Hoy (`flow-card.tsx:182-205`), los `aria-label` de los días del calendario (`dayLabel`) y los `aria-hidden` de lo decorativo.
- El `NowScroller` y la pastilla "Ahora": se ve en 1440 que lleva al horario correcto.
- El tooltip del gráfico ya trae el desglose completo: la leyenda corta no pierde información.
- El detector de impeccable sacó un solo problema real en todo `src/views` y `src/app`.

## Plan de ajuste

Dos carriles disjuntos por archivo. Cada carril puede correr en paralelo con el otro sin ningún conflicto, siempre que respete la lista de archivos de abajo.

### Carril A — Marco, Hoy y calendario

Cubre los hallazgos **1, 2, 3, 4, 5, 9, 10, 11, 12 (parte Hoy), 13, 15, 16, 20, 21**.

Archivos que puede tocar (todos suyos):

- `src/views/panel/booking-counts.tsx` (`CountBadge` → barra de carga; `dayLabel` sin cambios de firma)
- `src/views/panel/mini-calendar.tsx`
- `src/views/panel/week-strip.tsx`
- `src/views/panel/activity-filter.tsx`
- `src/views/panel/app-shell.tsx` (solo si la lista de actividades lo necesita)
- `src/views/shared/month-grid.tsx` (fila `h-11`, hueco para la barra)
- `src/views/shared/holder-avatars.tsx` (`AvatarStack`, `HolderAvatar`)
- `src/views/shared/money.tsx` (solo si hace falta la variante compacta; **ningún otro carril lo toca**)
- `src/views/day/**` (`day-view.tsx`, `departure-card.tsx`, `today-cards.tsx`, `now-scroller.tsx`, `agenda-header.tsx`, `departure-panel.tsx`, `panel-frame.tsx`)
- `src/views/finance/flow-card.tsx` y `src/views/finance/card-head.tsx` (la tarjeta de gráfico de Hoy y su cabecera)
- `src/views/calendar/month-view.tsx` (vista del mes en celular; fuera de lo que el pedido nombra pero sin dueño en el otro carril)

Reglas para el Carril A:

- No toca `src/views/finance/results-view.tsx`, `donut.tsx`, `daily-chart.tsx` ni nada de `src/views/guides/**`.
- Usa de `results-view.tsx` solo los exports que ya usa (`ResultWord`, `VerdictBar`, `MarginSentence`); no pide cambios de firma.
- Usa `formatMoneyCompact` de `src/lib/money.ts` tal cual está; no edita `src/lib/**`.
- Deja asentado en DESIGN.md → Resumen de Hoy y en el brief de la vista del día lo que cambia de decisión (insignias → barra de carga, tres capas, tres salidas que más deben). El brief y DESIGN.md los edita **solo el Carril A** en esta pasada (el Carril B anota sus cambios en su propio log y los vuelca el hilo principal).

### Carril B — Guías y Balance

Cubre los hallazgos **6, 7, 8, 12 (parte dona), 14, 18, 19**.

Archivos que puede tocar (todos suyos):

- `src/views/guides/settlement-view.tsx` (tabla con fila desplegable)
- `src/views/guides/count-view.tsx`
- `src/views/guides/until-form.tsx`
- `src/views/guides/day-counts-dialog.tsx`, `pay-guide-dialog.tsx`, `void-payment-dialog.tsx` (solo si el botón o el diálogo necesitan ajuste de tamaño dentro de la tabla)
- **Archivos nuevos** en `src/views/guides/` (por ejemplo `guide-search.tsx` y `settlement-row.tsx`): el campo de búsqueda y la fila desplegable son de este carril; no se crea nada nuevo en `src/views/shared/` para no cruzarse con el Carril A.
- `src/views/finance/results-view.tsx` (`Profitability`, `percent100`, `Verdict` y la línea 109)
- `src/views/finance/donut.tsx` (centro de la dona)
- `src/views/finance/list-summary.tsx` (separador de miles en "cobros")

Reglas para el Carril B:

- **No cambia nombre ni firma de `ResultWord`, `VerdictBar` ni `MarginSentence`** en `results-view.tsx`: los usa `today-cards.tsx` y `flow-card.tsx` (Carril A).
- No toca `flow-card.tsx`, `card-head.tsx` ni nada de `src/views/day/**`, `src/views/panel/**`, `src/views/shared/**`, `src/views/calendar/**`.
- Usa `src/components/ui/table.tsx`, `input.tsx` y `button.tsx` de shadcn como están; no los edita.
- La búsqueda es estado local de cliente: **ningún nombre de guía va a la URL ni a un título**.
- Todo cambio de datos que haga falta (por ejemplo un total de "A pagar" precalculado) se pide como dependencia cruzada: las sumas son de la base, no de la vista.

### Archivos compartidos y quién es el dueño

| Archivo | Dueño | El otro carril |
|---|---|---|
| `src/views/finance/results-view.tsx` | B | A solo importa `ResultWord`, `VerdictBar`, `MarginSentence` (firmas congeladas) |
| `src/views/shared/money.tsx` | A | B no lo toca (usa `formatMoneyCompact` de `lib`) |
| `src/views/shared/holder-avatars.tsx` | A | B lo importa para el avatar del guía (`HolderAvatar`, mismo nombre y props) |
| `src/views/shared/month-grid.tsx` | A | B no lo usa |
| `src/views/shared/activity-pill.tsx`, `empty-state.tsx`, `page-container.tsx`, `date-stepper.tsx` | nadie | los dos los importan sin editarlos |
| `src/lib/money.ts` y el resto de `src/lib/**` | nadie | los dos lo usan sin editarlo |
| `src/app/globals.css` (hallazgo 17) | hilo principal | ninguno |
| `DESIGN.md` y `.impeccable/surfaces/*.md` | A en esta pasada | B deja sus notas en su log |

### Orden recomendado dentro de cada carril

Carril A: 1+10 (insignias y celda, un solo cambio en `month-grid.tsx` y `booking-counts.tsx`) → 4 y 20 (tarjetas de salida y avatares) → 2+3 (gráfico y leyenda) → 5 (falta cobrar) → 12 (cifras compactas) → 9 (filtro de actividades) → 11 (horarios que ya salieron) → 13 (mes en celular) → 15 y 16.

Carril B: 8 (porcentaje, cambio chico) → 12 (centro de la dona) → 7 (búsqueda en Conteo y Liquidación) → 6 (tabla con fila desplegable) → 14.

Cierre: `/impeccable polish` sobre las dos áreas, y volver a correr esta auditoría con la misma carga para ver el puntaje.

> Podés pedirme que corra estos carriles de a uno, juntos o en el orden que prefieras. Cuando termine cada uno, conviene volver a correr `/impeccable audit` para ver cómo sube el puntaje.
