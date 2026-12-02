# Rediseño, carril B: reserva, cobrar y nueva reserva

Hecho sobre el mundo del carril A (`surface`, `bg-chrome`, `border-line`, `text-ink`, `text-danger`, `text-ok`; `Owed`, `HolderAvatar`, `ActivityPill`, `ActivityIcon`, `activityTone`, `Money`, `FormField`, `TextField`, `ConfirmDialog`, `useActionForm`). Sin `glass` en `views/bookings` ni `views/payments`.

## Reserva (`/reservas/[id]`) = conversación sobre una reserva
- `booking-detail-view.tsx`: columna de 2xl. Volver a la salida (`/dia/<fecha>?salida=<departureId>`), avatar + nombre + teléfono, actividad y estado, fecha/hora, personas × precio y adicionales, mail y notas.
- **Tarjeta de plata primero**: Total y Pagado chicos; **"Falta $ X" en 5xl rojo**; "Seña cubierta" / "Faltan $ Y para la seña"; un solo botón **"Cobrar $ X"**. Sin saldo: "Todo cobrado" con tilde, sin botón. Cancelada: sin "Falta" ni botón, con el aviso de que la seña no se devuelve. Si cobrado distinto de cubierto, una línea dice cuánto fue descuento.
- Pagos como línea de tiempo (`payment-list.tsx`): ícono del medio, medio y cuenta, monto cobrado a la derecha, fecha y quién lo cargó, descuento y lo que cubre, "Ver comprobante" y "Anular pago" (texto rojo, sin relleno). Anulado: tachado, píldora "Anulado", motivo y quién lo anuló. Misma lógica de anular y de URL firmada.
- Estado al final (`booking-actions.tsx`): botones planos con palabras (Confirmar, Marcar realizada, No se presentó, Deshacer, Reactivar). **Cancelar reserva va aislado** debajo de una línea, con el texto de que la seña queda. Se descartó el menú desplegable: para gente de más de 50 un menú esconde las acciones.

## Cobrar (`payments/collect-payment.tsx` + `payment-form.tsx`)
- Panel lateral en escritorio (`Sheet` derecha, 28rem) y desde abajo en celular (`useSyncExternalStore` sobre `matchMedia`, para elegir el lado). El formulario se monta recién al abrir: siempre arranca con el saldo vigente. Se sacó el remontaje por `key`.
- Monto grande precargado con el saldo (`moneyInputText`); "¿Cómo pagó?" con tres opciones grandes con ícono (`method-icons.ts`, también lo usa la lista); en celular van en columna para que "Transferencia" no se corte. Con una sola cuenta activa se preselecciona. Cuenta solo si es transferencia o tarjeta. Comprobante opcional.
- Descuento plegado: "Agregar descuento" abre el porcentaje (foco directo) y la línea en vivo "Descuento $ X · A cobrar $ Y"; "Quitar descuento" lo limpia. Día del pago y notas plegados en "Cambiar el día o agregar notas" (se abre solo si hay error ahí).
- Botón único "Registrar pago de $ Y". Intacto: `paymentSchema`, campos del `FormData`, chequeo local contra el saldo antes de subir el comprobante (error debajo del monto), `discountCents` como única aritmética, `fieldErrors` del servidor.

## Nueva reserva (un formulario, dos anfitriones)
- `new-booking-form.tsx`: Cuándo (actividad como botones de color con pictograma, día con su nombre largo, horarios como botones grandes con "quedan N"), Quiénes (nombre, teléfono, mail, personas con lugares libres), Adicionales (lista plana + notas). Resumen fijo al pie: "Rafting · 14:30 · 3 personas", Total, Seña (30%) y "Guardar reserva". Aviso de cupo excedido con `ConfirmDialog`, igual que antes.
- **Cajón en escritorio**: ruta interceptada `src/app/(panel)/@drawer/(.)reservas/nueva/page.tsx` → `views/bookings/new-booking-drawer.tsx` (`Sheet` derecha de 35rem; pantalla completa en celular). La página `/reservas/nueva` queda para carga directa/recarga (`new-booking-view.tsx`). Los dos leen lo mismo desde `reservas/nueva/new-booking-props.ts`. Cerrar = `router.back()`.
- **Al guardar**: toast "Reserva guardada" con acción "Ver reserva" (`/reservas/<id>`). `createBooking` devuelve solo `{ id }`, no la `departureId`, así que no se puede abrir `?salida=`; si se quiere, el backend tiene que devolverla. Se vuelve al día: con `router.back()` si la reserva es del mismo día desde el que se abrió el cajón, y con `router.replace('/dia/<fecha>')` si es de otro. La acción ya llama `refresh()`.
- **Trampa de Next encontrada**: navegar a la URL de la página que ya está debajo del cajón es un no-op y el carril conserva el último contenido, por eso el `back()`. Además el cajón se abre solo mientras `usePathname() === "/reservas/nueva"`. Se probó un `@drawer/[...catchAll]/page.tsx` y **rompe el ruteo** (todas las rutas, incluso `/ingresar`, daban 404): no usar.
- El cajón no enfoca automáticamente la primera actividad (`initialFocus={false}`): el anillo de foco parecía una selección.

## Verificado en el navegador (localhost:3100)
Reserva #8 (escritorio e iframe de 390), cobrar con transferencia + comprobante PNG + descuento 10% (`Descuento $ 10.000 · A cobrar $ 90.000`, saldo y "Se cobraron…" correctos), monto de más con error debajo del monto, anular pago con motivo vacío (error) y con motivo, crear reservas desde el cajón, cupo excedido dentro del cajón, cancelar y reabrir el cajón. Datos de prueba: pagos anulados (no se pueden borrar) y tres reservas de "Cliente Prueba Lane B" canceladas (#15, #16, #18), sin pagos.
Capturas en `.impeccable/review/`: `booking-desktop`, `booking-mobile`, `cobrar-desktop`, `cobrar-mobile`, `nueva-desktop`, `nueva-mobile`. Las de celular salen de iframes de 390 px porque la ventana compartida del navegador no baja de ~500 px y otros carriles la redimensionan.

## Pendientes
- `departureId` en la respuesta de `createBooking` para abrir el panel de la salida tras guardar.
- En celular el botón "Cobrar" queda justo debajo del primer pantallazo (el "Falta" sí se ve).

## Correcciones de la revisión (03-review-redesign.md)
1. **Foco del cajón** (`new-booking-drawer.tsx`): `initialFocus` apunta al título (`tabIndex={-1}`, `outline-none`) en vez de `false`. Verificado: al abrir el foco queda en el H2 dentro del diálogo (`role=dialog`), y Escape cierra y devuelve el foco al enlace "Nueva reserva".
2. **Línea de descuento** (`booking-detail-view.tsx`): ahora "Cubierto $ X · Cobrado $ Y (con descuentos)" con `coveredCents` y `collectedCents` tal cual; se sacó la resta en TS y el `formatMoney` que quedó sin uso.
3. **Monto de Cobrar** (`payment-form.tsx`): usa `MoneyField` compartido, solo con `className` (alto, tamaño de letra y `pl-9`); no se tocó el componente compartido. El "$" del prefijo queda en tamaño de texto normal.
4. **Actividad en nueva reserva**: el grupo lleva `aria-describedby="activity-error"` cuando hay error, ligado al `FieldError` con ese id.
Typecheck y lint limpios; revisado en el navegador el panel Cobrar (monto grande, tres medios, descuento plegado).

## Finish-review fixes (lane B, frontend)

- **Calendario del mes** (`src/views/calendar/month-view.tsx`): el número de cada actividad ahora lleva unidad en el texto, "30 pers." en la grilla de escritorio y "30 personas" / "1 persona" en la lista del celular (prop `long` de `ActivityLines`, helper `people()` también para el `aria-label` del día). Se sacó el `title` porque repetía lo mismo. El chip de escritorio hace wrap: el nombre se lee completo y la cantidad pasa a la segunda línea cuando no entra (antes quedaba "Raf…").
- **Comprobante** (`src/views/payments/payment-form.tsx`): el `<input type="file">` nativo pasó a un `<label>` con `buttonVariants({ variant: "outline" })` y clip de adjunto. El input real queda `sr-only` dentro del label (enfocable con Tab, anillo de foco en el botón vía `has-focus-visible`). Elegido el archivo, el botón dice "Cambiar comprobante" y debajo se ve el nombre. `accept`, validación Zod, `trigger("receipt")`, `aria-describedby`/`aria-invalid` (vienen de `FormField`) y el `Controller` quedan igual. Era el único file input del repo, así que no hay primitiva compartida. No hay "Quitar archivo": el input nativo tampoco lo tenía.
- **Pagos anulados** (`src/views/payments/payment-list.tsx`, `src/views/guides/settlement-view.tsx`): solo el monto va tachado; el resto de la fila en gris (`text-muted-foreground`); el chip "Anulado" pasa a `danger` en ambos y el motivo queda en color de texto normal. Se ajustaron los textos que decían "tachado" (toast y diálogo de anular pago).
- Verificado: typecheck y lint; capturas `mes-*`, `cobrar-*`, `liquidacion-desktop` en `.impeccable/review/final/`; foco por teclado y nombre del archivo elegido con un navegador headless (sin enviar pagos).

## Selectores de fecha y hora propios (lane B)

El `<input type="date">` y el `<input type="time">` abrían los popups del navegador (lista azul, a.m./p.m.). Se reemplazaron todos por dos primitivas en `src/views/shared/`.

- **`date-field.tsx` (`DateField`)**: botón con el alto/borde/radio de los inputs, el día en palabras ("martes, 2 de diciembre") y ícono de calendario; abre un popover con la grilla del mes. API controlada (`value` "YYYY-MM-DD", `onChange`), `min`/`max`, `error`, `hint`. Con `name` agrega un `<input type="hidden">` para formularios GET. Teclado: flechas mueven de a día/semana (un solo tab stop), Enter elige, Escape cierra y el foco vuelve al botón. Nombre accesible `"<etiqueta>: <día>"`. Las flechas de mes se deshabilitan cuando todo el mes queda fuera de `min`/`max`.
- **`month-grid.tsx` (`MonthGrid`)**: encabezado de mes con flechas, iniciales lunes primero y grilla. Lo usan `panel/mini-calendar.tsx` (cada día sigue siendo un `Link`, con sus números de reservas vía `badge`) y `DateField` (cada día es un botón). El aspecto del calendario del marco no cambió. Flechas con `disabled:opacity-40`.
- **`time-field.tsx` (`TimeField`)**: dos `Select` ("Hora" 00-23 y "Minutos" de a 5), 24 h. Emite "HH:MM", o "" sin elegir. Los minutos quedan deshabilitados hasta elegir la hora; al elegir la hora quedan en 00. Si el valor guardado tiene minutos fuera de los de a 5 (12:17) se suma como opción, así que se muestra y se conserva.
- **`src/components/ui/popover.tsx`**: agregado con `npx shadcn@latest add popover` (base-nova); solo se subió `text-sm` a `text-base`.
- **Un solo estilo de integración**: `Controller` de react-hook-form en cada formulario. Los esquemas Zod no se tocaron (`calendarDate`, `pastOrTodayDate`, `clockTime`); "14:30" y "13:15" pasan tal cual.
- Reemplazados: `new-booking-form.tsx` (día, que sigue llamando a `changeDate` para recargar los horarios, y hora de "Otro horario"; se sacó el `hint` con el día largo porque el botón ya lo muestra), `payment-form.tsx` (max hoy), `season-dialog.tsx`, `slot-dialog.tsx`, `pay-guide-dialog.tsx` (max hoy). La liquidación pasó a `guides/until-form.tsx` (cliente, nuevo) porque `DateField` necesita estado; manda `hasta=YYYY-MM-DD` por el input oculto. `TextField` queda: lo usan otros campos.
- Agregado a la revisión: el grupo "Horario" de nueva reserva lleva `aria-describedby="time-error"` cuando el error se muestra suelto (con "Otro horario" el error lo liga `TimeField`).

### Verificado (Chromium headless, :3100, 1440x900 y 390x844, sin guardar nada)
Cajón de nueva reserva: elegir el 10 de dic recarga horarios (`?fecha=2026-12-10`), "Otro horario" con 13:15 queda en los dos selectores. Pagos: día máx hoy, mañana deshabilitado y flecha "mes siguiente" deshabilitada. Temporada: popover dentro del diálogo, elige el 20 de dic. Horario de temporada: selectores vacíos, minutos deshabilitados. Liquidación: elegir 30 de nov y "Ver" lleva a `/guias/liquidacion?hasta=2026-11-30`. Teclado: Enter abre con el foco en el día, flechas mueven, Escape cierra y el foco vuelve al botón sin cerrar el cajón, Enter elige y cierra. En celular el popover queda dentro de la pantalla (x 21-357 de 390). Sin errores de consola. Capturas en el scratchpad (`.../scratchpad/dt/`), nada nuevo en `.impeccable/review/final/`.
- `npm run typecheck` y `npm run lint` limpios.
- **`npm run build` falla** y no es de estos cambios: `Invariant: Could not resolve param value for segment: mes` al prerenderizar `/calendario/[mes]/@drawer/(...)reservas/nueva` (ruta interceptada del calendario, de otro carril).

### Pendientes
- La fecha "Termina" de una temporada no usa la de "Empieza" como `min` (el esquema ya valida que no sea anterior).

## Bloques de bencho.dev: pila de avisos y contador de cantidad

Fuente leída en el repo público que enlaza bencho.dev (`blocks/toast-stack` y `blocks/rolling-counter`, MIT). Los dos usan `framer-motion` o un bucle de `requestAnimationFrame` propio y tokens que no existen acá: no se copiaron, se reprodujo el efecto con CSS y lo que ya hay. Sin dependencias nuevas.

**Avisos (sonner 2.0.8).** `src/components/ui/sonner.tsx` y bloque al final de `src/app/globals.css`.
- Sonner ya apila y abre al apuntar. Se le configuró `visibleToasts=3`, `gap=10` (lista abierta), `duration=6000`, radio `--radius-3xl` (20px), ancho 24rem, `mobileOffset` para quedar sobre el menú inferior del celular.
- Cerrada, la pila asoma 14px: sonner usa un solo `--gap` para eso y para la lista abierta, así que el "peek" se pisa en CSS (`--toast-peek`, `--lift-amount` con `data-expanded=false`).
- Los de atrás van en `--chrome`, el de adelante en blanco; borde y sombra de `surface`. Íconos por tipo con `--ok/--danger/--warn/--info`. Texto de 16px, botón de acción de 44px en el color primario.
- Resorte: `--ease-spring` (`cubic-bezier(0.25, 1.12, 0.4, 1)`, nuevo en `:root`) en transform y height. `prefers-reduced-motion` ya lo apaga el CSS de sonner.
- El CSS va sin capa y con `.toaster` adelante porque sonner inyecta el suyo sin capa y le ganaría a las utilidades de Tailwind. Se sacó la clase muerta `cn-toast`. Ningún `toast()` de la app cambió.
- Sin botón de cerrar de sonner (20px, no llega a 44): se cierran solos o deslizando.

**Contador de cantidad.** `src/views/shared/quantity-stepper.tsx` (+ keyframes `roll-in`/`roll-out` en `globals.css`).
- − y + de 44px; los dígitos ruedan en el sentido del cambio, uno tras otro (escalonado 45ms), con CSS; sin rodar si hay reduced-motion.
- El `<input>` real va transparente encima de los dígitos: se puede escribir (solo dígitos, tope `max`), ↑/↓ suman y restan, nombre, `aria-invalid` y `aria-describedby` vienen de `FormField`. `role="spinbutton"` con `aria-valuenow/min/max`; los dígitos animados son `aria-hidden`.
- Recibe y devuelve texto (`value: string`) para encajar con RHF y con `wholeNumber` del esquema. Se usa con `Controller` + `FormField`.
- Botones con `aria-disabled` y no `disabled` en el tope, para no perder el foco del teclado.
- Convertidos: cantidad de personas y "Para cuántas personas" de cada adicional (`new-booking-form.tsx`), cupo por salida (`activity-dialog.tsx`), bajadas del conteo diario (`add-count-form.tsx`, `max=50` del esquema).
- No convertidos: edición de bajadas en `count-row.tsx` (renglón angosto con Guardar/Cancelar al lado), monto del pago y de egresos (son plata, no cantidad).

**Verificado.** typecheck, lint y build pasan. En el navegador (1440x900 y un iframe de 390 de ancho, la ventana no baja de 500): en el panel "Nueva reserva", +, escribir 30 (total $840.000 con rafting), flechas, letras filtradas, error "Ingresá cuántas personas van…" con `aria-invalid` y `aria-describedby`, botones de 44x44, nada guardado. Pila de tres avisos disparada con `toast()` desde la consola con un gancho temporal (ya sacado): cerrada asoma la pila, al apuntar queda en lista con 10px entre avisos; en 390 entra y queda sobre el menú de abajo. Conteo diario y diálogo de actividad se vieron bien.

**Sin verificar / límites.** El stepper de adicionales no se vio en el navegador (mismo componente). Mantener apretado el botón no repite. Escribir 4 dígitos descarta el último (5000 queda 500). Un dígito nuevo (9 a 10) aparece sin rodar.
