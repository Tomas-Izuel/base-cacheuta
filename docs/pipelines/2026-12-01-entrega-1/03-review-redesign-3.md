# 03 — Tercera revisión del rediseño ("La agenda del día")

**Veredicto: APPROVED**

Revisado el 2026-12-02 sobre el árbol sin commitear (contra `de4a4cc`). Sin bloqueantes. Quedan cinco
hallazgos menores que no frenan el commit.

## Resumen

- 60 archivos modificados (+2615 / −2216), 2 borrados, unos 45 nuevos y la migración `20261202131355_day_owed.sql`.
- `npm run typecheck`, `npm run lint` y `npm run build`: pasan los tres. Los corrí dos veces; la segunda después
  de la última edición del árbol (`new-booking-form.tsx`, 11:39:16).
- `package.json` y `package-lock.json` sin cambios. `node_modules` ya es un árbol de npm (no hay `.pnpm`).
- El árbol cambió una vez durante la revisión (11:38 y 11:39): el aviso de cupo en `form-alert.tsx` y
  `new-booking-form.tsx`. El coordinador lo avisó y está incluido en esta revisión.
- Probado en el navegador en `/reservas/nueva` a 1920 px: selector de día, selector de hora, contador y aviso de
  cupo. No guardé datos: el único envío fue con el formulario vacío, que corta la validación del cliente.

## Estado de los bloqueantes anteriores

| # | Bloqueante | Estado |
|---|---|---|
| 1 | `npm run build` fallaba por `useSearchParams` | Resuelto. `selected-date.ts` usa solo `useSelectedLayoutSegments`; el build lista las 23 rutas. Los tres cajones interceptados llevan `dynamic = "force-dynamic"` con el motivo comentado. |
| 2 | La lista de celular del mes incluía días vecinos | Resuelto: `month-view.tsx:58` filtra con `d.date.startsWith(month)`. |
| 3 | Árbol en movimiento y carril de fecha y hora sin revisar | Resuelto. El carril está terminado, revisado y probado; el pedido del usuario queda citado en el encargo. |

Menores anteriores, verificados: `ActiveSwitch` ("Estado de …"), filtro solo en el día (`onDayPage`),
`connection()` en `/calendario`, líneas en blanco de `globals.css`, `aria-describedby` del grupo "Horario",
`TimeField` conserva minutos fuera de paso.

## Lo probado en pantalla

- **`DateField`**: el disparador es `type="button"`, mide 44 px, texto de 16 px, y lleva `aria-haspopup="dialog"`.
  Enter abre y el foco entra al día elegido. Con flecha derecha y cinco flechas abajo pasó del 2 de diciembre al
  7 de enero de 2027, cambiando de mes con el foco en el día. Un solo tab stop en la grilla. Escape cierra y
  devuelve el foco al disparador. Celdas de 44,5 × 44 px.
- **`TimeField`**: dos `combobox` de 44 px ("Hora", "Minutos"), los dos con `aria-invalid` y `aria-describedby`
  al error "Elegí la hora."; minutos deshabilitado hasta elegir la hora.
- **`QuantityStepper`**: `role="spinbutton"` con etiqueta "Cantidad de personas", botones de 44 px. Escribí 12,
  flecha arriba dos veces y abajo una: valor 13. Con 0 y enviar: `aria-invalid="true"`, borde rojo y el mensaje
  del esquema ("Ingresá cuántas personas van, de 1 en adelante.") ligado por `aria-describedby`.
- **Aviso de cupo**: con 30 personas en una salida de 24 aparece "Te pasás del cupo por 6 personas" debajo del
  contador, con borde de aviso.

## Hallazgos (ninguno bloquea)

### 1. MINOR — El chip del pie corta el número
`src/views/bookings/new-booking-form.tsx:484-492`

El chip "Se pasa del cupo por N" está dentro del `span` con `truncate`. Con "Rafting · 12:00 · 30 personas" a
1920 px se lee "Se pasa del cupo p…": se pierde justo la cifra. Arreglo: sacar el chip del `span` truncado
(hermano, con `shrink-0`), o dejar que esa línea haga `flex-wrap`.

### 2. MINOR — El grupo "Actividad" apunta a un id que no existe
`src/views/bookings/new-booking-form.tsx:186,236-238`

`aria-describedby="activity-error"`, pero el `FieldError` no tiene `id`. Verificado en el DOM: el mensaje
"Elegí la actividad." se ve, y `document.getElementById("activity-error")` es nulo. Un lector de pantalla no lo
asocia. Arreglo: `id="activity-error"` en ese `FieldError`, igual que `time-error`.

### 3. MINOR — Archivos que no deben entrar al commit siguen sin ignorar
Raíz del repo

`pnpm-lock.yaml`, `pnpm-workspace.yaml` y `.impeccable/questions/` están sin trackear y fuera de `.gitignore`.
`transcript.md`, `notas.md` y `.env.local` sí están ignorados. Arreglo: commitear con rutas explícitas (nunca
`git add -A`), o borrar los dos archivos de pnpm y sumar `/.impeccable/questions/` al `.gitignore`.

### 4. MINOR — `DESIGN.md` no nombra los componentes nuevos
`DESIGN.md`

Regenerado, pero no menciona el contador, el selector de día y hora ni la pila de avisos (sí el mini calendario).
`docs/referencias-ui.md` cubre el origen de dos de ellos. Arreglo: tres renglones en la sección de componentes.

### 5. NIT
- `src/components/ui/popover.tsx` (uso en `date-field.tsx:101`): el popover es `role="dialog"` sin nombre
  accesible. Alcanza con `aria-label={label}` en `PopoverContent`.
- `src/views/shared/month-grid.tsx:41`: el mes es un `h2` también dentro del selector, en medio de un formulario.
- `src/views/shared/date-field.tsx:11`: sin Inicio, Fin ni RePág / AvPág; las flechas alcanzan.
- `src/views/shared/active-switch.tsx:46`: el nombre accesible ("Estado de X") no contiene el texto visible
  ("Activa"); afecta al control por voz, no al lector.
- `src/views/shared/form-alert.tsx:13`: el `role="status"` se monta junto con su contenido; algunos lectores no
  anuncian una región que nace ya llena.
- `src/views/shared/quantity-stepper.tsx:17`: el dígito saliente queda en el DOM con opacidad 0 después de la
  animación. Está dentro de `aria-hidden`; solo es un nodo de más.

## Blockers

Ninguno.

## Lo que está bien

- **DRY**: una sola grilla. `MonthGrid` la comparten `mini-calendar.tsx` (enlaces) y `DateField` (botones), sobre
  `monthGrid()` de `src/lib/calendar-grid.ts`.
- **Errores en el input**: contador, selector de día y selector de hora pasan por `FormField`, así que heredan
  etiqueta, `aria-invalid` y `aria-describedby` sin código propio.
- **Capas**: ningún `page.tsx` ni `layout.tsx` importa `@supabase/*`; las vistas no hacen fetch; sin `console`
  nuevo; sin tests; sin dependencias nuevas (`popover` sale de `@base-ui/react`, ya instalado).
- **Datos personales**: `UntilForm` manda solo la fecha por GET; los títulos son genéricos; los teléfonos de
  `.impeccable/comps/` son inventados (555).
- **Avisos**: los estilos de sonner van sin capa y con `.toaster` adelante, con el motivo comentado; botón de
  acción de 44 px y texto de 16 px; el movimiento respeta `prefers-reduced-motion`, igual que el contador.
- **Aviso de cupo**: la cuenta de `overBy` es solo presentación; el servidor sigue decidiendo y pidiendo confirmar.

## Lo que no verifiqué

- Ancho de celular: la ventana no se achicó (siguió en 1920 px). La revisión anterior probó los cajones a 600 px;
  el selector de día y el contador no los vi en un teléfono. Por cuenta, a 320 px las celdas del selector quedan
  en unos 39 px de ancho.
- La pila de avisos en pantalla: dispararla exige guardar datos. Revisé la configuración y el CSS.
- El contador en `activity-dialog.tsx` y `add-count-form.tsx`, y `DateField` en pagos, temporadas y liquidación:
  leídos, no clickeados. Usan el mismo componente y el mismo `FormField`.
- La migración: sin cambios de fondo desde la revisión anterior (solo el comentario); no la volví a ejecutar.

## Efectos de esta revisión

- `npm run build` corrió dos veces y reemplazó la salida de producción de `.next/`. El servidor de desarrollo
  siguió respondiendo.
- Abrí y cerré una pestaña propia en Chrome. Redimensioné la ventana a 390 px (no tuvo efecto visible) y la
  devolví a 1924 × 886.
