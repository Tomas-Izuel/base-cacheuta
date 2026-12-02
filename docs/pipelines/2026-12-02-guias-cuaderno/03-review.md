# 03 - Revisión: guías, el cuaderno

## Veredicto: CHANGES REQUESTED

Dos bloqueantes, los dos de ancho en la franja que la pasada visual no cubrió (se miró 1440 y 390; falta 640 a 1150). El SQL, los tipos y la plata están bien.

## Resumen

Alcance revisado (sin commitear, sobre `main`):

```
src/lib/dates.ts                     |  10 +
src/models/types.ts                  |  16 +-
src/views/guides/count-view.tsx      |  83 +++--
src/views/guides/settlement-view.tsx | 148 +++++---
supabase/migrations/20261202183535_settlement_by_day.sql (nuevo)
```

Fuera de alcance, no revisado: `docs/referencias-ui.md`, `.impeccable/**`.

Cómo se midieron los bloqueantes: reproducción estática en Chrome headless con los mismos paddings, tamaños y textos, con la fuente del sistema. **No se midió sobre la app real** (no había servidor levantado). Plus Jakarta Sans es más ancha que la fuente del sistema, así que los números reales deberían ser iguales o peores. Hay que confirmarlo en la app.

## Hallazgos

### 1. Bloqueante - La tabla de la liquidación se sale de la tarjeta entre 640 y ~1150 px
`src/views/guides/settlement-view.tsx:135-136`

La tabla aparece desde `sm` (640) y su contenedor no tiene `overflow-x-auto`. Las columnas no pueden achicarse más que la pastilla de la actividad (una sola palabra, 17px en negrita). Ancho mínimo medido: unos 641 px con 3 actividades y unos 768 px con 4. Ancho disponible para la tarjeta: 592 px a 640, 720 px a 768, y **640 px a 1024** (ahí aparece la barra lateral de 20rem; `app-shell.tsx:32`).

Escenario: un guía con rafting, cabalgata, trekking y rappel pendientes en el mismo período, visto en un iPad apaisado (1024 a 1080) o en una ventana de 1024 a 1150. La tabla mide ~768 y la tarjeta 640: la columna "Del día" y el total a pagar quedan fuera de la tarjeta y la página gana scroll horizontal. Con 3 actividades pasa lo mismo entre 640 y ~690. Además el nombre de una actividad admite 60 caracteres (`settings.sql:8`), así que una palabra larga lo agrava.

El comp cambiaba a lista a los 720 px, no a los 640, y no tenía barra lateral.

Arreglo sugerido (el más chico): `overflow-x-auto` en el contenedor de la tabla, para que nunca rompa la página, y además subir el corte tabla/lista a un ancho donde entren 4 actividades (con la barra lateral, eso es `xl`; entre `sm` y `xl` se vería la lista por día, que ya existe). Verificar a 640, 768, 1024 y 1180 con un guía de 4 actividades.

### 2. Bloqueante - En el conteo, los palitos y el número pisan el monto en tarjetas angostas
`src/views/guides/count-view.tsx:138-150` (y `:113` por las dos columnas desde `lg`)

La línea es un flex sin wrap: pastilla + (palitos + número, con `min-w-0 flex-1`) + monto con nota (`shrink-0`). El bloque del medio necesita ~61 a 73 px como mínimo (un grupo de cinco palitos + el número) y `min-w-0` lo deja achicarse por debajo de eso, así que el contenido desborda sobre el monto.

Medido con la nota "3 de 12 pagadas" (que ensancha la columna derecha a ~125 px): con tarjeta de 312 px quedan 12 px para el medio, con 340 px quedan 40 px. Tarjetas de ese ancho hay en dos lugares:
- a 1024-1100 px con dos columnas (`lg:grid-cols-2` con la barra lateral: cada tarjeta mide 312 a 350 px);
- en un celular de 390 px (tarjeta de 358 px) cuando la línea tiene un pago parcial.

Escenario: iPad apaisado, guía con 12 bajadas de Cabalgata de las cuales 3 ya se pagaron. El "12" queda encima de "$ 120.000". Sin la nota de pago parcial entra justo, y por eso no se vio en la pasada a 390.

Arreglo sugerido: pasar las dos columnas a `xl` (a 1280 cada tarjeta mide ~440 px y entra holgado) y dejar que la línea envuelva (`flex-wrap`, con el monto bajando a su propio renglón) para el celular. Verificar a 390 y a 1024 con una línea de 20 bajadas y pago parcial.

### 3. Menor - El "–" de las celdas vacías no se anuncia como "Sin bajadas"
`src/views/guides/settlement-view.tsx:162`

`aria-label` en un `<span>` sin rol no es confiable: VoiceOver y NVDA suelen leer "guion" o nada. Arreglo: `<span aria-hidden>–</span>` más un `<span className="sr-only">Sin bajadas</span>`. El contraste está bien: usa `text-muted-foreground` (#5b616b, 6,2:1 sobre blanco), mejor que el #b9bdc4 del comp.

### 4. Menor - La hoja no muestra el año
`src/lib/dates.ts:71-78`

`formatDayLong` agrega el año cuando no es el actual, "así un año mal cargado salta a la vista" (`dates.ts:35`). `formatDayParts` no. La carga bloquea fechas futuras pero no un año pasado: un conteo cargado por error en 2025-12-02 aparece como "Martes 2 de diciembre" entre los de 2026, y se paga sin que nadie lo note. También en enero, con lo pendiente de diciembre. Arreglo: misma regla que `formatDayLong` en la línea de abajo ("de diciembre de 2025").

### 5. Menor - Sin tope de filas en una hoja que ahora está siempre abierta
`supabase/migrations/20261202183535_settlement_by_day.sql:35-52`, `settlement-view.tsx:116`

`days` trae todo lo pendiente hasta la fecha. Antes el detalle estaba detrás de "Ver el detalle por día"; ahora un guía sin cobrar en toda la temporada son 100 renglones abiertos por tarjeta. No es regresión de datos (`counts` tampoco tenía tope) y con pago semanal no pasa. Se anota, no se pide cambio.

### 6. Nit - Desempate del orden en el SQL
`settlement_by_day.sql:27` y `:44`

`order by r.name` y `order by x.name` sin desempate; `activities.name` no es único. `guide_day_totals` usa `order by a.name, a.activity_id`. La vista cruza por `activityId`, así que no rompe nada: solo el orden de columnas entre dos actividades homónimas no es estable. Sumar `activity_id` al orden.

### 7. Nit - Detalles de código
- `count-view.tsx:28`: "violeto" por "violeta".
- `count-view.tsx:31`: `plural` se usa una vez (`:128`); el mismo singular/plural queda a mano en `:59`, `:144` y en `settlement-view.tsx:92`. O se usa en todos o se saca.
- `count-view.tsx:165`: `<Stick paid color="" />`; `color` podría ser opcional.
- `count-view.tsx:34` y `:43`: `aria-hidden` en el palito y en su contenedor; alcanza con el contenedor (en la leyenda el palito va suelto, ahí sí hace falta).
- `dates.ts:77` pone la mayúscula en JS; `count-view.tsx:74` hace lo mismo con `first-letter:uppercase`. Dos formas de lo mismo.
- `settlement-view.tsx:203`: en celular el lector dice "Rafting 3", sin "bajadas".
- Los palitos amarillos (`#e0b400`) sobre `bg-chrome/60` quedan cerca de 1,9:1. Son decorativos y el número está al lado, por eso no es un hallazgo de contraste.

## Bloqueantes

1. Tabla de la liquidación sin contención horizontal y con el corte tabla/lista demasiado bajo (`settlement-view.tsx:135-136`).
2. Línea del conteo que se pisa en tarjetas de 312 a 358 px (`count-view.tsx:113`, `:138-150`).

## Lo que está bien

- **SQL**: los tres filtros (`pendingCents`, `runsByActivity`, `days`) son textualmente el mismo (`guide_id`, `guide_payment_id is null`, `work_date <= p_until`) y coinciden con el de `pay_guide`. El join con `activities` no pierde filas (`activity_id` es `not null` con FK). La suma de la hoja es siempre igual a lo que se paga.
- `create or replace` con la misma firma: conserva el `revoke ... from public, anon` y el `grant ... to authenticated` de `20261201212808_guides.sql`. Sigue con `security definer`, `search_path = ''` y el chequeo `private.is_admin()` en el cuerpo.
- Nada dependía de `counts` ni de `GuideCount`: sin referencias en `src/`. `database.types.ts` no cambia (devuelve `Json`).
- Ninguna suma de plata en TypeScript: la vista solo muestra `subtotalCents` y `pendingCents` del servidor; lo único que cuenta el cliente es `days.length`.
- Tabla con `caption`, `th scope="col"` y `scope="row"`, y `tfoot`; la versión que no se ve queda con `display: none`, así que el lector no la lee dos veces.
- Texto de 16px o más, sin controles nuevos de menos de 44px, montos con `Money` (tabulares), contraste del texto apagado 6,2:1 sobre blanco y 5,7:1 sobre `chrome`.
- Reusa `ActivityPill`, `activityTone`, `Money`, `HolderAvatar`, `EmptyState`. Sin dependencias ni primitivas nuevas, sin tests, sin código muerto.

## Para el commit

La migración y `src/models/types.ts` van en el mismo commit que las vistas: sin la migración aplicada, `guide.days` llega `undefined` y la liquidación se cae en `settlement-view.tsx:92`. En remoto, aplicar la migración antes del deploy.

## Resolución (hilo principal)

- **Bloqueante 1 resuelto**: la hoja de la liquidación pasa a tabla recién en `xl` (lista por día antes) y el contenedor tiene `overflow-x-auto`.
- **Bloqueante 2 resuelto**: las tarjetas van de a dos recién en `xl`; el renglón de una actividad envuelve y el monto baja a su propia línea (`ml-auto`) cuando no entra.
- Medido en la app real (no maqueta) a 390, 640, 768, 1024, 1180 y 1440, con un guía de cuatro actividades y un renglón de 22 bajadas con 2 pagadas: cero superposición, cero scroll horizontal en página, tarjetas y renglones.
- Menores: guion vacío `aria-hidden` + "Sin bajadas" `sr-only`; `formatDayParts` muestra el año si no es el actual, como `formatDayLong`; "bajadas" `sr-only` en la lista de celular; desempate por `activity_id` en los `order by` de la migración; "violeta"; `Stick` con `color` opcional.
- Quedan como están: `days` sin tope (no es regresión), el `plural` repetido y el doble `aria-hidden`.

Veredicto final: **APROBADO** para commit.
