---
name: Base Cacheuta
description: Panel de reservas, cobros y guías de una base de turismo aventura en Cacheuta, Mendoza.
colors:
  ink: "#1f2328"
  chrome: "#f4f5f7"
  line: "#ecedef"
  background: "#ffffff"
  primary: "#c4470f"
  primary-hover: "#a83a0b"
  primary-foreground: "#ffffff"
  muted-foreground: "#5b616b"
  border: "#dfe1e5"
  input: "#7a808a"
  sidebar-accent: "#e7e9ed"
  sidebar-border: "#e3e5e9"
  season: "#e3eefb"
  destructive: "#b42318"
  ok: "#17653a"
  ok-soft: "#dff3e6"
  warn: "#8a5a12"
  warn-soft: "#fcf0d6"
  danger: "#b42318"
  danger-soft: "#fde8e6"
  info: "#1d5a8c"
  info-soft: "#e0eefa"
  activity-lilac: "#4b3a9a"
  activity-lilac-soft: "#e9e4fb"
  activity-lilac-dot: "#7c5ce0"
  activity-mint: "#14634a"
  activity-mint-soft: "#d8f3e6"
  activity-mint-dot: "#2db784"
  activity-sky: "#1d5a8c"
  activity-sky-soft: "#d9ecfa"
  activity-sky-dot: "#3b9ae1"
  activity-peach: "#8a3f12"
  activity-peach-soft: "#fde6d6"
  activity-peach-dot: "#f08a4b"
  activity-sun: "#6b5200"
  activity-sun-soft: "#fbf0c6"
  activity-sun-dot: "#e0b400"
  activity-rose: "#922b52"
  activity-rose-soft: "#fadde6"
  activity-rose-dot: "#e0527f"
  category-sueldos: "#b39dfa"
  category-comisiones: "#ff9a62"
  category-termas: "#3fd3c3"
  category-comida: "#ffcb45"
  category-alquiler: "#74a9ff"
  category-transporte: "#f08ae6"
  category-nafta: "#b7e24f"
  category-servicios: "#84d7f5"
  category-otros: "#c9ccd2"
  chart-income: "#2f9e63"
  chart-expense: "#e2766a"
  chart-faded: "#e8e9ec"
  chart-pending: "#8b9099"
typography:
  display:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  display-compact:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  amount-hero:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "3rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\""
  amount:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "2rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\""
  amount-input:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    fontFeature: "\"tnum\""
  headline:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.01em"
    fontFeature: "\"tnum\""
  title-lg:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.375
  action:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.5
  title:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.5
rounded:
  check: "4px"
  sm: "6px"
  md: "8px"
  lg: "10px"
  xl: "14px"
  event: "16px"
  2xl: "18px"
  3xl: "20px"
  full: "9999px"
spacing:
  page-mobile: "16px"
  page-tablet: "24px"
  page-desktop: "32px"
  card-inset: "16px"
  drawer-inset: "20px"
  stack-gap: "12px"
  section-gap: "24px"
  touch: "44px"
  sidebar: "320px"
  departure-panel: "352px"
  drawer-max: "560px"
  payment-sheet-max: "448px"
  slot-column-min: "208px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "44px"
    typography: "{typography.label}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-primary-lg:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.full}"
    padding: "0 20px"
    height: "48px"
    typography: "{typography.title}"
  button-collect:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.full}"
    height: "56px"
    width: "100%"
    typography: "{typography.action}"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: "0 16px"
    height: "44px"
  button-outline-hover:
    backgroundColor: "{colors.chrome}"
  button-ghost:
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    height: "44px"
  button-destructive:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.destructive}"
    rounded: "{rounded.full}"
    height: "44px"
  choice-tile:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.2xl}"
    height: "56px"
  choice-tile-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.primary-foreground}"
  view-switch:
    backgroundColor: "{colors.chrome}"
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.full}"
    padding: "4px"
    height: "52px"
  view-switch-active:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "4px 12px"
    height: "44px"
  status-badge-ok:
    backgroundColor: "{colors.ok-soft}"
    textColor: "{colors.ok}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
    height: "28px"
  status-badge-warn:
    backgroundColor: "{colors.warn-soft}"
    textColor: "{colors.warn}"
    rounded: "{rounded.full}"
    height: "28px"
  status-badge-danger:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger}"
    rounded: "{rounded.full}"
    height: "28px"
  status-badge-info:
    backgroundColor: "{colors.info-soft}"
    textColor: "{colors.info}"
    rounded: "{rounded.full}"
    height: "28px"
  status-badge-muted:
    backgroundColor: "{colors.chrome}"
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.full}"
    height: "28px"
  activity-tag:
    backgroundColor: "{colors.background}"
    textColor: "{colors.activity-lilac}"
    rounded: "{rounded.full}"
    padding: "0 14px"
    height: "32px"
  activity-pill:
    backgroundColor: "{colors.activity-lilac-soft}"
    textColor: "{colors.activity-lilac}"
    rounded: "{rounded.full}"
    padding: "4px 12px"
    typography: "{typography.title}"
  departure-card:
    backgroundColor: "{colors.activity-lilac-soft}"
    textColor: "{colors.ink}"
    rounded: "{rounded.event}"
    padding: "{spacing.card-inset}"
  departure-ghost-row:
    backgroundColor: "{colors.chrome}"
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.event}"
    padding: "2px 12px"
    height: "48px"
  now-pill:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
    typography: "{typography.title}"
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.2xl}"
    padding: "{spacing.card-inset}"
  drawer:
    backgroundColor: "{colors.background}"
    rounded: "{rounded.2xl}"
    padding: "{spacing.drawer-inset}"
    width: "{spacing.drawer-max}"
  nav-side-item:
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "0 8px"
    height: "44px"
  nav-side-item-active:
    backgroundColor: "{colors.sidebar-accent}"
    textColor: "{colors.ink}"
  nav-bottom-item:
    textColor: "{colors.muted-foreground}"
    height: "64px"
  nav-bottom-item-active:
    textColor: "{colors.ink}"
  calendar-day-selected:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.full}"
    size: "36px"
---

# Design System: Base Cacheuta

## Overview

**Creative North Star: "La agenda del día"**

El panel es la vista de un día de Google Calendar llevada a la base: a la izquierda, un cromo gris muy claro con el logo, "Nueva reserva", el mes en grilla y las actividades para filtrar; a la derecha, un área de trabajo blanca donde los horarios de salida son columnas, una al lado de la otra, y cada actividad de ese horario es un bloque pastel apilado adentro. Tocar un bloque abre al costado sus reservas como una lista de chats de WhatsApp; tocar una reserva abre un cajón con la plata arriba y un solo botón para cobrar. Es lo que la oficina ya sabe usar (Calendar y WhatsApp), así que nadie tiene que llamar por teléfono para entender la pantalla.

Es plano, blanco y aireado. No hay vidrio, ni degradés, ni manchas de color de fondo: el color vive en las tarjetas de salida (un pastel por actividad) y en la plata (rojo lo que se debe, verde lo cobrado). La selección y el "ahora" van en tinta casi negra: el día elegido es un círculo negro, la hora actual es una pastilla negra con una línea fina, la opción elegida de un grupo se rellena de negro. El naranja de marca aparece en una sola cosa: la acción principal ("Nueva reserva", "Cobrar $ X", "Guardar reserva", "Registrar pago"); todo lo demás va en contorno o en tinta. La densidad es cómoda: cuerpo de 16 px, zonas de toque de 44 px, una sola familia tipográfica.

Se rechazaron, por decisión del usuario (2026-12-02): la banda con degradé y cuatro cifras sueltas (en hoy, desde esa misma fecha, sí van tres tarjetas de cifras con un dibujo distinto cada una: ver Resumen de Hoy), las tarjetas de vidrio (Liquid Glass) con su mesh pastel, y la maqueta "tablero" con celdas de cupo y columna "Para resolver" ("feo y complejo de entender"). Solo modo claro: las variantes `dark:` de shadcn quedan anuladas por diseño.

**Key Characteristics:**
- Cromo gris muy claro alrededor, área de trabajo blanca, tinta casi negra; superficies planas con borde fino y sombra apenas insinuada.
- Horarios como columnas, actividades apiladas adentro: bloques pastel para las salidas con gente, filas fantasma grises para las vacías.
- Negro = selección y "ahora". Naranja = la acción principal. Rojo y verde = la plata.
- Plus Jakarta Sans en una sola familia; jerarquía por tamaño y peso; números tabulares en toda cifra.
- Cajones laterales sobre el día en escritorio, pantalla completa en celular; nunca se pierde el día de atrás.
- Movimiento corto (120 a 220 ms), con dirección, y apagado con "reducir movimiento".

## Colors

Neutros fríos y planos con tres familias de color que no se tocan: el pastel de cada actividad, los tonos de la plata y el estado, y los de las categorías de gasto (solo en Balance y en el gráfico de Hoy); el naranja de marca, solo en la acción principal.

### Primary
- **Naranja Cacheuta** (primary): el relleno de la acción principal de cada pantalla, con texto blanco (AA). En hover baja a **Naranja Tostado** (primary-hover). También el texto de los enlaces `link`. No se usa de fondo, ni en bordes, ni en íconos sueltos.

### Neutral
- **Tinta** (ink): todo el texto principal, y además la selección: día elegido del calendario, pastilla y línea de "ahora", anillo de la tarjeta elegida, opción elegida en los grupos de botones, interruptor encendido, anillo de foco, selección de texto y cursor. Es el color que dice "esto es lo elegido".
- **Cromo** (chrome): el panel izquierdo, el fondo del control Día / Mes, las filas fantasma de salidas vacías, los estados vacíos, el hover de filas y el "Hoy" cuando ya se está en hoy.
- **Blanco** (background): el área de trabajo, tarjetas, cajones, campos y botones de contorno.
- **Línea** (line): las divisiones de la grilla de horarios, filas de listas y bordes de cabeceras; 1 px.
- **Borde** (border): el borde de la superficie plana y de los botones de contorno.
- **Gris Texto** (muted-foreground): texto secundario ("Sin reservas", fechas, teléfonos, descripciones). Es el gris más claro permitido para texto.
- **Borde de Campo** (input): el borde de los campos, 3:1 para controles. A media opacidad, el punteado de filas fantasma y vacíos.
- **Banda de Temporada** (season, `#e3eefb`): un azul pálido y frío, distinto del gris del cromo (`#f4f5f7`) pero más quieto que cualquier otra cosa de la celda. Solo el fondo de los días de una temporada en el mini calendario y la tira de la semana, y el punto de la leyenda. Nunca texto ni borde.
- **Cromo Activo** (sidebar-accent) y **Línea de Cromo** (sidebar-border): ítem activo del menú y cabecera del mini calendario; divisores dentro del panel izquierdo.

### Plata y estado
- **ok / ok-soft**: "Pagado" y "Todo cobrado" con tilde, "Seña cubierta", Realizada.
- **danger / danger-soft**: "Debe $ X" y "Falta $ X" en rojo semibold, "Excedido por N", Vencida, Anulado.
- **warn / warn-soft**: Por verificar, "Faltan $ X para la seña".
- **info / info-soft**: Confirmada.
- **chrome + muted-foreground**: Cancelada, No se presentó.
- **destructive**: botón de anular o cancelar, en rojo sobre fondo rojo suave, nunca relleno sólido.

### Tertiary: tonos de actividad
Seis tonos en ciclo estable por id de actividad (`activityTone` en `src/views/shared/activity-pill.tsx`): **Lila** (activity-lilac), **Menta** (activity-mint), **Celeste** (activity-sky), **Durazno** (activity-peach), **Sol** (activity-sun) y **Rosa** (activity-rose). Cada uno tiene tres valores: `-soft` es el pastel de la tarjeta de salida y del fondo de avatares y líneas del mes; el tono base es la tinta del mismo color (6:1 o más sobre su pastel), para el texto de la pastilla, las iniciales y el borde de la casilla; `-dot` es el punto sólido del filtro y de las pastillas.

### Quaternary: categorías de gasto (decisión del usuario, 2026-12-02)
Nueve tonos fijos, uno por categoría, más vivos que los pasteles de actividad para que la dona se lea de lejos: **Sueldos** lila (`category-sueldos`, ícono HandCoins), **Comisiones** naranja (`category-comisiones`, Handshake), **Termas** turquesa (Waves), **Comida** amarillo (Utensils), **Alquiler** azul (House), **Transporte** rosa (Bus), **Nafta** lima (Fuel), **Servicios** celeste (Zap), **Otros** gris (Ellipsis). Solo rellenan segmentos de la dona y el punto de la lista de categorías; el ícono va encima en tinta. Nunca texto: el nombre va en tinta al lado. Viven en la vista (`src/views/finance/`), no en el modelo.
- **Entró / Salió** (`chart-income` verde, `chart-expense` coral): las barras del gráfico día por día y la barra partida salió/quedó del veredicto. No son `ok` ni `danger`: un gasto no es un error. En texto, la palabra "Ganancia" va en `ok`, "Pérdida" en `danger`, y la cifra siempre en tinta. **Única excepción** (pedido explícito del usuario, 2026-12-02): las etiquetas de la leyenda de "Día por día" (Entró, Salió) llevan el tono de su serie, oscurecido con `color-mix(… 60%, black)` para llegar a AA sobre blanco; el marcador queda en el tono puro.
- **Por pagar a guías y folleteros** (`chart-pending`, `#8b9099`, 3,2:1 sobre blanco): las bajadas trabajadas y las comisiones nacidas, todavía sin liquidar, en gris. Tramo de la barra del veredicto y última capa bajo la línea de base de las barras de Hoy. No es `category-otros` (que es el gris de la categoría Otros y se confundiría justo al lado) ni `chart-faded` (1,2:1, no se ve como barra). Se muestra, no se suma: no cambia ninguna cifra de resultado.
- **Apagado** (`chart-faded`): los segmentos no elegidos de la dona cuando hay una elegida.

### Named Rules
**The Orange Means Go Rule.** El naranja marca la acción principal de la pantalla y nada más. En pantalla conviven, como mucho, el "Nueva reserva" del marco y la acción principal del contenido o del cajón abierto; cualquier otra acción va en contorno, fantasma o tinta.

**The Black Is Selection Rule.** Lo elegido y lo actual se marcan en tinta: círculo negro, pastilla negra, anillo negro, relleno negro. Nunca en naranja ni en un color de actividad.

**The Three Families Rule.** Los tonos de la plata y el estado (verde, rojo, ámbar, azul) nunca se usan para una actividad ni una categoría; los pasteles de actividad nunca para un estado ni una categoría; los tonos de categoría nunca salen de Balance y de su resumen en Hoy (el gráfico de Ingresos y egresos). Una actividad nueva toma el siguiente tono del ciclo; las categorías son ocho y fijas. Donde se cruzan (la dona de ingresos por actividad), cada cosa usa su propia familia: la actividad, su `-dot`.

## Typography

**Display Font:** Plus Jakarta Sans (con sans-serif del sistema de respaldo)
**Body Font:** Plus Jakarta Sans (la misma, variable, vía `next/font` en `--font-jakarta`)

**Character:** una grotesca geométrica limpia, de buena lectura para nombres, horas y plata a cualquier edad. La jerarquía sale del tamaño y del semibold; los títulos grandes se cierran apenas (-0,02 em) y `h1` a `h3` llevan 600 y -0,01 em desde la capa base.

### Hierarchy
- **Display** (600, 36 px desde 640 px y 28 px en celular como **Display compact**, interlineado 1,25, -0,02 em): la fecha de la agenda ("Martes, 1 de diciembre"), el mes, y los títulos de pantalla de Guías. Mayúscula inicial.
- **Amount hero** (600, 48 px, tabular): el "Falta $ X" de la reserva, en rojo.
- **Amount** (600, 32 px, tabular): lo pendiente de cada guía, el monto del pago a un guía, la contraseña temporal.
- **Amount input** (600, 30 px, tabular): el campo "¿Cuánto paga?" y el "Todo cobrado" grande.
- **Headline** (600, 24 px, -0,01 em, tabular): la hora de cada columna ("14:30"), el título del panel de la salida, el título de los cajones.
- **Title large** (600, 20 px): "N de M personas" en la tarjeta de salida, títulos de diálogo y de secciones (Pagos, temporadas), nombre de la marca en el panel.
- **Action** (600, 18 px): "Cobrar $ X" y "Registrar pago", y las líneas de plata del panel ("Falta cobrar $ X", "A cobrar $ X").
- **Title** (600, 17 px): nombre del titular en la lista de la salida, "Nueva reserva" del marco, pastilla de actividad.
- **Body** (400, 16 px, interlineado 1,5): todo el texto corrido y secundario.
- **Label** (500, 16 px): botones, badges, ítems de menú, el control Día / Mes.

### Named Rules
**The Sixteen Floor Rule.** Nada que se lea baja de 16 px (`html { font-size: 16px }`, `text-base`). Los tamaños `xs` y `sm` de shadcn no se usan para texto de la oficina.

**The Tabular Rule.** Toda cifra que se compara (plata, personas, cupos, horas, días del calendario) va con números tabulares, y la plata siempre con `Money`: `$ 12.500`.

## Layout

- **Marco de escritorio (desde 1024 px):** dos columnas: panel izquierdo de cromo de 320 px, fijo a la altura de la pantalla (logo y nombre, "Nueva reserva" a todo el ancho, mini calendario, filtro de actividades solo en la agenda; abajo, el menú Hoy / Guías / Ajustes y la cuenta), y el área de trabajo blanca.
- **Marco de celular (debajo de 1024 px):** barra blanca arriba de 56 px con logo, "Nueva reserva" y la cuenta, y debajo la tira de la semana (7 días con flechas) en la agenda; barra inferior fija de 64 px con Hoy, Guías y Ajustes, siempre ícono y palabra. El contenido deja 72 px abajo más el área segura.
- **Encabezado de la agenda:** la fecha grande a la izquierda; a la derecha ‹ Hoy › en contorno y el control Día / Mes. En celular los controles suben arriba del título. Debajo, una línea en gris con el resumen ("30 personas en 1 salida").
- **Grilla del día:** desde 768 px, una columna por horario (mínimo 208 px, reparten el ancho), separadas por líneas verticales de 1 px; en cada columna la cabecera "14:30 · 30 personas" y las salidas apiladas con 12 px entre sí: primero las que tienen gente, después las vacías. Debajo de 768 px, un bloque por horario, uno debajo del otro, separados por líneas horizontales. Si sobran columnas, la grilla se desliza en horizontal, de borde a borde del área (las columnas se esconden detrás del menú; el encabezado conserva su margen), y en hoy abre corrida hasta "Ahora".
- **Panel de la salida:** en escritorio, columna fija de 352 px a la derecha de la grilla, con borde izquierdo de 1 px, sin tapar la agenda (la grilla se angosta).
- **Pantallas de lista** (Guías, Ajustes, reserva a página completa): contenedor centrado de hasta 1024 px, márgenes de 16 / 24 / 32 px y 24 px entre bloques.
- **Mes:** en escritorio, grilla lunes a domingo con celdas de 128 px de alto mínimo; en celular, solo la lista de días con reservas.
- **Ritmo:** 12 px entre tarjetas apiladas, 16 px de margen interno en tarjetas, 20 px en cajones, 24 px entre secciones. Toda zona de toque, 44 px como mínimo.

## Elevation & Depth

Plano con un susurro de sombra. La separación la hacen el cromo contra el blanco y las líneas de 1 px; las superficies que flotan (tarjetas genéricas, diálogos, cajones, el bloque de plata de la reserva) usan la utilidad `surface`: blanco, borde `border` de 1 px y una sombra baja y ancha, teñida de tinta. Los cajones y diálogos oscurecen el resto con un velo de tinta al 30%.

### Shadow Vocabulary
- **surface** (`box-shadow: 0 1px 2px rgb(31 35 40 / 0.04), 0 8px 24px -12px rgb(31 35 40 / 0.12)`): toda superficie flotante, la misma.
- **thumb** (`box-shadow: 0 1px 3px rgb(31 35 40 / 0.18)`): la pastilla blanca que se desliza en Día / Mes.
- **control** (`box-shadow: 0 1px 2px rgb(31 35 40 / 0.12)`): las flechas blancas del mini calendario sobre el cromo.
- **event-hover** (`box-shadow: 0 6px 18px -8px rgb(31 35 40 / 0.3)`): solo al pasar sobre una tarjeta de salida.

### Named Rules
**The Flat Surface Rule.** Una sola receta de superficie (`surface` en `globals.css`). Sin `backdrop-filter`, sin translúcidos, sin degradés de fondo; las tarjetas de salida no llevan sombra en reposo.

## Shapes

Redondeo blando y constante, a partir de `--radius` de 10 px: campos de 14 px, tarjetas de salida y filas fantasma de 16 px, tarjetas genéricas, cajones, diálogos y estados vacíos de 18 px, el bloque de plata de la reserva de 20 px. Botones, badges, pastillas de actividad, el control Día / Mes, avatares y días del calendario son pastillas o círculos completos. Las casillas tienen 4 px. En celular los cajones a pantalla completa pierden el radio.

### Named Rules
**The Shape Tells Rule.** Una actividad siempre lleva su marca: punto de color o pictograma (pastilla con punto en listas, pastilla blanca con pictograma sobre el pastel). Un estado es una pastilla lisa, sin punto ni pictograma. Una salida vacía tiene borde punteado; una con gente, relleno pastel sin borde.

## Components

### Buttons
Pastillas con palabra; el ícono acompaña.
- **Shape:** pastilla completa (9999 px).
- **Primary:** naranja con texto blanco, 44 px de alto y 16 px de lado, 500 a 16 px; hover más tostado; al apretar baja 1 px. Uno por pantalla (ver The Orange Means Go Rule). "Nueva reserva" del marco usa el tamaño `lg` (48 px, 17 px semibold, ícono +). "Cobrar $ X" y "Registrar pago de $ X" van a todo el ancho, 56 px, 18 px semibold.
- **Outline:** blanco con borde fino, hover en cromo: ‹ Hoy ›, "Agregar reserva", "Adjuntar comprobante", acciones secundarias.
- **Ghost:** sin fondo, hover en cromo: cerrar cajones, "Agregar descuento", "Más opciones".
- **Destructive:** texto rojo sobre rojo suave; para anular o cancelar.
- **Foco:** anillo de 3 px en tinta (al 50% en botones y campos; sólido, separado 2 px, en el resto).
- **Tamaños:** `default` 44 px, `lg` 48 px, `icon` 44 px, `icon-lg` 48 px. No hay tamaños menores.

### Chips
- **Badge de estado:** pastilla de 28 px, 500 a 16 px, fondo `-soft` y texto del tono. Una sola tabla en `src/views/shared/status-badge.tsx`. En la lista de la salida, el badge aparece solo si la reserva no está Confirmada.
- **Etiqueta de actividad (ActivityTag):** pastilla blanca de 32 px con pictograma de 16 px y el nombre en semibold del tono de la actividad; va arriba de la tarjeta de salida y del panel.
- **Pastilla de actividad (ActivityPill):** pastilla en el pastel de la actividad con punto `-dot` de 10 px y nombre en 17 px semibold; para listas y la reserva.
- **Opciones de un grupo** (actividad en Nueva reserva, medio de pago en Cobrar): botones de contorno grandes (56 px o más, 18 px de radio en los medios de pago); la elegida se rellena de tinta con texto blanco.

### Cards / Containers
- **Corner Style:** 18 px (tarjeta genérica, cajón, diálogo), 20 px el bloque de plata.
- **Background:** blanco con `surface`.
- **Shadow Strategy:** la sombra `surface`; ninguna otra en reposo.
- **Border:** 1 px `border`; las filas internas se separan con líneas `line`.
- **Internal Padding:** 16 px en tarjetas, 20 px en cajones y diálogos.

### Inputs / Fields
- **Style:** blanco, borde `input` de 1 px, 14 px de radio, 44 px de alto, 12 px de lado, texto de 16 px; placeholder en gris texto. El campo de plata lleva "$" adelante y el de "¿Cuánto paga?" crece a 64 px con la cifra en 30 px.
- **Focus:** borde en tinta y anillo de 3 px en tinta al 50%.
- **Error / Disabled:** borde rojo con anillo rojo suave y el mensaje del esquema debajo, ligado al campo; deshabilitado al 50%.
- **Fecha (`DateField`):** botón con la fecha en palabras y un calendario en popover que reusa `MonthGrid` (la misma grilla del mini calendario). Nunca el selector nativo.
- **Hora (`TimeField`):** dos selects, hora 00–23 y minutos cada 5, siempre 24 h. Nunca el selector nativo con a.m./p.m.
- **Cantidad (`QuantityStepper`):** − y + de 44 px y el número que rueda al cambiar; se puede escribir. Si se pasa del cupo, borde ámbar y aviso `FormAlert tone="warn"` debajo.
- **Avisos (sonner):** pila de hasta 3, las de atrás asoman 14 px y se abren al pasar el mouse (10 px entre avisos), 20 px de radio, ícono del color de su tono.

### Navigation
- **Menú lateral:** ítems de 44 px, 14 px de radio, ícono de 20 px y palabra en 500; activo con fondo `sidebar-accent`, 600 y trazo del ícono más grueso.
- **Entradas (2026-12-02):** Hoy, Guías, Balance (ícono ChartPie) y Ajustes, en ese orden, en el lateral y en la barra.
- **Barra inferior (celular):** cuatro columnas de 64 px, ícono arriba y palabra abajo en gris; la activa en tinta y 600. Nunca solo íconos.
- **Control Día / Mes:** fondo de cromo y una pastilla blanca con sombra `thumb` que se desliza (200 ms, salida suave) del segmento actual al otro; el segmento activo en tinta, el otro en gris.
- **Mini calendario:** cabecera en `sidebar-accent` con el mes y flechas blancas redondas; días en círculos de 36 px dentro de una celda de 44 px de alto (el mínimo táctil; antes 40), el elegido en tinta con número blanco, hoy con anillo fino de tinta; la cantidad de reservas del día en una píldora blanca de 16 px de alto en la esquina superior derecha (solo un número, nunca un mapa de calor), con 12 px de texto en negrita tabular y tope "+99" (decisión del usuario, 2026-12-02, tras la auditoría de escala: la barra de carga de 3 escalones que propuso la auditoría no le gustó, "quiero los números pero más pequeños"). Sale 4 px sobre el círculo y 4 px afuera, así no pisa el número de su día ni el de los vecinos (medido a 1440 y 390 con 35 días a la vez); en la tira del celular la separación entre la letra del día y el círculo es de 8 px por lo mismo. Es la única excepción de texto bajo 16 px del calendario: no entra más grande en una celda de 42 px sin pisar al vecino, y la cantidad exacta va en el nombre accesible y en el `title` del enlace del día. La tira de la semana del celular repite la misma gramática.
- **Temporada (decisión del usuario, 2026-12-02):** los días dentro de una temporada llevan de fondo la banda `season`, continua como en un selector de rango: los días seguidos se unen y se redondea el primero y el último de la temporada y los bordes de cada semana. El círculo del elegido, el anillo de hoy y la cantidad quedan encima. Debajo del mes, solo si el mes visible toca una temporada, una leyenda de 16 px con el punto del color y "Temporada de verano 2026-27" (o "Temporadas: A y B"): un color solo no dice nada. Los días de temporada suman ", temporada de …" a su nombre accesible. `MonthGrid` acepta `inSeason(date)`; el selector de día todavía no lo enciende. La tira del celular lleva la misma banda, sin leyenda.
- **Feriado (decisión del usuario, 2026-12-02):** el número del día en `danger` con un punto de 6 px abajo del número (toma el color del texto: blanco sobre el círculo negro del elegido, que no cambia). Convive con la banda, el anillo de hoy y la cantidad (arriba a la derecha). Un feriado oculto no se marca. Lo leen el mini calendario (también los días de meses vecinos), la tira del celular y la vista del mes; la leyenda "Feriado" (punto rojo) va junto a la de temporada, solo si la grilla visible tiene alguno. Los días de feriado suman ", feriado: <nombre>" a su nombre accesible. En el encabezado de la agenda, en vista día, la línea "Feriado: <nombre>" en `danger` 16 px medium bajo la fecha (fuera del `h1`), con la misma animación del título; en vista mes no va. Vista del mes (el feriado es lo menos importante del día, decisión del usuario 2026-12-02): el número en `danger` avisa y el nombre va al pie de la celda, debajo de las actividades, en gris `muted-foreground`, centrado, hasta dos líneas; en celular la lista incluye los feriados del mes aunque no tengan reservas. El selector de día (`DateField`) no los marca. Los trae el layout una vez, junto con las temporadas.
- **Aviso de temporada:** en el encabezado persistente de la agenda, un toast `info` con id fijo `season` ("Temporada de verano 2026-27", "Del 1 de diciembre al 31 de marzo · salidas a las 12:00, 14:30 y 17:00"; o "Fuera de temporada", "Este día no tiene horarios fijos; las salidas se cargan sueltas."). Salta solo al llegar a la agenda y cuando cambia la temporada a la vista (en el mes, las que tocan ese mes); no en cada día de la misma temporada, y se retira al salir de la agenda.
- **Filtro de actividades:** una grilla de dos columnas de casillas blancas de 44 px de alto, con la casilla del tono (borde en la tinta del tono, relleno pastel al marcarla, que ya lleva el color; sin punto aparte) y el nombre, cortado con `title` si no entra. Seis actividades son 3 renglones (180 px) y no 6 (300). A 1440×900 la columna de arriba del panel se desliza entera y el filtro queda completo al llegar al final; desde 1080 px de alto se ve todo junto.

### Agenda (firma)
- **Tarjeta de salida:** bloque de evento en el pastel de su actividad, 16 px de radio, sin borde ni sombra. Arriba, la etiqueta blanca de la actividad y un círculo blanco al 70% con chevron; después "N de M" en 20 px semibold y "personas" al lado en gris de 16 px (si no entra, "personas" baja sola); debajo "Debe $ X" en rojo o "Todo cobrado" con tilde en verde, y "Excedido por N" si pasa el cupo. Una línea de tinta al 10% y, al pie, "N reservas" y las iniciales superpuestas de los titulares (círculos blancos de 28 px con anillo blanco, nunca más de tres en total con el "+N" en tinta, y dos si la tarjeta mide menos de 15 rem; "N reservas" no se parte y el pie no se desborda. Las iniciales de 14 px son excepción al piso de 16 px: decorativas, no entran más grandes en 28 px). Elegida: anillo de tinta de 2 px separado 2 px. Hover: sombra `event-hover`.
- **Fila fantasma:** la actividad sin gente no compite con las que salen: una sola línea de 48 px en cromo con borde punteado, pictograma y nombre en gris, y "+ Agregar" en tinta a la derecha (con la columna angosta queda solo el "+"). Si tiene reservas canceladas o vencidas, suma "Ver las N reservas" subrayado.
- **Ahora:** solo en el día de hoy. Una pastilla negra "Ahora 11:16" en blanco semibold tabular y una línea negra de 1 px: en escritorio vertical, en el borde entre el último horario que salió y el siguiente (u horizontal sobre la grilla si todavía no salió ninguno); en celular, horizontal entre bloques.
- **Horarios que ya salieron:** el pastel se aclara al 45% con blanco, la tinta queda igual para que se siga leyendo, y la cabecera suma "Ya salió" en gris.
- **Panel de la salida:** columna estirada de 352 px cuya parte interior se pega arriba (`sticky top-0 max-h-dvh`) y desplaza sola, así la página no mide más que su contenido; cabecera blanca fija con Cerrar, la etiqueta de la actividad, "N de M personas" en 24 px, día y hora, "Falta cobrar $ X" o "Todo cobrado" y "Agregar reserva" en contorno; debajo, las reservas como chats: avatar de 44 px con las iniciales en el pastel (gris si la reserva ya no cuenta), nombre en 17 px, "Debe $ X" a la derecha, teléfono tocable y el detalle en gris. Las que ya no cuentan van al final.

### Resumen de Hoy
Decisión del usuario, 2026-12-02: reemplaza la frase de una línea ("no quiero eso en texto") por **una fila de tres tarjetas de cifras** solo en el día de hoy, cada una con un dibujo distinto que codifica un dato real. Tarjeta = `surface`, radio 18 px, relleno 16 px; arriba un ícono redondo de 40 px en `chrome` con tinta (`CardHead`) y la etiqueta en gris; la cifra en 28 px semibold tabular. Texto nunca menor a 16 px.
- **Falta cobrar hoy:** la cifra en `danger` (o "Todo cobrado" con tilde en `ok`; sin reservas, "Todavía sin reservas" en gris), "N personas en M salidas" debajo y **las tres salidas que más deben** (decisión de la auditoría de escala, 2026-12-02: la barra partida por salida no se podía leer con 14 salidas): punto de la actividad, su nombre con la hora abajo y el monto en `danger`, cada una un enlace a esa salida; después "y N salidas más". Se ordena, no se suma. Las cifras grandes de las tarjetas pasan a formato compacto desde 10 millones (`$183,7 M`, monto exacto en `title` y para el lector de pantalla: `Money compact`).
- **Rentabilidad de diciembre** (decisión del usuario, 2026-12-02: la ganancia en pesos ya vive en el gráfico, "es redundante"): la cifra grande es el margen, "82%" en tinta (`marginPercent` de la base), con "De cada $ 100 que entraron, quedaron $ 82." debajo (en pérdida, "se perdieron"; la misma frase de Balance, componente `MarginSentence`); una pastilla gris con el margen de los mismos días del mes anterior, dicho llano ("Del 1 al 2 de noviembre: 76%", sin "puntos"; oculta si ese margen es null) y la barra partida del veredicto de Balance con su leyenda. Sin ingresos: "Sin ingresos todavía" en gris, "Salieron $ X" si hubo egresos y sin barra. Un margen negativo se lee como en Balance: la palabra "Pérdida" en `danger` sobre la cifra en tinta y sin signo ("35%"). La leyenda de la barra no repite el "Quedó X%" (ya está arriba); con gris sí dice "Quedaría Y%", que es un dato nuevo. Toda la tarjeta es un enlace a Balance. El resultado en pesos va solo en la tarjeta de Ingresos y egresos.
- **Ingresos y egresos:** control Día / Semana (30 días / 12 semanas, precargadas, no navega). La cifra del resultado va arriba, a todo el ancho de la tarjeta, con "Últimos 30 días" en gris en la misma línea de "Ganancia"; debajo el gráfico de barras finas apiladas con signo (recharts) de 128 px de alto, a todo el ancho, **en tres capas** (decisión de la auditoría de escala, 2026-12-02: 15 capas por actividad y categoría no pasaban 3:1 de contraste y parecían confeti): arriba de la línea de base lo que entró (`chart-income`), abajo lo que salió (`chart-expense`) y al final lo por pagar a guías (`chart-pending`). Sin trazo blanco, radio 2 y alto mínimo de 2 px para un tramo que no es cero. **Leyenda siempre visible, en una línea**: "Entró", "Salió" y "Por pagar a guías" (este solo si la ventana lo tiene). El desglose por actividad y por categoría vive solo en el tooltip (decisión del usuario, 2026-12-02: "el hover debería ser el desglose"): fecha, dos columnas Entró y Salió con sus cinco mayores renglones y "y N más", resultado, y lo por pagar con "se trabajó, todavía no se pagó" (de 550 a unos 300–360 px de alto); se abre al costado de la barra y se da vuelta a la izquierda si no entra; en vertical queda anclado al gráfico: hacia abajo cuando la fila está en una sola línea (sigue la agenda) y hacia arriba cuando el gráfico está apilado bajo Hoy y Mes; con teclado, flechas sobre el gráfico (una sola parada). Una tabla `sr-only` repite las cifras.
- **Responsive por contenedor** (el panel de la salida angosta la columna): ancho (desde 56 rem) las tres en una fila; angosto, Hoy y Mes juntas y el gráfico debajo; celular, una debajo de otra y **el gráfico se esconde por debajo de `md`** (decisión del usuario). La fila mide unos 360 px de alto a 1440 (el gráfico de 128 px y la cifra arriba la fijan). Las columnas son `minmax(15rem,1fr)`, `1.1fr` y `2fr`: Falta cobrar necesita 15 rem para leer el nombre de la actividad junto al monto.
- **Don't:** volver a cuatro tarjetas iguales "número + etiqueta + sparkline", a la banda con degradé, ni dibujar nada que no salga de un dato.

### Balance (firma)
Brief: `.impeccable/surfaces/src-app-panel-balance-page-tsx.md`; comp: `.impeccable/comps/balance.html`.
- **Veredicto:** bloque abierto (sin tarjeta, con línea abajo) con el rango en gris de 20 px, la palabra "Ganancia" en `ok` (o "Pérdida" en `danger`; en cero, "Resultado" en tinta) a 24 px y la cifra en tinta a 40–48 px semibold, la frase "Entraron $ X y salieron $ Y. De cada $ 100 que entraron, quedaron $ Z" y una barra de 12 px partida en salió (coral), por pagar a guías (gris, solo si hay) y quedó (verde, "Quedaría" si hay gris), con su leyenda; en pérdida, coral y gris pesados por sus pesos. Es el componente `VerdictBar`, que usa también la tarjeta del mes en Hoy.
- **Pastillas de período:** grupo de botones de 44 px; la elegida en tinta con texto blanco (The Black Is Selection Rule). "Elegir fechas" abre dos `DateField`.
- **Dona:** SVG a mano, un `<circle>` por segmento (radio 116, trazo 40, puntas redondas, hueco de trazo + 10 entre segmentos, empieza arriba). Solo el ícono de 20 px en tinta sobre cada segmento, nunca la cifra. Al centro, el total con "salieron" / "entraron"; al elegir un segmento o su fila, los demás pasan a `chart-faded` (180 ms) y el centro muestra esa categoría o actividad. La lista de al lado es la fuente accesible (botones `aria-pressed` con punto, nombre, monto y porcentaje); la dona es decorativa. Un solo segmento: anillo entero sin hueco. Sin datos: anillo `line` y la frase en el centro. **Cifras de 9 dígitos:** desde 10 millones el centro de la dona usa `formatMoneyCompact` ("$173,9 M"); el monto exacto queda en el `title` del centro y en la lista, que es la fuente accesible. El veredicto y las tablas siguen con el monto entero (es lo que la familia copia a mano).
- **Día por día** (gráfica elegida por el usuario, 2026-12-02): barras verdes de punta redondeada para lo que entró y una línea coral suave (monotone) con un punto por tramo para lo que salió, con líneas horizontales finas, eje Y con pesos compactos (`$1,5 M`, `$120 k`; `formatMoneyCompact`) en un gutter de 56 px (era 84 con la cifra entera) y leyenda centrada abajo, con el texto en el tono del dibujo oscurecido (AA) y el marcador en el tono puro; el tramo es día, semana o mes según el largo del período.
- **Rentabilidad por actividad:** tabla Entró · Salió · Quedó · Margen (2026-12-02, auditoría de escala: "De cada $ 100" era un porcentaje disfrazado de pesos y se leía como otro monto). El margen es el entero que da la base con `%` pegado ("95%", igual que "Salió 18%" y la dona), tabular, en el tono de la plata como el "Quedó" (verde, `danger` si es pérdida, "–" gris si no hay ingresos). Con la `ActivityPill`, la fila "General" en gris para lo que no tiene actividad y el total con borde de tinta de 2 px; en celular cada actividad es un bloque apilado con "$ 8.369.440 · 95%". La frase "De cada $ 100 que entraron, quedaron $ X" (`MarginSentence`) se conserva en el veredicto: es la lectura en lenguaje llano.

- **Filtro de actividad** (decisión del usuario, 2026-12-02: "no encuentro dónde ver la rentabilidad por actividad"): el `FilterSelect` "Actividad" (opción "Todas") va arriba del cuerpo de Resultados, el mismo de Ingresos y Egresos; el filtro vive en la dirección (`?actividad=<id>`) y sobrevive al cambio de período (`FILTERS.results`), pero **no pasa de una pestaña a otra**. Una actividad desactivada se sigue pudiendo elegir. Con una actividad: el rango lleva al lado su `ActivityPill`; bajo la barra, en gris, "Solo lo de X. No cuenta los gastos generales (alquiler, servicios…), que no son de ninguna actividad." con el enlace "Ver los gastos generales" a Egresos `?actividad=0` (0 = generales en esa pantalla; no se muestra cuánto suman); el aviso ámbar dice "bajadas de X"; "En qué se fue" lleva `actividad` en sus enlaces; **"De dónde entró" y "Rentabilidad por actividad" se ocultan** (serían un segmento y una fila que repite el veredicto) y su lugar lo toma "Cómo entró". Sin movimientos: "No hay movimientos de X en este período…" con "Ver todas las actividades". Un id que no existe llega con ceros y sin nombre: mismo vacío, con "esa actividad" y el selector en "Una que ya no se usa".
- **Entrada desde la tabla:** en "Rentabilidad por actividad" la pastilla de cada actividad (no "General") es un enlace a Resultados filtrado por ella, con área de 44 px; la frase del subtítulo lo dice.
- **Cómo entró** (`income-methods.tsx`): lista, no gráfico: los medios no son actividad, estado ni categoría y no llevan color (Three Families Rule). Un bloque por medio, de mayor a menor: ícono de `METHOD_ICONS` en el círculo de cromo de `CardHead`, nombre en tinta semibold, flecha, la cifra en 28 px (`Money compact`), "55% de lo que entró · 452 cobros" en gris (el porcentaje lo da la base y se omite si es null; "1 cobro" en singular) y, debajo, sus cuentas con monto y cantidad entre líneas `line`. Las cuentas salen solo si algún cobro del medio tiene cuenta (transferencia siempre, tarjeta a veces, efectivo nunca); lo que no tiene cuenta dice "Sin cuenta" en gris. "N cobros" son cobros vigentes registrados, y uno de $ 0 por descuento del 100% cuenta: coincide con la lista de Ingresos, no con el resumen del banco. Cada medio enlaza a Ingresos con `medio` (y `actividad`); las cuentas no enlazan (no hay filtro por cuenta). Lugar: sin filtro, tarjeta de ancho completo entre las donas y "Día por día", medios en columnas `auto-fit` de 16 rem; con actividad, en el hueco de "De dónde entró". Sin cobros: "Sin cobros en el período."

### Guías (liquidación y conteo)
Decisión del usuario, 2026-12-02, tras la auditoría de escala (25 guías: la liquidación medía 13.833 px). Brief: `.impeccable/surfaces/src-app-panel-guias-liquidacion-page-tsx.md`.
- **Liquidación = una tabla**, en una superficie contenida (`surface`, radio 18 px, borde `line` también a los costados) y en un contenedor más ancho que el resto (`max-w-7xl`, 1280 px: es la única pantalla de lista que lo usa, porque lleva seis columnas). Encabezado en cromo y semibold; columnas Guía (avatar, nombre, "Desactivado") · Último pago · Bajadas (derecha, tabular) · A pagar (derecha, 20 px semibold) · Pagar (el botón naranja con el monto, ancho fijo) · Detalle. Filas de 64 px, separadas por `line`. Primera fila de totales con borde de tinta de 2 px: "Total · N guías", cuántos hay por pagar, bajadas y monto de toda la liquidación (no cambia con la búsqueda). Las filas con deuda van arriba.
- **Detalle desplegable:** el botón "Ver detalle" / "Ocultar" (contorno, 44 px, `aria-expanded`) abre debajo de la fila, en una fila de ancho completo tintada de cromo, la hoja del cuaderno (en su propio recuadro blanco, sangrada desde la columna del nombre) y el "Historial de pagos". Cerrada por defecto; si la búsqueda deja un solo guía, se abre sola. Sin nada para ver, no hay botón.
- **Celular (< 768 px):** cada guía es un bloque apilado (avatar y nombre, monto a la derecha, "Último pago · N bajadas", y en una fila el botón Pagar y "Ver detalle"); el detalle se abre a ancho completo. Los totales van arriba, en una línea.
- **Búsqueda "Buscar guía"** (liquidación y conteo): `Input` de 44 px con lupa y etiqueta visible, filtra mientras se escribe sin tildes ni mayúsculas, "Borrar" adentro del campo. Sin resultados: "Ningún guía coincide con «…»" y "Borrar la búsqueda". **El texto vive solo en estado local de cliente: nunca va a la dirección ni a un título** (Ley 25.326). El conteo suma el interruptor "Faltan anotar (N)" (`aria-pressed`, activo en tinta), que deja solo a los guías sin renglones del día. La leyenda de palitos va arriba de la lista, no 2.700 px más abajo.

### Cajones
- **Reserva y Nueva reserva:** se abren desde la agenda por ruta interceptada (`@drawer/(...)reservas`), así el día queda detrás y la URL se puede compartir. En escritorio (desde 640 px), cajón a la derecha flotando a 12 px de los bordes, hasta 560 px de ancho, 18 px de radio, `surface`; el resto se vela en tinta al 30%. En celular, pantalla completa sin radio, respetando el área segura. Entra con un fundido y 40 px de desplazamiento en 200 ms. Cerrar (X, Escape o el velo) es volver atrás; el foco entra por el título.
- **Cobrar:** se abre desde "Cobrar $ X" dentro de la reserva: cajón a la derecha de hasta 448 px desde 640 px, y hoja desde abajo en celular (a 12 px de los bordes). El pie con "Registrar pago de $ X" queda fijo sobre una línea.
- **Panel de la salida en celular:** diálogo a pantalla completa con "Volver al día"; en escritorio no es cajón sino columna (ver Layout).
- **Reserva:** avatar grande con las iniciales, nombre y teléfono; pastilla de actividad y estado; el bloque de plata con Total y Pagado en 20 px, "Falta" en 48 px rojo, el estado de la seña y el botón "Cobrar $ X"; debajo, fecha y personas, y los pagos (los anulados tachados con su motivo).

### Movimiento
- **Título de la agenda:** al cambiar de día o mes, la fecha entra deslizándose 28 px desde el lado del viaje (siguiente desde la derecha, anterior desde la izquierda) en 220 ms con salida suave; si solo cambia la vista (Día ↔ Mes), se funde en 180 ms. El encabezado no se vuelve a montar, así que el control Día / Mes desliza su pastilla en 200 ms.
- **Cuerpo de la agenda:** View Transitions de React (`<ViewTransition>` con la clase `agenda-body`, una por fecha o mes): el cuerpo viejo se funde en 120 ms y el nuevo entra con fundido y una subida de 6 px en 200 ms. Durante el pasaje los clics pasan a la página viva.
- **Todo lo animado parte de un estado más tenue y llega al normal:** el contenido es visible aunque la animación no corra.
- **Reducir movimiento:** las animaciones del título se apagan, las View Transitions duran 0 s, y la pastilla de Día / Mes, el interruptor y los chevrons cambian sin transición.

### Estados vacíos
Caja de cromo con borde punteado y 18 px de radio, con una frase que dice qué pasa y qué hacer ("No hay salidas este día" en 20 px semibold y una línea de explicación), y si corresponde una acción en contorno.

## Do's and Don'ts

### Do:
- **Do** dejar el naranja (#C4470F) para la acción principal de la pantalla, con texto blanco, y todo lo demás en contorno, fantasma o tinta.
- **Do** marcar selección y "ahora" en tinta: círculo negro, pastilla negra con la hora, anillo negro, relleno negro.
- **Do** armar la agenda con horarios como columnas y actividades apiladas: tarjeta pastel para la salida con gente, fila fantasma punteada de una línea para la vacía.
- **Do** escribir la plata con `Money` y números tabulares: "Debe $ X" en rojo, "Todo cobrado" con tilde en verde.
- **Do** atenuar lo que ya salió aclarando el pastel, nunca la tinta.
- **Do** abrir la reserva, la carga y el cobro en cajones sobre el día (pantalla completa en celular), y cerrar volviendo atrás.
- **Do** usar la superficie plana `surface` para todo lo que flota.
- **Do** mantener 16 px como piso de texto y 44 px como piso de toque.
- **Do** acompañar cada ícono de navegación con su palabra.
- **Do** mantener las animaciones entre 120 y 220 ms, con dirección, y apagarlas con "reducir movimiento".

### Don't:
- **Don't** volver al vidrio (Liquid Glass): nada de `backdrop-filter`, blancos translúcidos, cantos especulares ni mesh de color de fondo.
- **Don't** usar degradés en superficies, bandas o botones; el degradé es del logo y queda en el logo.
- **Don't** volver a la banda de cifras sueltas con degradé ni al "tablero" con celdas de cupo y columna "Para resolver".
- **Don't** pintar de naranja una acción secundaria, un borde, un ícono o una selección.
- **Don't** usar un tono de estado para una actividad ni un pastel de actividad para un estado.
- **Don't** darle a una salida vacía el mismo peso que a una con gente.
- **Don't** poner sombra a las tarjetas de salida en reposo, ni sombras duras o desplazadas en ningún lado.
- **Don't** usar los tamaños `xs` o `sm` de shadcn para texto ni para botones.
- **Don't** agregar modo oscuro.
