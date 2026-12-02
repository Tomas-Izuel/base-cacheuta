# 00 — Plan: tarjetas de Hoy

## Pedido y contexto

"No quiero eso en texto, quiero algo así [captura de cuatro tarjetas de cifras], pero con distintos componentes; capaz las
barras apiladas de bencho para ingreso/egreso." Reemplaza la frase `TodaySummary` de la vista del día (solo cuando la fecha
es hoy) por una fila de tres tarjetas, cada una con un dibujo distinto que codifica un dato real. Cambio mediano: una
redefinición de RPC, un controller, tres vistas. Sin tests.

**Sumado por el usuario durante el plan** (sobre el veredicto de Balance): las bajadas de guías sin pagar "deberían contar
como egreso no efectuado, en gris". Se **muestran** en gris como "por pagar" en la barra del veredicto y en las barras de
Hoy; **no cambian ninguna cifra de resultado**: siguen sin ser egreso hasta que se liquidan.

**Alcance.** Balance y sus gráficos son de la entrega 2 y ya están adelantados; esto es pulido sobre eso, a 8 días de la
entrega 1. Es chico (un día de trabajo), pero es tiempo que no va a la entrega 1: que lo decida el usuario sabiéndolo.

## Lo que hay hoy (leído en el repo)

- `getDay` (`src/controllers/schedule.controller.ts`) pide `fetchDay` y, solo hoy, `financeSummary(resolvePeriod())`; devuelve `monthResult`.
- `finance_summary` (`20261202184548_expenses_and_balance.sql`): tramo día ≤ 31 días, semana ≤ 183, mes después; `series` con ceros, sin desglose por tramo.
- `DaySchedule` trae `occupied`, `departures`, `owedCents` y, por salida, `DaySlot.owedCents`. No hay total cobrado del día.
- `DailyChart` (`src/views/finance/daily-chart.tsx`) ya usa recharts 3.8.0 con `ChartContainer` y `ChartTooltipContent`.
- `src/components/ui/tabs.tsx` (base-ui) existe y nadie lo usa. `SegmentedNav` es de enlaces (`Link`, `aria-current="page"`).
- `DESIGN.md` y el brief del día dicen textualmente "nunca tarjetas de cifras", "rechazado: tarjetas, mini gráficos" y "los tonos de categoría nunca salen de Balance".

## Lo que le discuto al pedido

1. **Contradice tres reglas escritas de DESIGN.md** (arriba). El usuario es quien manda sobre esas reglas y las está cambiando; el plan las **reescribe** (T3), no las ignora. Lo que sigue en pie del rechazo original: nada de cuatro tarjetas iguales "número + etiqueta + sparkline".
2. **No a mano: recharts.** CLAUDE.md fija "gráficos con el componente chart de shadcn" y está instalado. Verificado en `node_modules/recharts/types`: `stackOffset="sign"` apila positivos arriba y negativos abajo de la línea de base, `radius` redondea cada segmento, y `accessibilityLayer` (activo por defecto) da foco y flechas para recorrer el tooltip. Hacerlo a mano es reescribir escalas, tooltip y teclado. La dona se hizo a mano porque recharts no daba ese dibujo; acá sí lo da.
3. **La pastilla de variación ("+12,4%") no va por defecto.** El 2 de diciembre compara dos días contra dos días: ruido. Un porcentaje sobre un resultado que puede ser cero o negativo no está definido. Y cuesta una cuarta llamada a la RPC. En su lugar, la tarjeta del mes usa la barra salió/quedó y la frase "de cada $ 100" que la oficina ya lee en Balance, con datos que ya llegan. Queda como pregunta al usuario; si la quiere, va en pesos, no en porcentaje.
4. **Semana = 12 semanas, no 20.** El sistema arranca en diciembre: 20 semanas serían barras vacías hasta mayo. Doce cubren una temporada y dan barras más anchas en la tarjeta.
5. **La agenda se corre hacia abajo.** En escritorio la fila mide como mucho 180 px; en celular son unos 330 px antes del primer horario. Se acepta porque solo pasa en hoy y lo pidió el usuario, pero es el costo real del cambio. Si molesta, lo primero a sacar en celular es la tarjeta del gráfico.
6. **14 colores en barras finas** (6 actividades + 8 categorías) no se leen sin ayuda: el tooltip nombra cada capa con su punto. No se agrega leyenda (no entra).

## Decisiones

| # | Decisión | Por qué |
|---|---|---|
| D1 | Tres tarjetas, solo hoy; otros días conservan la línea gris de personas | Igual que ahora; los datos de plata son "a hoy" |
| D2 | Orden: **Hoy** (falta cobrar) → **Mes** → **Ingresos y egresos** (ancha) | De lo accionable a la tendencia; mismo orden que la frase actual |
| D3 | Gráfico con recharts apilado con signo, dentro de `ChartContainer` | Punto 2 |
| D4 | `finance_summary` se redefine sumando `incomeBy` / `expenseBy` a cada tramo de `series` | Sumas en la base; Balance no se entera (campos nuevos) |
| D5 | Tres llamadas a `finance_summary` en paralelo (mes, 30 días, 12 semanas), las dos ventanas precargadas | Cambio Día/Semana sin navegar; rangos chicos. Una RPC nueva duplicaría el SQL |
| D6 | Día / Semana con `Tabs` de `src/components/ui/tabs.tsx`, vestido como el control segmentado | Es estado local, no navegación: `SegmentedNav` daría `nav` y `aria-current="page"` falsos. Tabs trae roles y teclado |
| D7 | El gráfico vive en `src/views/finance/` y la vista del día lo importa | Los tonos de categoría no salen de esa carpeta; la regla pasa a "Balance y su resumen en Hoy" |
| D8 | Tarjeta = utilidad `surface`, radio 18 px, padding 16 px | Es la tarjeta genérica de DESIGN.md; no los 20 px de la captura |
| D9 | Ícono redondo arriba a la izquierda en `chrome` con tinta, junto a la etiqueta | De la captura; el naranja no va en íconos |
| D10 | Tarjeta Hoy: barra partida por salida que debe, en el `-dot` de su actividad | Dato que ya llega (`DaySlot.owedCents`); un medidor cobrado/falta pediría otra suma en la base |
| D12 | "Por pagar a guías" es un gris propio, token nuevo `--chart-pending` (`#8b9099`, 3,2:1 sobre blanco) | `chart-faded` (1,2:1) no se ve como barra; `category-otros` es el gris de la categoría Otros y se confundiría justo debajo de la línea de base; `input` es de bordes de campo |
| D13 | La barra del veredicto se pesa con porcentajes que da la base: suma `pendingGuidePercent` | Hoy ya se pesa con `marginPercent`; así no se restan centavos en TypeScript |
| D14 | Con gris en la barra, la leyenda verde dice "Quedaría Y%"; la frase "De cada $ 100… quedaron $ Z" sigue con el margen real | El verde se achicó: "Quedó" con el número viejo mentiría sobre el dibujo, y con el nuevo mentiría sobre el resultado |
| D15 | El aviso ámbar con "Ir a Liquidación" se queda | La barra es `aria-hidden` y no tiene acción; el aviso es el texto y el enlace |
| D16 | La dona "En qué se fue" **no** muestra lo por pagar | Su centro dice "salieron" y cada segmento abre la tabla de egresos, donde esas bajadas no existen |
| D17 | El gráfico "Día por día" de Balance no cambia | No se pidió; si se quiere, es otra capa con el mismo dato. **2026-12-02: el usuario pidió cambiarlo** ("prefiero esta gráfica"): ahora barras de Entró + línea suave con puntos de Salió, eje Y compacto, gutter de 56 px y leyenda abajo (ver 02-frontend.md) |
| D11 | Si la RPC de finanzas falla, cae la pantalla del día (como hoy) | Ya aceptado en la revisión anterior; la migración viaja en el mismo commit |

## Forma de la RPC (la escribe el hilo principal)

`create or replace function public.finance_summary(p_from date, p_to date)`: misma firma (conserva revoke/grant), mismo
cuerpo, y cada elemento de `series` suma dos claves:

```
{ start, incomeCents, expenseCents, resultCents,          -- sin cambios
  incomeBy:  [{ activityId: bigint, cents: bigint }],     -- orden activityId asc
  expenseBy: [{ category: text,     cents: bigint }],     -- orden category asc
  pendingGuideCents: bigint }                             -- 0 si no hay
```

Y una clave nueva arriba de todo: `pendingGuidePercent: integer | null`.

- Salen del mismo CTE `m` (solo vigentes, mismo rango), agrupando por tramo (`date_trunc(v_unit, entry_date)`) y actividad (renglones con `income > 0`) o categoría (renglones con `expense > 0`).
- Solo entradas con `cents > 0`. Tramo sin movimiento: `[]`, nunca `null`.
- Invariante por tramo: Σ `incomeBy.cents` = `incomeCents` y Σ `expenseBy.cents` = `expenseCents`. Depende de que todo ingreso tenga actividad y todo egreso categoría: **verificar** en `private.income_entries` y en `public.expenses.category` (el pago a guías ya sale como `sueldos`).
- `series[].pendingGuideCents`: misma regla que el `pendingGuideCents` de arriba (`guide_counts` con `guide_payment_id is null`), repartido por el tramo de `work_date`. Invariante: la suma de los tramos da el de arriba. **No entra** en `expenseCents`, `resultCents` ni `expenseBy`.
- `pendingGuidePercent`: `null` sin ingresos; si no, `round(pendingGuideCents * 100 / incomeCents)` con tope en `greatest(marginPercent, 0)`, para que salió + por pagar nunca pase de 100. En pérdida da 0.
- Los nombres de actividad no se repiten por tramo: salen de `byActivity` de la misma respuesta.
- Cargar `supabase:supabase-postgres-best-practices` antes de escribirla.

## Controller y tipos

```
getDay(date): Promise<{ schedule: DaySchedule; todayFinance: TodayFinance | null }>   // null si no es hoy

TodayFinance = { month: FinanceSummary; byDay: FinanceSummary; byWeek: FinanceSummary }
```

- `month`: `resolvePeriod()` (del 1 a hoy), como ahora.
- `byDay`: de hoy − 29 a hoy (30 tramos de día).
- `byWeek`: del lunes de hace 11 semanas a hoy (12 tramos; el último es la semana en curso). Arranca en lunes para que el primer tramo no quede cortado. El lunes sale de `weekDates` (`src/lib/calendar-grid.ts`).
- Las dos ventanas son una función pura nueva en `src/lib/period.ts`. La vista lee `bucket` de la respuesta, no lo supone.
- `FinanceSummary` suma `pendingGuidePercent`, y `series[]` suma `incomeBy`, `expenseBy` y `pendingGuideCents`, en `src/models/types.ts`. `financeSummary` del modelo no cambia.
- Ninguna suma en TypeScript: cada cifra grande es un `resultCents` / `incomeCents` / `expenseCents` de una respuesta.

## Vistas

| Archivo | Qué |
|---|---|
| `src/views/day/today-cards.tsx` (nuevo, servidor) | La fila y las tarjetas Hoy y Mes. Reemplaza a `TodaySummary` |
| `src/views/finance/flow-card.tsx` (nuevo, `"use client"`) | Tarjeta "Ingresos y egresos": Tabs Día/Semana, cifra, gráfico, tabla oculta |
| `src/views/finance/results-view.tsx` | La barra del veredicto se extrae (con su leyenda) a un componente exportado, gana el tramo gris, y la usa también la tarjeta Mes |
| `src/app/globals.css` | Token `--chart-pending` y su `--color-chart-pending` |
| `src/views/finance/period-text.ts` | Recibe `tick` y `full` de `daily-chart.tsx` (hoy privados) para el tooltip y las etiquetas |
| `src/views/day/day-view.tsx`, `dia/[fecha]/page.tsx` | Prop `monthResult` → `todayFinance`; se borra `TodaySummary` |

- **Hoy**: etiqueta "Falta cobrar hoy", `Money` de `owedCents` en `danger` (o "Todo cobrado" con tilde en `ok`; sin reservas, "Todavía sin reservas" en gris), debajo "N personas en M salidas", y la barra de D10 (`aria-hidden`, flex proporcional a cada `owedCents`, solo si hay deuda).
- **Mes**: etiqueta "Diciembre", palabra Ganancia / Pérdida / Resultado con los colores de Balance y la cifra en tinta, la barra salió/quedó y "De cada $ 100, quedaron $ Z" (si `marginPercent` no es null). Toda la tarjeta es un enlace a `/balance`.
- **Ingresos y egresos**: cifra = `resultCents` de la ventana con la misma palabra, y el rango con `periodText`. Barras: arriba de la línea de base el ingreso apilado por actividad (`activityTone(id).dot`), abajo el egreso por categoría (`CATEGORY_STYLE[c].color`); un `<Bar>` por actividad y por categoría presentes, mismo `stackId`, egresos en negativo solo para dibujar. Sin eje Y; `ReferenceLine` en 0; fecha de inicio y de fin en gris debajo. Hueco entre segmentos con trazo blanco. Debajo de las categorías, última capa, lo por pagar a guías del tramo en `chart-pending`. Tooltip con `ChartTooltipContent`: tramo, cada actividad, cada categoría, resultado y, aparte y en gris, "Por pagar a guías". Si la ventana tiene algo por pagar, una sola entrada de leyenda bajo el gráfico: punto gris y "Por pagar a guías". La cifra grande no lo incluye. Ventana en cero: "Todavía no hay movimientos" en el lugar del gráfico.
- **Barra del veredicto** (Balance y tarjeta Mes), pesos en porcentaje: coral `100 − marginPercent` · gris `pendingGuidePercent` · verde `marginPercent − pendingGuidePercent`. Leyenda: "Salió 18%" · "Por pagar a guías 6%" · "Quedaría 76%"; sin gris (0 o `null`) queda como hoy, "Quedó 82%". **En pérdida** no hay verde: coral y gris pesados por `expenseCents` y `pendingGuideCents` tal cual (el tope da 0 y no sirve), con "Salió más de lo que entró" y "Por pagar a guías $ X". Sin ingresos, como hoy, no hay barra.
- Cifras grandes en 28 px semibold tabular; texto nunca menor a 16 px; el control Día/Semana mide 44 px.

**Responsive (por contenedor, no por viewport: el panel de la salida angosta la columna).** Contenedor ancho: una fila
`[Hoy][Mes][Ingresos y egresos ×2]`, con la tarjeta ancha en dos columnas internas (texto y control a la izquierda,
gráfico a la derecha) para no pasar de 180 px de alto. Contenedor angosto y celular: Hoy y Mes en dos columnas, la ancha
debajo a todo el ancho con el gráfico de 96 px.

**Accesibilidad.** El gráfico usa la capa de recharts (un solo foco, flechas mueven el tooltip): no hay 30 paradas de
tabulador. Alternativa de texto: una tabla `sr-only` por ventana (tramo, entró, salió, resultado) con las cifras de
`series`. Las barras partidas son `aria-hidden`: su dato ya está escrito al lado. Tabs da `tablist` y teclado. Cada
tarjeta es una `section` con su etiqueta. Movimiento apagado con "reducir movimiento".

## Riesgos

- El hueco entre segmentos con trazo puede comerse segmentos de 1 o 2 px. Plan B dentro de recharts: `shape` propio en `<Bar>`. No hay plan C a mano.
- Lila de Sueldos y lila de actividad se parecen; los separa la línea de base (uno abajo, otro arriba) y el tooltip.
- Lo por pagar se dibuja en el tramo en que se trabajó; al liquidarlo, ese gris desaparece y aparece lila de Sueldos en el tramo del día de pago. Es correcto, pero la barra "se mueve": conviene decirlo en el tooltip ("se trabajó, todavía no se pagó").
- En pérdida la barra del veredicto deja de ser "partes de lo que entró" y pasa a comparar salió contra por pagar. Lo pidió el usuario (coral + gris); la leyenda en pesos evita un porcentaje sin sentido.
- Las ventanas dependen de los cortes 31 / 183 días de la RPC: si cambian, cambia el tramo. Por eso la vista lee `bucket`.

## Preguntas abiertas (para el usuario; ninguna para la clienta)

1. ¿Va la pastilla de variación en la tarjeta del mes? Recomiendo que no (punto 3). Si va: en pesos contra los mismos días del mes anterior, oculta si ese tramo no tuvo movimientos, y suma una cuarta llamada.
2. ¿Aceptás recharts en lugar de armarlo a mano? Se ve como bencho salvo el anillo de hover (acá es una banda de cursor).
3. ¿En celular se muestra el gráfico o solo las dos tarjetas chicas?

## Respuestas del usuario (2026-12-02) — mandan sobre lo de arriba

1. **Variación en la tarjeta Mes: sí, en pesos.** Contra los mismos días del mes anterior (del 1 al mismo número de día,
   con tope en el último día de ese mes). Cuarta llamada a `finance_summary` (`previousMonth`). Texto tipo
   "$ 40.000 más que del 1 al 2 de noviembre" / "menos"; igual → "Igual que…"; oculta si ese tramo no tuvo ingresos ni
   egresos. La resta de dos `resultCents` para mostrar la diferencia es la única cuenta de plata permitida en la vista.
2. **Recharts**, como recomendó el plan.
3. **En celular solo las dos tarjetas chicas** (Hoy y Mes); el gráfico se esconde por viewport en pantallas angostas
   (< md). Con el panel de la salida abierto en escritorio sigue la regla por contenedor.
4. **Encabezado de Agenda y Guías** (pedido aparte, mismo pipeline): "Mover las flechas a los costados del label con la
   fecha del día, y el botón que diga 'Volver a hoy'". ‹ fecha › con el título; el botón dice "Volver a hoy" y solo se
   ve fuera de hoy (sin hacer saltar lo demás). Vale igual para la vista Mes ("Volver a este mes") y para
   Guías → Anotar bajadas.

T1 (migración `20261202210556_finance_summary_layers.sql`) ya está escrita y aplicada en local; invariantes verificadas.
