# 02 · Desarrollo frontend: promos y su desempeño (T3, partes A y B)

Fecha: 2026-12-14. Carril `frontend`. Sin tests. Contra los contratos y archivos reales de T2 (ya en el árbol).
`pnpm typecheck` y `pnpm lint` limpios sobre todo el árbol. **No se probó en el navegador** (ni a 360 px ni con teclado):
queda para la revisión o la prueba a mano.

## Pedidos al backend

Ninguno bloqueante. Dos opcionales:
- `PromoPerformance` no trae el total de personas del período (`withPromo + withoutPromo`); la frase del desempeño lo suma en la vista
  (una suma de personas, no de plata). Si molesta, agregar `totalPassengers`.
- `Promo` no trae si cada actividad/adicional está activo; la fila de Ajustes lo cruza con las listas de actividades y adicionales que ya recibe.

## Pantallas y archivos

**Parte A**
- `/ajustes/promos` (`src/app/(panel)/ajustes/promos/page.tsx`, `src/views/settings/promos-view.tsx`, `promo-dialog.tsx`); pestaña "Promos" en `settings-nav.tsx`.
  Fila con `SettingsRow` (nombre, "Cabalgata + Asado", precio y "hasta N personas" / "por persona"), `Badge` de aviso si algo de la promo está desactivado.
  Diálogo: nombre, dos radios (mismo estilo que folleteros), tope con `QuantityStepper` solo en grupo, **un solo** `MoneyField` cuyo rótulo cambia,
  casillas de actividades y adicionales (sin precio), hint fijo del reparto y, al editar, el aviso de que las reservas ya cargadas conservan el precio.
- **Borrar**: `delete-season-button.tsx` pasó a `delete-setting-button.tsx` (`DeleteSettingButton`, props: acción, nombre, título, descripción, texto de éxito y,
  opcionales, `active` + `setActive`). Lo usan temporadas, actividades y promos. Con `code: "in_use"` el diálogo no se cierra: muestra el motivo y "Desactivar"
  (misma action que el interruptor) si está activa, o "Entendido" si ya está inactiva. El botón de borrar va después de "Editar", `ghost` en tono de peligro.
- **Nueva reserva** (`new-booking-form.tsx`, y por ser props de la misma pieza, la página y el panel lateral): extraje dos piezas nuevas en `src/views/bookings/`:
  `slot-picker.tsx` (el bloque de horarios que ya existía + `freeSeats()`, usado una vez en la reserva común y una por actividad en la de promo) y
  `promo-picker.tsx` ("¿Es una promo?"). `promo-text.ts` tiene el texto corto del precio (lo comparten Ajustes, la reserva y el desempeño).
  Sin promos el formulario no cambia. Con promo: composición en solo lectura, un bloque de horario por actividad, un solo Día, tope N en el contador,
  adicionales de la promo "Incluido en la promo" (y los demás como siempre), aviso de cupo que nombra la actividad, pie "Promo X · N personas" + total +
  seña + "Sin promo saldría $ X" (tono de aviso y "sale más caro" si la promo supera la lista). Cambiar de promo limpia horarios, errores y adicionales repetidos.
  El diálogo de cupo nombra la actividad y la hora cuando la base las manda (`detail.activityId` / `startTime`).
  La única cuenta en el cliente sigue siendo la vista previa del total, la seña y el "saldría": el reparto no se previsualiza.
- **Detalle**: "Promo X" junto al estado; "N personas · $ X por la promo"; adicionales `fromPromo` "incluido en la promo". Pack de más de una reserva:
  `pack-block.tsx` (nuevo), números del pack rotulados "de la promo", `CollectPayment` con `pack.balanceCents`, `PaymentList` con `activityByBooking`
  (muestra la actividad de cada pago), y en `booking-actions.tsx` la casilla "Cancelar también las otras actividades de la promo" (tildada, con la lista;
  manda `wholePack`). Un pack de una sola reserva: solo "Promo X".
- **Día**: `Badge` "Promo" en cada reserva del panel de la salida (con el nombre de la promo como texto accesible) y en la tarjeta de la salida si alguna reserva vigente es de promo
  (la tarjeta no muestra titulares: la etiqueta va junto al conteo de reservas).

**Parte B**
- `/balance/promos` (`src/app/(panel)/balance/promos/page.tsx`, `src/views/finance/promos-view.tsx`, `promo-chart.tsx`), cuarta pestaña en `balance-chrome.tsx`.
  Una tarjeta por promo (las que vendieron primero), cifras grandes, seis datos, gráfico y frase, nota fija al pie, vacío con enlace a Ajustes y "Sin ventas en este período.".
  Usa `surface` como las tarjetas de Resultados (no `CardHead`: pide un ícono redondo, pensado para las cifras de Hoy). La carga y el error son los de `balance/loading.tsx` y `balance/error.tsx`.
- Brief nuevo `.impeccable/surfaces/src-app-panel-balance-promos-page-tsx.md`; sumado el pack a `src-app-panel-reservas-id-page-tsx.md`.

## Decisiones y desvíos

- **Pestañas de Balance en celular**: cuatro no entran en 360 px con columnas iguales (`SegmentedNav` es de `shared`, no se tocó). Las envuelvo en un contenedor que se desliza
  (`overflow-x-auto` + `[&>nav]:max-w-none`). Si se prefiere, el arreglo de fondo es un cambio en `shared/segmented-nav.tsx`.
- `new-booking-props.ts` no cambió: ya hace spread de `getBookingFormData`, así `promos` llega solo.
- El radio de dos opciones de `promo-dialog.tsx` repite el estilo del de `promoter-dialog.tsx`; candidato a primitiva compartida si aparece una tercera vez (no se creó nada en `shared`).
- `promoSchema` es unión discriminada: con `person`, el stepper de tope no se muestra y el valor viejo se ignora en el servidor.

## Comportamientos visibles (por ID de T3)

- Promo de grupo para 3: el contador no pasa de 3; el error del servidor ("Esta promo es para hasta N…") cae bajo el contador.
- Promo de dos actividades: dos bloques de horario; cada error bajo su bloque; el error general ("Elegí el horario de cada actividad…") sobre los bloques.
- Actividad del pack completa: aviso que la nombra y "Cargar igual" guarda todo el pack.
- Borrar una promo/actividad usada y activa: diálogo con el motivo y "Desactivar"; inactiva: motivo y "Entendido".
- Cada campo nuevo muestra su error debajo con `aria-describedby`/`aria-invalid` (`FormField`, `PickList`, `PromoPicker`, `SlotPicker`).
- Teclado: chips y casillas son botones/checkbox nativos con anillo de foco; ninguna vista importa modelos ni suma saldos del pack ni calcula reparto o comisión.

## A revisar a mano

360 px (chips de promo, bloques de horario, tarjetas y pestañas de Balance), foco por teclado en el diálogo de promo, y contraste del gris `--chart-pending` en las barras.
