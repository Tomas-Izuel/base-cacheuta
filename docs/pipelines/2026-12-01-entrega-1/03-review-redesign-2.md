# 03 — Segunda revisión del rediseño ("La agenda del día")

**Veredicto: CHANGES REQUESTED**

Revisado el 2026-12-02 sobre el árbol sin commitear (`git diff HEAD` contra `de4a4cc` + archivos nuevos +
`supabase/migrations/20261202131355_day_owed.sql`).

## Resumen

- 54 archivos modificados (+1565 / −1445), 2 borrados, unos 40 nuevos y una migración.
- `npm run typecheck`: pasa. `npm run lint`: pasa. **`npm run build`: falla** (bloqueante 1).
- **El árbol cambió mientras se revisaba** (bloqueante 3): entre las 11:20 y las 11:21 aparecieron
  `date-field.tsx`, `time-field.tsx`, `month-grid.tsx`, `ui/popover.tsx` y `until-form.tsx`, y se reescribieron
  `mini-calendar.tsx`, `new-booking-form.tsx`, `payment-form.tsx`, `pay-guide-dialog.tsx`, `season-dialog.tsx`,
  `slot-dialog.tsx` y `settlement-view.tsx`. No estaban en el encargo. Los leí, pero no los probé en pantalla.
- Migración verificada en la base local (`supabase_db_base`): la función aplicada es idéntica al archivo
  (mismo hash del cuerpo); `SECURITY DEFINER`, `search_path=''`, `private.is_admin()` primero; `anon` recibe
  `permission denied`, un `authenticated` que no es admin recibe `not_authorized`; rango de más de 62 días da
  `invalid_range`. Con filas temporales dentro de una transacción con rollback, `occupied`, `owedCents`,
  `departures`, `times` y los totales de `calendar_range` coinciden con la suma hecha a mano.
- Probado en el navegador contra `localhost:3100` (sesión ya abierta): cajón de la reserva y de "Nueva reserva"
  desde el día, en 1920 px y en 600 px.

## Estado de los hallazgos de la revisión anterior

| # | Hallazgo | Estado |
|---|---|---|
| 1 | Salidas con solo canceladas, inalcanzables | Resuelto. `departure-card.tsx:58-67` enlaza al panel. Leído en el código y en la respuesta de la RPC, no clickeado. |
| 2 | El cajón interceptaba el `router.replace` de la página completa | Resuelto por estructura: la intercepción vive en `dia/[fecha]/@drawer` y `calendario/[mes]/@drawer`. Desde el día abre el cajón (verificado). El cambio de día en la página completa no lo pude terminar de probar: el campo cambió a `DateField` en medio de la prueba. |
| 3 | `initialFocus={false}` | Resuelto y verificado: el foco entra al `H2` del título en los dos cajones y vuelve al enlace al cerrar. |
| 4 | `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.impeccable/questions/` | Siguen sin trackear y sin ignorar. Ningún archivo trackeado los referencia. Ver hallazgo 11. |
| 5 | Días de meses vecinos "sin reservas" | Resuelto en la grilla (`schedule.controller.ts:20-21`), pero el arreglo rompió la lista de celular: bloqueante 2. |
| 6 | Volver al día después de guardar | Resuelto: fuera de la agenda es página completa y va a `/dia/<día>`. |
| 7 | Conteos pedidos de más | Resuelto en parte: un solo pedido (`CalendarProvider`). Queda el hallazgo 7 de abajo. |
| 8 | Texto de plata y resta nueva | Resuelto. Las restas que quedan (`booking-detail-view.tsx:108`, `payment-list.tsx:77`) ya estaban en `HEAD`. |
| 9 | Panel de celular sin diálogo | Resuelto y verificado a 600 px: `role=dialog`, foco adentro. |
| 10 | Segundo campo de plata | Resuelto: `payment-form.tsx` usa `MoneyField`. |
| 11 | Código muerto | Resuelto: `PaymentStatusBadge`, `--font-display`, `--brand-plum`, `.font-display` y los comentarios viejos ya no están. |
| 12 | Nits | Sumas de personas: resueltas (vienen de la RPC). `aria-describedby` del grupo "Actividad": resuelto. Siguen: `occupied` contra `live` (hallazgo 6), `ActiveSwitch` (hallazgo 12), el error del grupo "Horario" sin ligar, y "Ahora" que no se actualiza sola. |

## Hallazgos

### 1. BLOCKER — `npm run build` falla: el deploy a Vercel no sale
`src/views/panel/selected-date.ts:12`

`useSearchParams()` se usa en el marco del panel (`NewBookingLink`, `MiniCalendar`, `WeekStrip`,
`CalendarProvider`, `AgendaOnly`) sin `Suspense`. Salida real del build:

```
⨯ useSearchParams() should be wrapped in a suspense boundary at page "/ajustes/actividades"
Export encountered an error on /(panel)/ajustes/actividades/page: /ajustes/actividades, exiting the build.
```

`useSearchParams` no existe en `HEAD`: lo introduce este cambio. Typecheck y lint no lo detectan.

Arreglo (elegir uno): (a) no leer `?fecha` en el marco: en la página completa de "Nueva reserva" el día elegido
queda en hoy, y `selected-date.ts` usa solo `useSelectedLayoutSegments()`; (b) envolver en `<Suspense>` las
piezas del marco que lo consumen. La (a) es la más chica. Después, correr `npm run build` antes de commitear.

### 2. BLOCKER — En celular, el mes lista días de otros meses como si fueran del mes
`src/views/calendar/month-view.tsx:64`

`getCalendar` ahora devuelve la grilla de 6 semanas, y `withBookings = days.filter((d) => d.bookings > 0)` no
filtra por mes. La lista de celular muestra solo día de la semana y número.

Escenario (reproducido con la RPC): en diciembre 2026, con 14 personas el 30 de noviembre y 14 el 2 de enero,
`calendar_range('2026-11-30','2027-01-03')` devuelve las dos fechas. Bajo el título "diciembre de 2026" la lista
arranca con "Lun 30" y termina con "Sáb 2", además del "Mié 2" verdadero. La oficina lee una reserva de enero
como del 2 de diciembre.

Arreglo: `days.filter((d) => d.bookings > 0 && d.date.startsWith(month))`.

### 3. BLOCKER — El árbol no está congelado y trae un carril que nadie pidió revisar
`src/views/shared/date-field.tsx`, `time-field.tsx`, `month-grid.tsx`, `src/components/ui/popover.tsx`,
`src/views/guides/until-form.tsx` y sus usos

Un selector de día y otro de hora propios reemplazan a `<input type="date">` y `<input type="time">` en reservas,
pagos, liquidación, temporadas y horarios. Llegaron durante la revisión, y `settlement-view.tsx` y
`until-form.tsx` siguieron cambiando después. No hay registro de la decisión en `docs/pipelines/`, `DESIGN.md`
ni `PRODUCT.md`.

Lo que vi leyendo (sin probar en pantalla):
- Son unas 250 líneas nuevas y un componente de shadcn más para algo que la plataforma ya da. Si lo pidió
  Tomás, que quede escrito en el pipeline; si no, sobra.
- `time-field.tsx:8`: minutos de a 5. Una salida suelta a las 12:17 ya no se puede cargar.
- `MonthGrid` compartido entre el mini calendario y el selector está bien: no hay dos grillas.
- `pay-guide-dialog.tsx` suma un campo "Nota": el esquema y el modelo ya lo tenían.

Arreglo: terminar el carril, congelar el árbol, correr typecheck, lint y build, y pedir la revisión sobre ese
estado.

### 4. MINOR — El filtro de actividades se muestra en el mes pero no filtra nada
`src/views/panel/activity-filter.tsx:66-68`, `src/views/calendar/month-view.tsx`

`AgendaOnly` muestra el filtro en `/calendario/*`, pero `ActivityGate` solo se usa en `day-view.tsx`.
Destildar "Rafting" en el mes no cambia nada. Arreglo: mostrarlo solo en el día (`onDayPage`), o envolver cada
línea de `ActivityLines` en `ActivityGate`.

### 5. MINOR — `/calendario` puede quedar clavado en el mes del build
`src/app/(panel)/(agenda)/calendario/page.tsx:4-6`

Redirige con `todayInArgentina()` sin `await connection()`. `src/app/page.tsx` explica que sin eso Next
prerenderiza la redirección con la fecha del build. No lo pude confirmar: el build falla antes de listar las
rutas. Además nadie enlaza a `/calendario` (el control Día / Mes va a `/calendario/<mes>`). Arreglo: borrar la
página, o agregarle `connection()`.

### 6. MINOR — "Personas" cuenta a los que no se presentaron y "reservas" no
`supabase/migrations/20261202131355_day_owed.sql:2,16-17`, `src/views/day/departure-card.tsx:15,38`,
`src/models/types.ts:131`

`occupied`, `departures`, `times` y `calendar_range.bookings` usan `occupies`, que incluye `no_show`. El
comentario de la migración y el de `types.ts` dicen que no. Verificado: con una reserva `no_show` de 4 y una
pendiente de 5, la salida da `occupied: 9`; la tarjeta dice "9 de 10 personas" y "1 reserva", y el calendario
cuenta 2. Arreglo: corregir los comentarios y decidir un solo criterio para lo que se muestra.

### 7. MINOR — Los conteos se piden en celular en pantallas que no los dibujan
`src/views/panel/booking-counts.tsx:31-37`

En celular el mini calendario está oculto y la tira solo sale en el día, pero `CalendarProvider` llama a la
Server Action en cada cambio de ruta (Guías, Ajustes). Arreglo: no pedir cuando no se va a dibujar.

### 8. MINOR — El cajón de una reserva no avisa que está cargando
`src/app/(panel)/(agenda)/dia/[fecha]/@drawer/`

El carril no tiene `loading.tsx`. Con conexión lenta, tocar una reserva no muestra nada hasta que llega la
respuesta. No medido. Arreglo: un `loading.tsx` en el carril, o estado pendiente en la fila.

### 9. MINOR — Dos diálogos hermanos en pantalla angosta
`src/views/day/panel-frame.tsx:34`, `src/views/bookings/booking-drawer.tsx:15`

Por debajo de 1024 px el panel de la salida y el cajón de la reserva son dos `Sheet` abiertos a la vez, sin
anidar. Clic adentro del cajón no cierra nada (verificado). Con Escape terminé en `/dia/<fecha>` con los dos
cerrados, pero mi prueba mandó la tecla dos veces: no sé si un solo Escape cierra ambos. Probarlo a mano en un
iPad con teclado.

### 10. MINOR — Orquestación en `src/app`
`src/app/(panel)/reservas/[id]/booking-props.ts`, `src/app/(panel)/reservas/nueva/new-booking-props.ts`

Verifican el rol y combinan dos controllers: eso es un caso de uso, y el contrato lo pone en
`src/controllers/`. La reutilización entre página y cajón está bien; el lugar no.

### 11. MINOR — `node_modules` está instalado con pnpm y el lockfile del repo es de npm
Raíz del repo

La traza del build resuelve `node_modules/.pnpm/next@16.4.6…`. Typecheck, lint y build corren sobre el árbol
que resolvió pnpm; Vercel instala con `package-lock.json`. `pnpm-lock.yaml`, `pnpm-workspace.yaml` y
`.impeccable/questions/` no están en `.gitignore`: un `git add -A` se los lleva. Arreglo: commitear con rutas
explícitas o ignorarlos, y reinstalar con `npm ci` antes del build final.

### 12. NIT
- `src/views/shared/active-switch.tsx:46,58`: "Activa: Juan" para guías y usuarios; apagado, el texto visible
  dice "Inactiva" y el nombre accesible "Activa".
- El título de la pestaña con el cajón abierto pasa de "Día · Base Cacheuta" a "Base Cacheuta". Sin datos
  personales; solo pierde la sección.
- `src/views/bookings/new-booking-form.tsx` (grupo "Horario"): el error sigue sin `aria-describedby`.
- `n === 1 ? "persona" : "personas"` está escrito en cinco vistas; `month-view.tsx:12` ya tiene `people()`.
- `src/app/globals.css:162-167`: seis líneas en blanco donde estaba el CSS borrado.
- `06-redesign-lane-a.md` dice que el encabezado usa `usePathname` y lista `PaymentStatusBadge`: ya no.

## Blockers

1. `src/views/panel/selected-date.ts:12` — `useSearchParams()` sin `Suspense` rompe `npm run build`.
2. `src/views/calendar/month-view.tsx:64` — la lista de celular del mes incluye días de meses vecinos.
3. Árbol en movimiento con el carril de `DateField` / `TimeField` sin revisar ni decisión registrada.

## Lo que está bien

- Migración: sumas en la base, permisos conservados, higiene de `SECURITY DEFINER` intacta, tipos al día.
- Capas: ningún `page.tsx` ni `layout.tsx` importa `@supabase/*`; ninguna vista importa un modelo; sin
  `console`; sin tests; sin dependencias nuevas en `package.json`.
- Datos personales: la URL del cajón es `/reservas/<id>`, el panel usa `?salida=<id>`, los títulos son
  genéricos.
- Rol: página y cajón pasan por `requireRole("admin")`; `getMonthBookingCounts` devuelve `{}` para otro rol.
- Plata: ninguna resta ni suma nueva de centavos en vistas; el anulado tacha solo el monto y conserva motivo y
  autor.
- El campo de comprobante es accesible: el input real sigue enfocable y el anillo lo dibuja la etiqueta.
- Los cajones abren solo desde la agenda, mueven el foco al título y lo devuelven al cerrar.

## Efectos de esta revisión

- `npm run build` reemplazó la salida de producción de `.next/` (ignorada por git). El servidor de desarrollo
  siguió respondiendo.
- Las inserciones de prueba se revirtieron (5 reservas, 4 salidas y 10 pagos, como antes), pero las secuencias
  de `bookings` y `departures` avanzaron: los próximos ids saltan algunos números.
- Achiqué la ventana de Chrome a 600 px para la prueba y la devolví a 1924 × 886.
