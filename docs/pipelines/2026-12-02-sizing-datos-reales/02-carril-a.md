# Carril A: marco, Hoy y calendario (auditoría de escala)

Implementado el 2026-12-02 sobre `00-audit.md`, solo archivos del Carril A. Sin tests, sin commit. `pnpm typecheck` y `pnpm lint` en verde (0 errores; 3 avisos viejos de `.impeccable/comps/balance-comp.mjs`).
Capturas en `/private/tmp/claude-501/-Volumes-SSD-Work-base/bc8a49df-0f15-40e0-9eb6-73ce4009edd6/scratchpad/carril-a/` (`<ancho>-hoy`, `-sab`, `-panel`, `-cal`, `-tip*`, `1440-aside-bottom`, `390-cards`). Script: `.../scratchpad/carril-a.mjs`.

## Cambios por pedido

1. **Insignias del calendario (override del usuario sobre la auditoría):** no hay barra de carga. Siguen los números, más chicos: `CountBadge` en `src/views/panel/booking-counts.tsx` pasa de 20 px de alto a 16, `-top-1.5 -right-1`, tope "+99" (cantidad exacta en `aria-label` y ahora también `title` del día, en mini calendario y tira). Texto de 12 px: no se bajó de ahí. Celda del `MonthGrid` de `h-10` a `h-11` (44 px). Tira del celular: `gap-2` entre letra y círculo para que la píldora no toque la letra. Medido con rectángulos de tinta (35 insignias a 1440/1920, 7 a 390): ancho máximo 30 px, alto 16, **cero choques** con el número propio, los vecinos y las letras. Se escribió y se revirtió una versión con barra de 3 escalones (queda solo el `title`).
2. **Ingresos y egresos** (`flow-card.tsx`): 3 capas (`chart-income`, `chart-expense`, `chart-pending`), un `Bar` por capa; sin trazo, radio 2, `minPointSize` en función (2 px si el valor no es 0; con número fijo recharts dibujaría los ceros). 128 px de alto; la cifra arriba a todo el ancho, el gráfico debajo: 477×128 a 1440, 711×128 a 1920. 90 rectángulos en vez de 339. Leyenda de una línea: Entró · Salió · Por pagar a guías. Tooltip en dos columnas (Entró | Salió), 5 renglones y "y N más" (se ordena, no se suma): 301 a 364 px de alto (antes 550). Se mantuvo el giro a la izquierda y el anclaje vertical (`mt-32` en vez de `mt-24` por el gráfico más alto; se verificó abierto bajo Hoy y Mes con el panel de la salida).
3. **Tarjetas de salida:** `AvatarStack` (`holder-avatars.tsx`) con círculos de 28 px, nunca más de 3 en total contando el "+N" y 2 si la tarjeta mide menos de 15 rem (`@max-[15rem]`). Se desvió de "máx. 3 avatares + N": 3 avatares más "+N" medía 100 px y no entraba al lado de "12 reservas" en una tarjeta de 208 px (se midieron 20 de 37 tarjetas con desborde antes del ajuste, 0 después). Solapamiento con `[&>*+*]:-ml-1` y no `space-x`: este toma de último al hijo escondido y recorta 4 px al visible. "N reservas" `whitespace-nowrap`. Título: "7 de 12" sin partirse y "personas" en `text-foreground/70` de 16 px al lado (en 208 px "personas" baja sola). `#ffffff` literal pasó a `var(--background)`. Guardia para 0 titulares vivos (`n >= 1`).
4. **Falta cobrar hoy** (`today-cards.tsx`): las tres salidas que más deben (punto, actividad, hora debajo, monto en rojo; cada una enlaza a `?salida=`), "y N salidas más" como texto (no es enlace: llevaría a la misma pantalla). Grilla de las tarjetas a `minmax(15rem,1fr) / 1.1fr / 2fr` para que el nombre no se corte. Sin aritmética de plata.
5. **Filtro de actividades:** grilla de 2 columnas, casillas de 44 px sin el punto aparte (la casilla ya lleva el color), `shrink-0` en la sección. La columna de arriba del panel ya se deslizaba; a 1440×900 el filtro completo (176 px) aparece al llegar al final del scroll (`1440-aside-bottom.png`), a 1080 de alto se ve todo junto. No alcanza para verlo sin deslizar a 900 de alto: lo que precede (calendario con leyenda de 3 líneas) ocupa 560 px y el menú fijo de abajo 265.
6. **Cifras compactas:** `Money` (`src/views/shared/money.tsx`) con prop `compact`: desde 10 millones usa `formatMoneyCompact` (`$183,7 M`) con el monto exacto en `title` y `sr-only`. Aplicado a la cifra de Ingresos y egresos y a la de Falta cobrar. Por defecto no cambia nada para quien ya usa `Money`.

## Decisiones y compromisos
- La altura de la fila de tarjetas bajó solo de 370 a 361 px (la auditoría estimaba 300): cabecera + cifra + gráfico de 128 + eje + leyenda suman eso. Para ganar algo se juntó "Últimos 30 días" en la línea de "Ganancia".
- El brief y DESIGN.md (Mini calendario, Filtro de actividades, Tarjeta de salida, Resumen de Hoy) quedaron al día. No se tocaron las secciones de Guías ni Balance.
- Primitivas: ninguna nueva; `Money` ganó la prop `compact`.

## Fuera de esta pasada (pedido por el hilo principal)
Plegado de horarios que ya salieron (hallazgo 11), mes en celular (13), easing en `globals.css`. Tampoco se hizo el hallazgo 15 (frase de rentabilidad de la tarjeta del mes), que no estaba en la lista.

## Comportamiento visible
- Día con más de 99 reservas: píldora "+99"; el nombre accesible dice la cantidad exacta.
- Hoy → Falta cobrar: tocar una de las tres filas abre esa salida al costado.
- Hoy → gráfico: pasar el mouse o usar flechas muestra el desglose en dos columnas.
- Todo es igual para los roles que ven Hoy; no se agregó nada que dependa del rol.
