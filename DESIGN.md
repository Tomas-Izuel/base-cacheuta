---
name: Base Cacheuta
description: Panel de reservas, cobros y guías de una base de turismo aventura en Cacheuta, Mendoza.
colors:
  brand-orange: "#ea6524"
  brand-plum: "#76164e"
  primary: "#b3420e"
  primary-foreground: "#ffffff"
  accent: "#fbede6"
  accent-foreground: "#8f3410"
  background: "#fdf9f5"
  card: "#ffffff"
  foreground: "#2a1a22"
  muted: "#f1ebe9"
  muted-foreground: "#6b5560"
  secondary: "#f3e9e6"
  border: "#e6dcd8"
  sidebar-border: "#ece3df"
  input: "#8f7c83"
  destructive: "#b42318"
  ok: "#2f6b3a"
  ok-soft: "#e4f2e6"
  warn: "#8a5a12"
  warn-soft: "#fbf0dc"
  danger: "#9b2c2c"
  danger-soft: "#fbe5e3"
  info: "#1f6f8b"
  info-soft: "#e3f1f6"
  activity-teal: "#0e6b66"
  activity-teal-soft: "#dcf2ef"
  activity-indigo: "#3f4ba8"
  activity-indigo-soft: "#e7e9fa"
  activity-violet: "#6b3fa0"
  activity-violet-soft: "#efe8f8"
  activity-earth: "#5c4a3d"
  activity-earth-soft: "#ece6e0"
  activity-olive: "#5b6611"
  activity-olive-soft: "#eef1d6"
  activity-slate: "#3e5566"
  activity-slate-soft: "#e6ecf0"
typography:
  display:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "clamp(2rem, 2rem + 0.5vw, 2.5rem)"
    fontWeight: 600
    lineHeight: 1.25
  time:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "2rem"
    fontWeight: 600
    lineHeight: 1
    fontFeature: "\"tnum\""
  figure:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.25
    fontFeature: "\"tnum\""
  headline:
    fontFamily: "Plus Jakarta Sans, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.4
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
  base: "14px"
  panel: "28px"
  badge: "11.2px"
  control: "19.6px"
  card: "25.2px"
  band: "24px 72px 24px 24px"
  pill: "9999px"
  capsule: "9999px"
spacing:
  page-mobile: "16px"
  page-tablet: "24px"
  page-desktop: "32px"
  card-inset: "20px"
  section-gap: "24px"
  slot-gap: "32px"
  touch: "44px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.base}"
    padding: "0 16px"
    height: "44px"
    typography: "{typography.label}"
  button-band-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.base}"
    padding: "0 20px"
    height: "48px"
  button-band:
    backgroundColor: "rgb(255 255 255 / 0.7)"
    textColor: "{colors.foreground}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "44px"
  button-band-current:
    backgroundColor: "{colors.brand-plum}"
    textColor: "{colors.primary-foreground}"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.base}"
    height: "44px"
  button-ghost:
    textColor: "{colors.primary}"
    rounded: "{rounded.base}"
    height: "44px"
  status-badge-ok:
    backgroundColor: "{colors.ok-soft}"
    textColor: "{colors.ok}"
    rounded: "{rounded.badge}"
    padding: "2px 10px"
    height: "28px"
  status-badge-warn:
    backgroundColor: "{colors.warn-soft}"
    textColor: "{colors.warn}"
    rounded: "{rounded.badge}"
  status-badge-danger:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger}"
    rounded: "{rounded.badge}"
  status-badge-info:
    backgroundColor: "{colors.info-soft}"
    textColor: "{colors.info}"
    rounded: "{rounded.badge}"
  status-badge-muted:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.muted-foreground}"
    rounded: "{rounded.badge}"
  activity-pill:
    backgroundColor: "{colors.activity-teal-soft}"
    textColor: "{colors.activity-teal}"
    rounded: "{rounded.pill}"
    padding: "4px 12px"
    typography: "{typography.title}"
  card:
    backgroundColor: "rgb(255 255 255 / 0.78)"
    rounded: "{rounded.card}"
    padding: "{spacing.card-inset}"
  nav-side-item:
    textColor: "{colors.foreground}"
    rounded: "{rounded.control}"
    padding: "0 16px"
    height: "48px"
  nav-side-item-active:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-foreground}"
  nav-bottom-item:
    textColor: "{colors.muted-foreground}"
    height: "64px"
  nav-bottom-item-active:
    textColor: "{colors.primary}"
---

# Design System: Base Cacheuta

## Overview

**Creative North Star: "El horario de salidas"**

El panel es la pizarra de la base a primera hora: arriba, una banda de vidrio que dice qué día es y cuánto hay que resolver; abajo, los horarios en columna, cada uno con su hora grande y sus salidas en tarjetas de vidrio. Todo se lee de un vistazo y con palabras, para gente que no es técnica y que no tiene por qué llamar por teléfono para entender una pantalla.

Es claro y cálido, con estilo Liquid Glass (el vidrio de iOS 26): un fondo casi blanco con un tinte cálido apenas insinuado, manchas enormes de pasteles (damasco, rubor, arena, lila) que el vidrio recoge, y encima paneles gruesos de blanco translúcido que flotan despegados de los bordes, con un canto especular que atrapa la luz arriba a la izquierda, un destello de lente pegado al borde superior y una sombra tibia y ancha. El menú lateral es un panel flotante a 12 px del borde; en celular, la barra de arriba y la de abajo son cápsulas flotantes. La marca no es un bloque saturado sino un tinte de fondo y acentos chicos: el logo, la fecha y la hora en bordó, el ítem activo del menú y la única acción en naranja profundo sólido. La densidad es cómoda, no de planilla: cuerpo de 16 px como piso, zonas de toque de 44 px, una sola acción principal por pantalla. Rechaza el dashboard genérico de métricas sueltas y gráficos de adorno: cada cifra de la banda responde una pregunta de la mañana.

Solo modo claro: se usa de día, en la oficina. Las variantes `dark:` de shadcn quedan anuladas por diseño.

**Key Characteristics:**
- Fondo casi blanco con manchas pastel muy suaves y paneles de Liquid Glass (blanco translúcido con desenfoque y saturación, canto especular, destello de lente, sombra tibia) que flotan: menú lateral y barras en cápsulas separadas 12 px del borde; la banda del día es un panel de vidrio con velo cálido y la esquina superior derecha más redondeada, eco de la mancha del logo.
- Una sola familia sobria, Plus Jakarta Sans: la jerarquía sale del peso (títulos, fecha, horas y marca en semibold).
- Números tabulares en toda cifra.
- Color de actividad y color de estado son familias separadas, y además se distinguen por forma.
- Contraste AA en todo texto; nada de gris claro sobre blanco.

## Colors

Una marca cálida de naranja a bordó, presente como brillo de fondo y acentos, sobre crema muy claro, con dos familias funcionales que no se tocan: tonos de estado y tonos de actividad.

### Primary
- **Naranja Logo** (brand-orange): el naranja puro del logo. Para el logo y como brillo de fondo (18% de opacidad). Nunca con texto blanco encima (3,3:1, no llega a AA).
- **Naranja Profundo** (primary): botón primario, texto de acciones fantasma ("Agregar reserva a esta salida"), ítem activo de la barra inferior, cursor de los campos. Lleva texto blanco con AA.

### Secondary
- **Bordó Cacheuta** (brand-plum): la fecha de la banda, la hora de cada horario, el nombre de la marca en el menú, el día actual en la navegación de la banda y el brillo de fondo (12%).

### Tertiary: tonos de actividad
Cada actividad tiene un color estable por id, en ciclo de seis: **Verde Agua** (activity-teal), **Índigo** (activity-indigo), **Violeta** (activity-violet), **Tierra** (activity-earth), **Oliva** (activity-olive) y **Pizarra** (activity-slate), cada uno con su fondo `-soft`. El tono fuerte va en el texto y el punto de la pastilla y en la barra de cupo; el suave, de fondo de la pastilla. Todos AA.

### Neutral
- **Crema** (background, #fdf9f5): fondo de toda la app, casi blanco con un hilo cálido. Encima, un **mesh gradient** pastel (`--page-glow`: damasco, rubor, arena, lila, durazno y un lila rosado, seis manchas radiales enormes con 16 a 34% de opacidad), nunca un degradé lineal de un color a otro; y un **grano fino** (`--page-grain`, 4%) que evita el bandeado. Fijos, sin animar. Lectura buscada: casi blanco con una insinuación cálida, no coloreado.
- **Vidrio** (`--glass-bg` blanco al 68%; `--glass-bg-flat` al 76% para tarjetas repetidas; `--glass-bg-strong` al 82% en barras flotantes y diálogos; `--glass-bg-warm` al 72% en la banda, con su propio mesh pastel `--band-mesh` vía `--glass-tint`): una sola receta con tres capas: relleno translúcido, canto especular (`--glass-rim`: luz blanca de 1,5 px arriba a la izquierda, reflejo tenue abajo a la derecha, brillo interior) y destello de lente (`--glass-sheen`) pegado al borde superior. Reemplaza al antiguo blanco tarjeta.
- **Tinta Ciruela** (foreground): texto principal.
- **Ciruela Gris** (muted-foreground): texto secundario. Es el gris más claro permitido para texto; supera AA sobre blanco y sobre el papel.
- **Bruma** (muted) y **Arena** (secondary): fondos de hover, pista de la barra de cupo, badges apagados.
- **Durazno** (accent / accent-foreground): ítem activo del menú lateral.
- **Línea** (border, sidebar-border): divisores y bordes de tarjeta.
- **Borde de Campo** (input): borde de campos, con contraste de 3:1 para controles.

### Estado
- **ok / ok-soft**: Realizada, Pagó todo, y la palabra "Pagado".
- **warn / warn-soft**: Por verificar, Pago parcial, avisos de "Para resolver".
- **danger / danger-soft**: Vencida, Sin seña, "Debe $ X", cupo excedido.
- **info / info-soft**: Confirmada, Señó.
- **muted**: Cancelada, No se presentó.
- **destructive**: solo acciones de anular o cancelar (botón `destructive` de shadcn).

### Named Rules
**The Naranja Profundo Rule.** Con texto blanco encima va `primary`, nunca `brand-orange`. El naranja puro queda para el logo y el brillo de fondo.

**The Glass Floor Rule.** Una sola receta de vidrio (`glass` y `glass-flat` en `globals.css`, tokens `--glass-*`): relleno blanco de 68% (menú, `glass`), 72% (banda), 76% (`glass-flat`) y 82% donde pasa contenido por debajo (barras flotantes, diálogos), `backdrop-filter: blur(26px) saturate(180%)`, canto especular y sombra tibia y ancha. El texto se mide sobre el fondo real, en el peor punto (mesh renderizado, saturado x1,8 como lo hace el filtro, más el relleno): en `glass` 68%, `foreground` 15,5:1, `muted-foreground` 6,4:1, `primary` 5,3:1, `accent-foreground` 7,4:1, bordó 9,9:1, tonos de estado 5,3 a 7,1:1; en `glass-flat` 76%, `muted-foreground` 6,5:1; en la banda (geometría real, con su mesh) `muted-foreground` 5,8:1 y bordó 9,0:1. Piso: texto secundario nunca bajo 4,5:1 y ningún texto de tono (naranja, estado) directo sobre el mesh sin vidrio. `glass` (con desenfoque) solo en lo grande: menú, barras flotantes, banda, "Para resolver", diálogos, tarjeta de ingreso; las tarjetas repetidas usan `glass-flat` (mismo vidrio sin desenfoque). Sin `backdrop-filter` el vidrio cae a blanco sólido; con "reducir transparencia" del sistema también. Nunca vidrio sobre vidrio. No se animan los destellos. Se descartó el filtro SVG de refracción: solo Chromium, cuesta en PCs viejas y baja la legibilidad.

**The Two Families Rule.** Los tonos de estado (verde, ámbar, rojo, azul) nunca se usan para una actividad, y los tonos de actividad nunca para un estado. Una actividad nueva toma el siguiente tono del ciclo de seis, no un color de estado.

## Typography

**Display Font:** Plus Jakarta Sans (con sans-serif del sistema de respaldo)
**Body Font:** Plus Jakarta Sans (la misma, variable)

**Character:** una sola familia geométrica y sobria, de buena lectura para nombres, teléfonos y plata a cualquier edad. Reemplaza a Fugaz One y Work Sans, que sonaban informales. Los títulos y lo que antes usaba la voz de marca (`.font-display`, `h1` a `h3`) toman semibold y un tracking de -0,01 em desde la capa base de `globals.css`.

### Hierarchy
- **Display** (Plus Jakarta Sans 600, 32 px en celular y 40 px desde 640 px, interlineado 1,25): la fecha en la banda, con mayúscula inicial.
- **Time** (Plus Jakarta Sans 600, 32 px, interlineado 1, tabular): la hora de cada horario, en bordó.
- **Figure** (Plus Jakarta Sans 600, 28 px, tabular): las cifras de la banda.
- **Headline** (Plus Jakarta Sans 600, 20 px): títulos de panel, como "Para resolver".
- **Title** (Plus Jakarta Sans 600, 17 px): nombre del titular, nombre de la actividad en su pastilla, montos de cada reserva; ítems del menú lateral en 500.
- **Body** (Plus Jakarta Sans 400, 16 px, interlineado 1,5): todo el texto corrido. 16 px es el piso: no hay texto más chico en el panel.
- **Label** (Plus Jakarta Sans 500, 16 px): botones, badges, etiquetas de la banda y de la barra inferior.

### Named Rules
**The One Family Rule.** Una sola familia. El semibold grande (`.font-display`) queda para la fecha, las horas y el nombre "Base Cacheuta"; los títulos de panel, botones y cifras usan sus propios pesos.

**The Sixteen Floor Rule.** El cuerpo mínimo es 16 px (`html { font-size: 16px }`, `text-base`). Los tamaños `xs` de shadcn no se usan en pantallas del panel.

**The Tabular Rule.** Toda cifra que se compara (plata, cupos, pasajeros, horas) va con números tabulares.

## Layout

- **Marco**: desde 1024 px, menú lateral de vidrio fijo de 264 px (16,5 rem) con logo, Hoy, Calendario, Guías y Ajustes, y el usuario con Salir abajo. Debajo de 1024 px, barra superior de 64 px con logo, usuario y Salir, y barra inferior fija de 64 px con los cuatro destinos; el contenido deja 96 px de margen abajo para no quedar tapado.
- **Página**: márgenes de 16 px en celular, 24 px desde 640 px y 32 px desde 1024 px (24 px arriba en escritorio).
- **Vista del día**: banda de vidrio arriba a todo el ancho del contenido. Debajo, dos columnas desde 1280 px: horarios a la izquierda y "Para resolver" a la derecha (336 px, fija al hacer scroll). En pantallas más angostas, "Para resolver" va antes de los horarios.
- **Columna de horarios**: desde 768 px, la hora ocupa una columna de 112 px a la izquierda y las tarjetas de salida van a la derecha; en celular la hora queda en línea con la cantidad de personas. Desde 1536 px las tarjetas de un mismo horario van de a dos.
- **Cifras de la banda**: tres en fila más "Falta cobrar" a todo el ancho debajo, en celular y tableta; cuatro en fila desde 1024 px. (El contrato pedía 2×2 en celular; lo construido manda.)
- **Ritmo**: 24 px entre banda, avisos y horarios; 32 px entre horarios; 16 px entre tarjetas; 20 px de margen interno en tarjetas.

## Elevation & Depth

Vidrio sobre brillos: el crema lleva manchas de marca muy suaves y las superficies de blanco translúcido se separan con un borde blanco de 1 px (interno), un filete bordó al 7% y una sombra difusa tibia, nunca gris neutro. Todas las superficies de vidrio llevan la misma sombra; no hay una pieza con sombra marcada.

### Shadow Vocabulary
- **glass** (`--glass-shadow`: `0 0 0 1px rgb(118 22 78 / 0.07)`, `inset 0 0 0 1px rgb(255 255 255 / 0.7)`, `inset 0 1px 0 #fff`, `0 14px 32px -18px rgb(118 22 78 / 0.3)`): toda superficie de vidrio, la misma.

### Named Rules
**The Plum Shadow Rule.** La sombra es ancha, con spread negativo y teñida de bordó. Sin sombras duras ni desplazadas.

## Shapes

Formas redondeadas y blandas, como la mancha del logo. El radio base es 14 px (`--radius: 0.875rem`) y escala desde ahí: 14 px en botones de shadcn, unos 20 px en los botones de navegación de la banda e ítems del menú, unos 25 px en tarjetas y cifras de la banda. Los paneles grandes (menú lateral, diálogos, tarjeta de ingreso) tienen 28 px y las cápsulas de celular son pastillas completas; los botones y los controles dentro del vidrio son pastillas, y los campos 20 px, concéntricos con el panel. La banda tiene 24 px en tres esquinas y 72 px arriba a la derecha.

La forma también dice qué es cada cosa: **rectángulo redondeado** (unos 11 px) para el estado, **pastilla con punto** para la actividad. Las barras de cupo son pastillas de 8 px de alto.

### Named Rules
**The Corner Echo Rule.** Solo la banda de marca lleva la esquina superior derecha más redondeada. No se copia en tarjetas ni en botones.

**The Shape Tells Rule.** Estado = rectángulo redondeado sin punto. Actividad = pastilla completa con punto de color. Nunca al revés.

## Components

### Buttons
Grandes, claros y con palabra; el ícono acompaña, no reemplaza.
- **Shape:** pastilla completa (concéntrica con el vidrio). El primario lleva un destello interior arriba y una sombra naranja tibia.
- **Primary:** naranja profundo con texto blanco, 44 px de alto, 16 px de lado, Plus Jakarta Sans 500 a 16 px. Uno solo por pantalla.
- **Primary en la banda:** dentro de la banda la acción principal es el mismo botón primario (naranja profundo sólido, texto blanco), tamaño `lg` de 48 px, 17 px semibold, ícono +. Nunca de vidrio.
- **Navegación en la banda:** Anterior, Hoy, Siguiente: 44 px, blanco al 70% con anillo bordó al 20% y texto tinta ciruela; hover blanco pleno. El día actual se marca con fondo bordó y texto blanco (`aria-current="date"`).
- **Outline:** blanco al 70% con borde, para acciones secundarias como "Revisar".
- **Ghost:** texto en naranja profundo, para acciones dentro de una tarjeta ("Agregar reserva a esta salida").
- **Foco:** anillo de 3 px en naranja profundo (`primary`, 5:1 sobre el vidrio), separado 2 px.
- **Tamaños:** `default` 44 px, `lg` 48 px, `icon` 44 px. Los tamaños `xs` y `sm` de shadcn quedan por debajo de 44 px y no se usan para acciones de la oficina.

### Chips
- **Badge de estado:** rectángulo redondeado de 28 px de alto, texto 16 px 500, fondo `-soft` y texto del tono. Una tabla única en `src/views/shared/status-badge.tsx` nombra y colorea cada estado de reserva y de pago; no se crean etiquetas sueltas.
- **Pastilla de actividad:** pastilla completa con punto de 10 px, nombre en 17 px semibold, colores del tono de la actividad.

### Cards / Containers
- **Corner Style:** unos 25 px.
- **Background:** vidrio (`glass-flat` en tarjetas de salida, lista de usuarios y vacíos; `glass` en "Para resolver", la banda y los diálogos).
- **Shadow Strategy:** la sombra `glass`, igual en todas.
- **Border:** borde blanco interno de 1 px; los divisores entre filas siguen en `border`.
- **Internal Padding:** 20 px a los lados; las filas internas se separan con divisores, no con más tarjetas.

### Navigation
- **Menú lateral:** panel de vidrio flotante a 12 px del borde, 28 px de radio; ítems de 48 px en pastilla, ícono de 20 px y palabra en 17 px 500. Activo: fondo durazno, texto naranja oscuro, trazo del ícono más grueso.
- **Barras en celular:** la de arriba y la de abajo son cápsulas flotantes a 12 px del borde (respetan el área segura). Abajo, cuatro columnas de 56 px dentro de la cápsula, siempre ícono arriba y palabra abajo en 16 px; la activa es una pastilla blanca con texto naranja profundo y trazo más grueso. Nunca solo íconos.

### Plata
- Formato `$ 12.500` (pesos, separador de miles con punto, centavos solo si los hay), siempre con el componente `Money` y números tabulares.
- En cada reserva el monto va alineado a la derecha desde 640 px.
- Con saldo: "Debe" en gris ciruela y el monto en rojo semibold. Sin saldo: "Pagado" en verde semibold. Cuando está pagado no se agrega además un badge de pago; el badge de pago aparece solo si hay saldo, y el de reserva solo si no está confirmada.

### Tarjeta de salida (firma)
Pastilla de actividad a la izquierda y "N de M lugares" a la derecha; barra de cupo de 8 px en el tono de la actividad, o en rojo con "excedido por N" cuando se pasa. Filas de reserva con titular, plata, pasajeros, teléfono y adicionales. Pie con la acción fantasma para agregar una reserva a esa salida.

### Estados vacíos y de carga
- **Vacío:** siempre una frase que dice qué pasa y qué hacer, en texto secundario: "No hay salidas este día. Para crear una, tocá **Nueva reserva**." (caja con borde punteado), "Sin reservas todavía.", "Nada pendiente para este día."
- **Carga:** toda pantalla con datos necesita su estado de carga con la misma estructura que la pantalla final (banda y tarjetas en `muted`). Todavía no hay ninguno construido; es pendiente de la entrega.

### Datos de ejemplo
Mientras una pantalla muestre datos ficticios, lleva debajo de la banda la frase "Datos de ejemplo: esta pantalla todavía no está conectada a las reservas reales." en texto secundario.

### Pendientes de diseño para la entrega real
- Integrar la banda al marco (hoy es un panel de vidrio dentro del contenido).
- Un riel o marca de "ahora" en la columna de horarios.

## Do's and Don'ts

### Do:
- **Do** usar `primary` (#B3420E) cuando el texto encima es blanco, y mantener el botón primario sólido, nunca de vidrio.
- **Do** medir el texto sobre el vidrio real (vidrio sobre brillo) y no bajar de 68% de blanco (82% donde pasa contenido por debajo).
- **Do** mantener todo texto en 16 px o más, y el texto secundario en `muted-foreground` como lo más claro.
- **Do** dar 44 px como mínimo a toda zona de toque (48 px para la acción principal de la banda).
- **Do** dejar un solo botón primario por pantalla, en la banda o el encabezado.
- **Do** mostrar la plata con `Money`: `$ 12.500`, tabular, alineada a la derecha.
- **Do** marcar el estado con rectángulo redondeado y la actividad con pastilla con punto.
- **Do** acompañar cada ícono de navegación con su palabra.
- **Do** escribir cada estado vacío como una frase que dice qué hacer.
- **Do** marcar en pantalla los datos de ejemplo.

### Don't:
- **Don't** poner texto blanco sobre el naranja puro #EA6524.
- **Don't** volver a una segunda familia tipográfica ni a un display informal.
- **Don't** usar un tono de estado para una actividad ni un tono de actividad para un estado.
- **Don't** repetir "Pagado" o "Debe" con un badge que diga lo mismo.
- **Don't** usar gris claro sobre blanco ni tamaños menores a 16 px.
- **Don't** volver a bloques de degradé saturado ni usar `backdrop-filter` en cada fila; vidrio sobre vidrio tampoco.
- **Don't** agregar modo oscuro.
- **Don't** aclarar el botón primario en hover hasta perder AA con el texto blanco.
