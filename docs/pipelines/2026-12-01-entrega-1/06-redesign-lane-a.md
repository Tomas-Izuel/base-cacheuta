# Rediseño, carril A: marco, agenda del día y primitivas

Mundo: "La agenda del día" (contrato en `.impeccable/surfaces/src-app-panel-dia-fecha-page-tsx.md`). Reemplaza el Liquid Glass.

## Qué cambió
- `globals.css`: tokens nuevos. Sin vidrio, sin mesh, sin grano. `bg-chrome` (#F4F5F7, panel izquierdo y rellenos suaves), `text-ink`/`bg-ink` (#1F2328, selección y "ahora"), `border-line` (#ECEDEF, líneas de hora), `--primary` naranja #C4470F (solo acción principal), `--danger` #B42318 (debe), `--ok` #17653A (cobrado), `--ring` = tinta. Radio base 0.625rem. Los nombres de shadcn siguen vivos.
- Utilidad `surface` (blanco, borde 1px, sombra suave). `glass` y `glass-flat` quedan como **alias de `surface`** solo para que bookings, ajustes, guías, usuarios y auth sigan legibles; cada carril los reemplaza por `surface` y al final se borran de `globals.css`.
- `components/ui`: botón plano (sin brillo), badge en píldora, inputs/select/textarea blancos, dialog/alert-dialog/sheet/card sobre `surface` con velo de tinta sin blur. APIs intactas.
- Marco (`views/panel/app-shell.tsx`): escritorio con panel izquierdo (logo, Nueva reserva, mini calendario, actividades con casilla, Hoy/Guías/Ajustes, sesión). Celular: barra con Nueva reserva, tira de la semana y menú de abajo (Hoy, Guías, Ajustes, **Salir** como cuarto ítem: la sesión no tenía otro lugar en celular). "Calendario" salió del menú; lo reemplaza el control Día/Mes.
- Agenda (`views/day/`): `day-view.tsx` (encabezado, grilla de horas, línea y pastilla de "ahora", vacío), `departure-card.tsx`, `departure-panel.tsx`.
- Panel de la salida: `/dia/<fecha>?salida=<departureId>` renderizado en el servidor; columna a la derecha en escritorio, pantalla completa en celular. Sin nombres ni teléfonos en URL ni títulos.
- Filtro por actividad: contexto chico en el marco (`activity-filter.tsx`); `ActivityGate` esconde tarjetas (y la fila entera si todas están destildadas). Las tarjetas siguen renderizadas por el servidor.
- Insignias de cantidad de reservas por día en el mini calendario y en la tira de la semana (`booking-counts.tsx`): salen de `getCalendar` vía la action nueva `src/controllers/schedule.actions.ts` (`getMonthBookingCounts`), pedida al cambiar de mes o de pantalla. Cero se oculta; el nombre del botón dice "martes, 1 de diciembre, 1 reserva".
- `loading.tsx`/`panel-loading.tsx`: esqueleto con la forma de la agenda.
- `src/lib/calendar-grid.ts`: `weekDates` y `monthGrid` (lunes primero). El calendario mensual (`/calendario/<mes>`) los puede reusar.

## Decisiones
- "Ya salió": el pastel se aclara pero la tinta no. Bajar la opacidad no llegaba a AA (3,8 a 4,2:1).
- Cada actividad tiene pastel (`bg`), tinta del mismo tono (`fg`, 6:1 o más sobre su pastel) y `dot` sólido. Pictograma por palabra del nombre (Waves, Trees, Footprints, Mountain, Compass de reserva; lucide no tiene caballo).
- Salida sin reservas: tarjeta con pastel aclarado y "Agregar reserva" (mismos parámetros de siempre: fecha, hora, actividad). Sin dibujo punteado.
- "Ahora" se calcula al pedir la página; no se refresca solo.
- La action de conteos traga errores (devuelve `{}`): es decorativa y la ven también roles sin agenda.

## Primitivas y tokens que usan los próximos carriles
`surface`, `bg-chrome`, `border-line`, `text-ink`/`bg-ink`, `text-danger`/`text-ok`; en `views/shared/`: `Owed` (Debe $ X / Pagado con tilde), `ActivityTag` (píldora blanca con pictograma), `ActivityIcon`, `ActivityPill`, `activityTone` (`bg`, `fg`, `dot`), `HolderAvatar`, `AvatarStack`, `EmptyState` (chrome, punteado), `Money`, `BookingStatusBadge`/`PaymentStatusBadge`, `PageHeader`, `PageContainer`, `ConfirmDialog`, `FormField`.

## Pendientes
- `/calendario/<mes>` (el botón "Mes" puede dar 404 hasta que exista).
- Reemplazar `glass`/`glass-flat` en los demás views y borrar los alias.
- Filtro por actividad no existe en celular (el panel izquierdo es de escritorio).
- Con el panel de la salida abierto y la ventana angosta (menos de unos 1300 px) quedan dos tarjetas por fila; hay un solo ítem de menú extra (Salir) en la barra de abajo.
- `pnpm-lock.yaml` y `pnpm-workspace.yaml` ya estaban sin seguimiento antes de empezar; no los creó este carril. El repo usa npm.
- Capturas: `.impeccable/review/{desktop,desktop-panel,mobile,mobile-panel}.png`.

## Segunda vuelta (decisiones del usuario)
- **Grilla invertida:** una columna por horario (12:00 | 14:30 | 17:00), fluida e igual, con las actividades apiladas adentro; sin columna de horas a la izquierda. Encabezado "14:30 · 30 personas". Con el panel abierto las columnas se achican hasta 13rem y recién ahí se desliza; nunca pasan a dos por fila. En celular: una sección por horario, apiladas (sin deslizar a los costados: lo que no se ve no se busca).
- **"Ahora":** pastilla negra "Ahora 10:31" y línea fina en el borde entre los horarios que salieron y los que faltan; los que salieron dicen "Ya salió" y su pastel se aclara.
- **Sin reservas vigentes = deshabilitada:** celda gris, plana, con borde punteado, ícono y nombre grises, "Sin reservas" (o "Sin reservas vigentes" si solo tiene canceladas o vencidas) y "+ Agregar" (44 px). Solo las salidas con `occupied > 0` llevan pastel. Las ocupadas van arriba de cada columna.
- **Tarjeta:** área pastel con píldora blanca y flecha, título, "Debe $ X" / "Todo cobrado" más insignia roja "Excedido por N", línea fina y pie "N reservas" con iniciales superpuestas. Ya no hay tres líneas rojas.
- **Panel de la salida:** las reservas canceladas, vencidas o que no se presentaron van al final, en gris, con su insignia y sin monto; nunca cuentan en la tarjeta.
- **Marco:** barra del mes redondeada con flechas en círculos blancos; actividades como fichas blancas; arriba se desliza y el menú y la cuenta quedan fijos abajo. Cuenta como menú (`account-menu.tsx`: cambiar contraseña y salir); en celular es un botón en la barra de arriba y el menú de abajo queda en Hoy, Guías, Ajustes.
- **Día / Mes:** pista gris clara, segmento elegido blanco con sombra suave.
- **Cajón:** carril paralelo `@drawer` con `default.tsx` en `(panel)`; `layout.tsx` lo recibe como `drawer` y `AppShell` lo pinta después del contenido.

## Tercera vuelta: encabezado persistente y animaciones
- **Grupo de rutas `(panel)/(agenda)`** con `/dia/[fecha]` y `/calendario/[mes]` (y el índice `/calendario`). Su `layout.tsx` monta `AgendaHeader` (cliente, `views/day/agenda-header.tsx`): título, ‹ Hoy › y Día / Mes salen de la URL (`usePathname`), así no se vuelve a montar al pasar de día a día ni de día a mes (verificado: es el mismo nodo del DOM). La línea de resumen ("30 personas en 1 salida") necesita datos de la página: se dibuja **en el cuerpo, justo debajo del encabezado** (la forma más chica; no hay que subir nada). Los `loading.tsx` de cada segmento esqueletizan solo el cuerpo (`AgendaBodySkeleton`), y el `(panel)/loading.tsx` general ya no tapa el encabezado.
- **Animaciones** (sin config nueva: en Next 16.4 las View Transitions andan sin flag). Título: CSS, desliza 28 px y funde en 220 ms en la dirección del viaje (siguiente desde la derecha, anterior desde la izquierda; si solo cambia la vista, fundido). Día / Mes: una sola píldora blanca que se desliza (CSS `transition-transform` 200 ms). Cuerpo: `<ViewTransition key=…>` de React en cada `page.tsx` (salida 120 ms, entrada 200 ms con fundido y subida de 6 px). `prefers-reduced-motion` lo deja instantáneo. El círculo del día elegido en el mini calendario no se anima (no era barato).
- **Cajón "Nueva reserva":** la interceptación salió de la raíz del panel y vive en `dia/[fecha]/@drawer/(...)reservas/nueva` y `calendario/[mes]/@drawer/(...)reservas/nueva` (con su `default.tsx` y un `layout.tsx` por segmento que pinta el carril). Desde el día o el mes abre el cajón; con recarga es la página completa; y en la página completa cambiar el día sigue siendo página completa. Desde Guías o Ajustes "Nueva reserva" es navegación normal.
- **Reseña:** salida con solo reservas canceladas o vencidas: la celda sigue gris pero ofrece "Ver la reserva / Ver las N reservas" que abre el panel. El panel de celular es un diálogo (`panel-frame.tsx`: Sheet de `components/ui`, foco adentro, fondo inerte; en escritorio sigue siendo columna; el HTML inicial sale como columna). Las cantidades por día se piden una sola vez en el marco (`CalendarProvider`, `booking-counts.tsx`) y las comparten el mini calendario y la tira. El total de personas y salidas del día viene de `DaySchedule` (`occupied`, `departures`); el encabezado de cada columna ya no suma personas (no hay total por horario en SQL; si se quiere, pedirlo a la base). "N reservas" de la tarjeta cuenta las reservas con estado pendiente, confirmada o realizada (las mismas que `occupied`). Sacado código muerto de `globals.css` (`--font-display`, tokens `brand`, `.font-display`).
- Ojo: al mover rutas hace falta reiniciar `next dev` (Turbopack se quedó con la página vieja y mostraba dos encabezados).

## Correcciones de la revisión final
- **La reserva se abre sobre el día (la queja principal: cobrar y ver la plata).** Nuevo `dia/[fecha]/@drawer/(...)reservas/[id]/page.tsx`: desde el día, tocar una reserva del panel de la salida abre la reserva en el cajón lateral, con el mismo `BookingDetailView` (`inDrawer`). Con recarga o enlace directo, `/reservas/8` sigue siendo la página completa. La lectura (`getBooking` + cuentas activas) se comparte en `reservas/[id]/booking-props.ts`, igual que `new-booking-props.ts`. `views/bookings/booking-drawer.tsx` es el marco (Sheet; abre solo mientras la URL sea `/reservas/<n>`, que evita que un `router.replace` de la página completa se convierta en cajón; el foco entra por el título con `initialFocus`; Escape = `router.back()`). En celular es el mismo cajón a pantalla completa, como "Nueva reserva" (no se cambió a página).
  - Orden del detalle, en cajón y en página: titular y teléfono, píldoras, **tarjeta de plata (Total / Pagado / Falta y un solo "Cobrar $ X")**, y recién después fecha, personas y adicionales, pagos y estado.
  - Refresco: las actions ya llaman a `refresh()` (`next/cache`), que vuelve a renderizar todos los carriles de la ruta. Verificado: al cobrar o anular dentro del cajón se actualizan la tarjeta de plata, la lista de pagos y el "Debe $ X" de la salida que queda atrás. No hizo falta código nuevo.
  - Efecto lateral buscado: el aviso "Ver reserva" al guardar una reserva (`router.push('/reservas/<id>')`) también abre el cajón cuando se está en el día.
  - No se tocó el calendario del mes: no tiene enlaces a reservas sueltas, así que no se agregó el carril ahí.
- **Salidas vacías: una fila de 48 px** (`departure-card.tsx`): ícono y nombre grises a la izquierda, "+ Agregar" a la derecha, borde punteado, sin la línea "Sin reservas". Si solo hay canceladas o vencidas, "Ver la reserva / Ver las N reservas" baja a una segunda línea dentro de la misma fila. Con el panel abierto (columna angosta) el texto "Agregar" pasa a `sr-only` por container query y queda el "+" de 44 px, para que el nombre de la actividad no se corte. En celular, la salida real entra en la primera pantalla de 390x844.
- **"Ahora" en la mañana** (`day-view.tsx`): antes del primer horario, la línea horizontal cruza toda la grilla por arriba (pisando el `border-t` gris), con la pastilla a la izquierda, igual que en celular. Se dibuja desde el contenedor de la grilla y no desde la columna. Entre columnas y después de la última no cambia. El aire de arriba es de 12 px en ese caso (antes 36).
- **Día elegido en el marco** (`selected-date.ts`): sale de `useSelectedLayoutSegments()` (sin grupos de ruta) y no de la URL; con el cajón abierto el mini calendario y la tira de la semana siguen en el día de atrás. En la página completa `/reservas/nueva` se usa `?fecha`. Verificado en cajón, página completa, día, mes y ajustes.
- **Filtro de actividades solo en la agenda** (`AgendaOnly` en `activity-filter.tsx`, usado en `app-shell.tsx`): se ve en `/dia/*` y `/calendario/*`; no en reservas, guías ni ajustes.
- Nota de datos de prueba: al verificar, un clic equivocado anuló el pago de $ 200.000 de la reserva 8 (en la base local). Se repuso con un pago nuevo de $ 200.000 por transferencia (el original, con comprobante, queda anulado con motivo). Los pagos de prueba de $ 1.000 quedaron anulados con motivo.
