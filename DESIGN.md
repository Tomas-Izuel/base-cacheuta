---
name: Base Cacheuta
description: Panel de reservas, cobros y guías de una base de turismo aventura en Cacheuta, Mendoza.
colors:
  brand-orange: "#ea6524"
  brand-plum: "#76164e"
  band-start: "#c4470f"
  band-mid: "#a3302f"
  primary: "#b3420e"
  primary-foreground: "#ffffff"
  accent: "#fbede6"
  accent-foreground: "#8f3410"
  background: "#f7f3f2"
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
    fontFamily: "Fugaz One, Work Sans, sans-serif"
    fontSize: "clamp(2rem, 2rem + 0.5vw, 2.5rem)"
    fontWeight: 400
    lineHeight: 1.25
  time:
    fontFamily: "Fugaz One, Work Sans, sans-serif"
    fontSize: "2rem"
    fontWeight: 400
    lineHeight: 1
    fontFeature: "\"tnum\""
  figure:
    fontFamily: "Work Sans, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 600
    lineHeight: 1.25
    fontFeature: "\"tnum\""
  headline:
    fontFamily: "Work Sans, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.4
  title:
    fontFamily: "Work Sans, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "Work Sans, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Work Sans, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.5
rounded:
  base: "14px"
  badge: "11.2px"
  control: "19.6px"
  card: "25.2px"
  band: "24px 72px 24px 24px"
  pill: "9999px"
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
    backgroundColor: "{colors.card}"
    textColor: "{colors.brand-plum}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "48px"
  button-band:
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.control}"
    padding: "0 14px"
    height: "44px"
  button-band-current:
    backgroundColor: "{colors.card}"
    textColor: "{colors.brand-plum}"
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
    backgroundColor: "{colors.card}"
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

El panel es la pizarra de la base a primera hora: arriba, una banda con el degradé del logo que dice qué día es y cuánto hay que resolver; abajo, los horarios en columna, cada uno con su hora grande y sus salidas en tarjetas blancas. Todo se lee de un vistazo y con palabras, para gente que no es técnica y que no tiene por qué llamar por teléfono para entender una pantalla.

La marca aparece en un solo lugar fuerte (la banda) y en acentos chicos (la hora en bordó, el ítem activo del menú, la acción en naranja profundo). El resto es papel cálido, tarjetas blancas de radio generoso y sombras suaves teñidas de bordó. La densidad es cómoda, no de planilla: cuerpo de 16 px como piso, zonas de toque de 44 px, una sola acción principal por pantalla. Rechaza el dashboard genérico de métricas sueltas y gráficos de adorno: cada cifra de la banda responde una pregunta de la mañana.

Solo modo claro: se usa de día, en la oficina. Las variantes `dark:` de shadcn quedan anuladas por diseño.

**Key Characteristics:**
- Banda de marca con el degradé del logo y la esquina superior derecha más redondeada, eco de la mancha del logo.
- Fugaz One solo como voz de marca: fecha, horas y nombre de la base.
- Work Sans para todo lo demás, con números tabulares en toda cifra.
- Color de actividad y color de estado son familias separadas, y además se distinguen por forma.
- Contraste AA en todo texto; nada de gris claro sobre blanco.

## Colors

Una marca cálida de naranja a bordó sobre papel rosado muy claro, con dos familias funcionales que no se tocan: tonos de estado y tonos de actividad.

### Primary
- **Naranja Logo** (brand-orange): el naranja puro del logo. Solo para el anillo de foco y el inicio del degradé del logo. Nunca con texto blanco encima (3,3:1, no llega a AA).
- **Naranja Profundo** (primary): botón primario, texto de acciones fantasma ("Agregar reserva a esta salida"), ítem activo de la barra inferior, cursor de los campos. Lleva texto blanco con AA.
- **Naranja Banda** (band-start): primer tramo del degradé de la banda; también AA con texto blanco.
- **Ladrillo** (band-mid): punto medio del degradé de la banda, nada más.

### Secondary
- **Bordó Cacheuta** (brand-plum): final del degradé, la hora de cada horario, el nombre de la marca en el menú y el texto del botón blanco dentro de la banda.

### Tertiary: tonos de actividad
Cada actividad tiene un color estable por id, en ciclo de seis: **Verde Agua** (activity-teal), **Índigo** (activity-indigo), **Violeta** (activity-violet), **Tierra** (activity-earth), **Oliva** (activity-olive) y **Pizarra** (activity-slate), cada uno con su fondo `-soft`. El tono fuerte va en el texto y el punto de la pastilla y en la barra de cupo; el suave, de fondo de la pastilla. Todos AA.

### Neutral
- **Papel Cálido** (background): fondo de toda la app.
- **Blanco Tarjeta** (card): tarjetas, menú lateral, barra superior e inferior en celular.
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
**The Naranja Profundo Rule.** Con texto blanco encima va `primary` o `band-start`, nunca `brand-orange`. El naranja puro queda para el foco y el logo.

**The Two Families Rule.** Los tonos de estado (verde, ámbar, rojo, azul) nunca se usan para una actividad, y los tonos de actividad nunca para un estado. Una actividad nueva toma el siguiente tono del ciclo de seis, no un color de estado.

## Typography

**Display Font:** Fugaz One (con Work Sans de respaldo)
**Body Font:** Work Sans (con sans-serif del sistema de respaldo)

**Character:** Fugaz One es la voz del sitio de Base: cursiva, gruesa, de aventura. Se usa poco para que siga siendo marca. Work Sans es clara y amplia, buena para leer nombres, teléfonos y plata a cualquier edad.

### Hierarchy
- **Display** (Fugaz One 400, 32 px en celular y 40 px desde 640 px, interlineado 1,25): la fecha en la banda, con mayúscula inicial.
- **Time** (Fugaz One 400, 32 px, interlineado 1, tabular): la hora de cada horario, en bordó.
- **Figure** (Work Sans 600, 28 px, tabular): las cifras de la banda.
- **Headline** (Work Sans 600, 20 px): títulos de panel, como "Para resolver".
- **Title** (Work Sans 600, 17 px): nombre del titular, nombre de la actividad en su pastilla, montos de cada reserva; ítems del menú lateral en 500.
- **Body** (Work Sans 400, 16 px, interlineado 1,5): todo el texto corrido. 16 px es el piso: no hay texto más chico en el panel.
- **Label** (Work Sans 500, 16 px): botones, badges, etiquetas de la banda y de la barra inferior.

### Named Rules
**The Brand Voice Rule.** Fugaz One solo en la fecha, las horas y el nombre "Base Cacheuta". Nunca en botones, títulos de panel, cifras de plata ni texto corrido.

**The Sixteen Floor Rule.** El cuerpo mínimo es 16 px (`html { font-size: 16px }`, `text-base`). Los tamaños `xs` de shadcn no se usan en pantallas del panel.

**The Tabular Rule.** Toda cifra que se compara (plata, cupos, pasajeros, horas) va con números tabulares.

## Layout

- **Marco**: desde 1024 px, menú lateral blanco fijo de 264 px (16,5 rem) con logo, Hoy, Calendario, Guías y Ajustes, y el usuario con Salir abajo. Debajo de 1024 px, barra superior de 64 px con logo, usuario y Salir, y barra inferior fija de 64 px con los cuatro destinos; el contenido deja 96 px de margen abajo para no quedar tapado.
- **Página**: márgenes de 16 px en celular, 24 px desde 640 px y 32 px desde 1024 px (24 px arriba en escritorio).
- **Vista del día**: banda arriba a todo el ancho del contenido. Debajo, dos columnas desde 1280 px: horarios a la izquierda y "Para resolver" a la derecha (336 px, fija al hacer scroll). En pantallas más angostas, "Para resolver" va antes de los horarios.
- **Columna de horarios**: desde 768 px, la hora ocupa una columna de 112 px a la izquierda y las tarjetas de salida van a la derecha; en celular la hora queda en línea con la cantidad de personas. Desde 1536 px las tarjetas de un mismo horario van de a dos.
- **Cifras de la banda**: tres en fila más "Falta cobrar" a todo el ancho debajo, en celular y tableta; cuatro en fila desde 1024 px. (El contrato pedía 2×2 en celular; lo construido manda.)
- **Ritmo**: 24 px entre banda, avisos y horarios; 32 px entre horarios; 16 px entre tarjetas; 20 px de margen interno en tarjetas.

## Elevation & Depth

Híbrido suave: el papel es plano y las superficies blancas se separan por borde y una sombra difusa teñida de bordó, nunca gris neutro. La banda es la única pieza con sombra marcada.

### Shadow Vocabulary
- **band** (`box-shadow: 0 18px 40px -24px rgb(118 22 78 / 0.7)`): solo la banda de marca.
- **card** (`box-shadow: 0 8px 24px -18px rgb(42 26 34 / 0.35)`): tarjetas de salida.
- **band-action** (`box-shadow: 0 6px 16px -8px rgb(42 26 34 / 0.6)`): el botón blanco principal dentro de la banda.

### Named Rules
**The Plum Shadow Rule.** Las sombras son anchas, con spread negativo y teñidas de bordó o tinta ciruela. Sin sombras duras ni desplazadas.

## Shapes

Formas redondeadas y blandas, como la mancha del logo. El radio base es 14 px (`--radius: 0.875rem`) y escala desde ahí: 14 px en botones de shadcn, unos 20 px en botones de la banda e ítems del menú, unos 25 px en tarjetas y cifras de la banda. La banda tiene 24 px en tres esquinas y 72 px arriba a la derecha.

La forma también dice qué es cada cosa: **rectángulo redondeado** (unos 11 px) para el estado, **pastilla con punto** para la actividad. Las barras de cupo son pastillas de 8 px de alto.

### Named Rules
**The Corner Echo Rule.** Solo la banda de marca lleva la esquina superior derecha más redondeada. No se copia en tarjetas ni en botones.

**The Shape Tells Rule.** Estado = rectángulo redondeado sin punto. Actividad = pastilla completa con punto de color. Nunca al revés.

## Components

### Buttons
Grandes, claros y con palabra; el ícono acompaña, no reemplaza.
- **Shape:** curva suave (14 px).
- **Primary:** naranja profundo con texto blanco, 44 px de alto, 16 px de lado, Work Sans 500 a 16 px. Uno solo por pantalla.
- **Primary en la banda:** dentro de la banda la acción principal es el botón blanco con texto bordó, 48 px de alto, 17 px semibold, ícono +. Se levanta 1 px al pasar el mouse.
- **Navegación en la banda:** Anterior, Hoy, Siguiente: 44 px, texto blanco con anillo blanco al 35%, hover blanco al 15%; el día actual se marca con fondo blanco y texto bordó (`aria-current="date"`).
- **Outline:** fondo de papel con borde, para acciones secundarias como "Revisar".
- **Ghost:** texto en naranja profundo, para acciones dentro de una tarjeta ("Agregar reserva a esta salida").
- **Foco:** anillo de 3 px en naranja logo, separado 2 px.
- **Tamaños:** `default` 44 px, `lg` 48 px, `icon` 44 px. Los tamaños `xs` y `sm` de shadcn quedan por debajo de 44 px y no se usan para acciones de la oficina.

### Chips
- **Badge de estado:** rectángulo redondeado de 28 px de alto, texto 16 px 500, fondo `-soft` y texto del tono. Una tabla única en `src/views/shared/status-badge.tsx` nombra y colorea cada estado de reserva y de pago; no se crean etiquetas sueltas.
- **Pastilla de actividad:** pastilla completa con punto de 10 px, nombre en 17 px semibold, colores del tono de la actividad.

### Cards / Containers
- **Corner Style:** unos 25 px.
- **Background:** blanco sobre el papel.
- **Shadow Strategy:** sombra `card` en tarjetas de salida; los paneles laterales ("Para resolver") van solo con borde.
- **Border:** 1 px de línea.
- **Internal Padding:** 20 px a los lados; las filas internas se separan con divisores, no con más tarjetas.

### Navigation
- **Menú lateral:** ítems de 48 px, ícono de 20 px y palabra en 17 px 500. Activo: fondo durazno, texto naranja oscuro, trazo del ícono más grueso.
- **Barra inferior en celular:** cuatro columnas de 64 px, siempre ícono arriba y palabra abajo en 16 px; activo en naranja profundo con trazo más grueso. Nunca solo íconos.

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
- Integrar la banda al marco (hoy es una tarjeta dentro del contenido).
- Un riel o marca de "ahora" en la columna de horarios.

## Do's and Don'ts

### Do:
- **Do** usar `primary` (#B3420E) o `band-start` (#C4470F) cuando el texto encima es blanco.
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
- **Don't** usar Fugaz One fuera de la fecha, las horas y la marca.
- **Don't** usar un tono de estado para una actividad ni un tono de actividad para un estado.
- **Don't** repetir "Pagado" o "Debe" con un badge que diga lo mismo.
- **Don't** usar gris claro sobre blanco ni tamaños menores a 16 px.
- **Don't** agregar modo oscuro.
- **Don't** aclarar el botón primario en hover hasta perder AA con el texto blanco.
