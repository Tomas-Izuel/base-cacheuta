# 03 — Review del rediseño (agenda tipo calendario)

**Veredicto: CHANGES REQUESTED**

Revisado el 2026-12-02 sobre el árbol sin commitear (`git diff HEAD` + archivos nuevos de `src/` +
`supabase/migrations/20261202131355_day_owed.sql`). Foco: corrección, seguridad, datos y regresiones.
Lo visual lo juzga el revisor de diseño.

## Resumen

- 50 archivos modificados (+1476 / −1388), 1 borrado (`src/views/shared/active-toggle.tsx`), ~25 nuevos
  (carril `(panel)/@drawer`, `/calendario/[mes]`, `schedule.actions.ts`, `calendar-grid.ts`, vistas de día,
  marco, cobro, primitivas compartidas) y una migración.
- `npm run typecheck`: pasa. `npm run lint`: pasa.
- Migración verificada contra la base local (solo lectura, en transacción con rollback, sin dejar datos):
  `owedCents` coincide con la suma de saldos de reservas pending/confirmed/done; `anon` recibe
  `permission denied`; los permisos siguen siendo `authenticated` + `service_role`; `search_path=''` y
  `is_admin()` primero, sin cambios.
- Intercepción de rutas probada contra el servidor de desarrollo (puerto 3100) con el usuario del seed.
- No se probó en navegador: los hallazgos 2 y 3 salen de la respuesta del servidor y de los tipos de Base UI,
  no de ver la pantalla.

## Hallazgos

### 1. BLOCKER — Las reservas de una salida sin reservas vigentes quedan inalcanzables
`src/views/day/departure-card.tsx:40`

La tarjeta pasa a celda gris ("Sin reservas vigentes" + "Agregar") cuando `s.occupied === 0`, y esa celda no
tiene enlace al panel de la salida. No existe otra pantalla que liste reservas: la única entrada a
`/reservas/[id]` es el panel `?salida=`.

Escenario real (está en la base local): el 2026-12-02 las salidas 20 y 21 solo tienen reservas canceladas
(saldos $ 120.000 y 2 × $ 56.000). La agenda las muestra como celdas vacías. La oficina no puede abrir esas
reservas para "Reactivar reserva", ver la seña cobrada ni anular un pago mal cargado. Lo mismo va a pasar con
las vencidas (se pueden confirmar si queda lugar, según `CLAUDE.md`) cuando la única reserva de la salida venza.
Antes del rediseño todas las reservas se listaban en la tarjeta. El contrato de la superficie pide "todas las
reservas del día" y el estado "por verificar o vencida".

Arreglo: si `s.departureId !== null && s.bookings.length > 0`, la celda gris tiene que abrir el panel
(`/dia/<fecha>?salida=<id>`), por ejemplo con un enlace "Ver N canceladas o vencidas". El panel ya las muestra
en gris al final.

### 2. BLOCKER — En la página completa de "Nueva reserva", cambiar el día abre el cajón encima y se pierde lo escrito
`src/views/bookings/new-booking-form.tsx:133-138` + `src/app/(panel)/@drawer/(.)reservas/nueva/page.tsx`

`changeDate` hace `router.replace("/reservas/nueva?fecha=…")`. La intercepción `(.)` cuelga de la raíz del
panel, así que cualquier navegación suave a `/reservas/nueva` se intercepta, también la que sale de la propia
página. Verificado: un pedido RSC con `Next-Url: /reservas/nueva` devuelve el cajón (`new-booking-drawer`), no
la página.

Escenario: alguien recarga con el cajón abierto (o entra por un enlace directo) y queda en la página completa.
Escribe nombre y teléfono, cambia el día: se abre el cajón con un formulario nuevo y vacío arriba de la
página. Lo escrito queda tapado. Cerrar el cajón hace `router.back()`, que con `replace` saca a la persona de
la pantalla. El comentario "sin perder lo escrito" deja de cumplirse.

Arreglo (elegir uno): (a) mover la intercepción a donde realmente se quiere el cajón, la agenda
(`dia/[fecha]/@drawer/(..)(..)reservas/nueva`), y entonces desde Guías, Ajustes o la propia página se abre
la página completa; (b) dejar la intercepción global y que la página completa no dependa de navegar a su
propia URL para refrescar la ocupación. La opción (a) arregla también el hallazgo 6.

### 3. BLOCKER — El cajón "Nueva reserva" se abre sin mover el foco
`src/views/bookings/new-booking-drawer.tsx:21`

`initialFocus={false}` en Base UI significa "no mover el foco" (`DialogPopup.d.ts`: "`false`: Do not move
focus"). El cajón es modal: con teclado, el foco queda en el enlace "Nueva reserva" detrás del fondo, y el
lector de pantalla no anuncia el diálogo.

Escenario: con teclado, Enter en "Nueva reserva": se abre el panel y Tab arranca desde un elemento tapado por
el fondo.

Arreglo: apuntar `initialFocus` a un elemento no interactivo del cajón (el título con `tabIndex={-1}`, o el
propio panel). Así no aparece el anillo sobre la primera actividad, que era lo que se quería evitar, y el foco
entra al diálogo.

### 4. MAJOR — `pnpm-lock.yaml` y `pnpm-workspace.yaml` sin trackear junto a `package-lock.json`
Raíz del repo.

El proyecto usa npm (`package-lock.json` commiteado, scripts `npm run`). Si un `git add -A` se los lleva,
Vercel elige el gestor por el lockfile y puede instalar con pnpm otro árbol de dependencias.

Arreglo: no commitearlos (borrarlos o ignorarlos). Tampoco commitear `.impeccable/questions/36c55d5c.log`
(vacío). `.impeccable/comps/` solo tiene datos de ejemplo ("Lucía Ejemplo", 261 555 01xx): sin datos reales.

### 5. MINOR — Los días de los meses vecinos se anuncian "sin reservas" aunque las tengan
`src/controllers/schedule.controller.ts:17-21`, `src/views/calendar/month-view.tsx:38-43,141-153`,
`src/views/panel/mini-calendar.tsx:52-58`

`monthGrid` dibuja semanas completas, pero `getCalendar` pide solo del 1 al último día del mes.

Escenario: en diciembre 2026 la grilla muestra del 1 al 3 de enero. Si el 2 de enero hay 14 personas en
rafting, la celda sale vacía y su `aria-label` dice "sin reservas". El mini calendario tampoco le pone
insignia.

Arreglo: que `getCalendar` pida el rango de la grilla (hasta 42 días, entra en el tope de 62 de la RPC), o no
dibujar los días de otros meses.

### 6. MINOR — Después de guardar desde el cajón no siempre se vuelve al día
`src/views/bookings/new-booking-form.tsx:49-55`

`saved()` supone que debajo del cajón está `/dia/<openedOn>` y hace `router.back()`. Pero "Nueva reserva" está
en el marco de todas las pantallas, con `selected = hoy` fuera de la agenda.

Escenario: desde Guías → "Nueva reserva" → se guarda una reserva para hoy → `router.back()` deja a la persona
en Guías, sin ver la reserva en la agenda (solo el aviso).

Arreglo: sale solo con la opción (a) del hallazgo 2. Si no, comparar contra la ruta real de abajo.

### 7. MINOR — Los conteos del calendario se piden de más, y por Server Action
`src/views/panel/booking-counts.tsx:9-21`, `src/views/panel/mini-calendar.tsx:27`,
`src/views/panel/week-strip.tsx:19`

`MiniCalendar` y `WeekStrip` están los dos montados siempre (se ocultan por CSS) y cada uno llama a
`useBookingCounts`. `WeekStrip` lo llama aunque después devuelva `null` fuera de la agenda. Son 2 o 3 Server
Actions por cada cambio de pantalla, y cada una corre `calendar_range`. Las actions se encolan de a una en el
cliente: un "Registrar pago" justo después de navegar espera detrás de ellas.

Arreglo: un solo pedido en el marco (un contexto junto a `ActivityFilterProvider`) que consuman los dos, y no
pedir si no se va a dibujar. Además los conteos quedan viejos tras cancelar una reserva sin cambiar de ruta
(solo se refrescan con `pathname`).

`getMonthBookingCounts` en sí está bien: `'use server'` en la línea 1, valida el formato, `requireRole("admin")`
vía `getCalendar`, y para otro rol o sin sesión devuelve `{}` (el `catch` se traga el redirect: no hay fuga
ni bucle).

### 8. MINOR — Texto de plata engañoso y una resta nueva en la vista
`src/views/bookings/booking-detail-view.tsx:137`

"Se cobraron $ 90.000 en total; $ 10.000 fueron descuento" se lee como si el descuento fuera parte de lo
cobrado. Además `b.coveredCents - b.collectedCents` es aritmética de centavos nueva en una vista (la regla
del repo deja `discountCents` y la vista previa como única cuenta en TS).

Arreglo: "Se cobraron $ 90.000. Los $ 10.000 restantes fueron descuento." y, si se quiere cumplir la regla al
pie de la letra, traer el descuento total desde `booking_summaries` (cambio de esquema, lo hace el hilo
principal).

### 9. MINOR — El panel de la salida en celular tapa la pantalla pero no es un diálogo
`src/views/day/departure-panel.tsx:25-28`

En celular es `fixed inset-0 z-40`: lo de atrás sigue en el orden de tabulación, y al abrir (`scroll={false}`)
el foco queda en la tarjeta, que está tapada. Al cerrar, el enlace "Volver al día" desaparece y el foco se
pierde.

Arreglo: mover el foco al título del panel al abrir y devolverlo a la tarjeta al cerrar, o usar el `Sheet` que
ya existe para la versión de celular.

### 10. MINOR — Segunda versión del campo de plata
`src/views/payments/payment-form.tsx:104-125`

El "¿Cuánto paga?" arma a mano el `$` + `Input` + `inputMode="decimal"` + `placeholder="12.500"`, que es lo
que ya hace `src/views/shared/money-field.tsx` (lo siguen usando los diálogos de Ajustes).

Arreglo: extender `MoneyField` / `TextField` para aceptar el tamaño grande por `className`, en vez de una copia.

### 11. MINOR — Código muerto
- `src/views/shared/status-badge.tsx:29` `PaymentStatusBadge`: ya no lo importa nadie.
- `src/app/globals.css:13,44,69,165`: `--font-display`, `--brand-plum`, `.font-display` sin uso en ningún `.tsx`.
- Comentarios viejos: `src/views/panel/nav-links.tsx:15` ("los primeros tres de la barra") y
  `src/views/panel/settings-nav.tsx:17` ("se queda en cuatro"): la barra de abajo tiene tres.

### 12. NIT
- `src/views/day/day-view.tsx:43,100`: sumas de personas en TS con `reduce`. No es plata y sale de una sola
  RPC sin truncado (ya estaba antes), pero `CLAUDE.md` pide totales en la base; `calendar_range` ya devuelve
  el total del día y `day_schedule` podría hacer lo mismo.
- `src/views/day/departure-card.tsx:79,89`: `occupied` cuenta a los que no se presentaron (ocupan cupo) y
  `live` no. Una salida con solo "no se presentó" dice "4 de 10 personas", "0 reservas", "Todo cobrado".
- `src/views/shared/active-switch.tsx:46,58`: "Activa / Inactiva" también para usuarios y guías ("Juan:
  Activa"). El `aria-label` repite el estado que ya da `aria-checked`: alcanza con el nombre.
- `src/views/bookings/new-booking-form.tsx` (grupo "Actividad"): el error del campo no queda ligado al grupo
  con `aria-describedby` (antes era un `Select` dentro de `FormField`). El grupo "Horario" ya tenía el mismo
  patrón.
- `src/views/day/day-view.tsx:106-107`: la marca de "Ahora" vive dentro de `ActivityGate` (desaparece si se
  destilda la actividad de esa columna) y no se actualiza hasta volver a navegar.

## Blockers

1. `src/views/day/departure-card.tsx:40` — salidas con solo canceladas o vencidas sin acceso a sus reservas.
2. `src/views/bookings/new-booking-form.tsx:133-138` + `src/app/(panel)/@drawer/(.)reservas/nueva/page.tsx` —
   la página completa se auto-intercepta al cambiar el día.
3. `src/views/bookings/new-booking-drawer.tsx:21` — `initialFocus={false}` deja el foco fuera del diálogo.
4. `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.impeccable/questions/36c55d5c.log` — fuera del commit.

## Lo que está bien

- Migración: solo agrega `owedCents` y los totales por día; `create or replace` conserva los permisos; la
  higiene de SECURITY DEFINER no cambió; las sumas de plata siguen en la base.
- Capas: ningún `page.tsx` / `layout.tsx` importa `@supabase/*`; las vistas no importan `*.model`; todas las
  `.actions.ts` con `"use server"` en la primera línea y solo funciones async.
- Rol: `/dia`, `/calendario/[mes]`, la página y el cajón de "Nueva reserva" pasan por `requireRole("admin")`
  (directo o por el controller); el layout evita el bucle con `/sin-acceso`. Mes o fecha inválidos → `notFound()`;
  `?salida=` inválido se ignora.
- Datos personales: `?salida=<id>` sin nombres; títulos genéricos; avisos sin nombre de cliente; ningún
  `console` nuevo.
- Comportamiento conservado: esquemas Zod en cliente y servidor, errores bajo el input, confirmación de cupo
  excedido, anulación con motivo, `amount_changed` en la liquidación, confirmación al desactivar
  (`ActiveSwitch` mantiene la lógica de `ActiveToggle`), cancelar con confirmación y los mismos estados.
- Sin tests ni dependencias nuevas. `buttonVariants` con merge es el cambio más chico que arregla el borde.
