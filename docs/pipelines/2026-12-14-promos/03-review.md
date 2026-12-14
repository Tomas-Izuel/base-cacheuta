# 03 · Revisión: promos y su desempeño

Fecha: 2026-12-14. Rama `feat/promos` contra `main`, con los archivos sin trackear (todavía sin commit).

## Veredicto

**CHANGES REQUESTED.** Un bloqueante, chico de arreglar. El resto no frena el commit, pero el punto 2 conviene
resolverlo en la misma pasada.

## Qué se revisó

27 archivos modificados (935 líneas sumadas, 339 quitadas) más los nuevos: la migración
`20261214184917_promos.sql` (850 líneas), ocho vistas, dos páginas y dos briefs de `.impeccable`.
Leí la migración entera, todo el diff de `src/models`, `src/controllers`, `src/lib/errors.ts`, `src/views` y
`src/app`, y las versiones anteriores de `register_payment`, `set_commission`, `set_booking_commission`,
`create_booking`, `set_booking_status`, `void_payment` y `day_schedule`.

No se probó en navegador ni se corrió SQL contra la base: lo de 360 px es una cuenta, no una medición.
El hallazgo 1 sí está comprobado, corriendo el esquema real con entradas de ejemplo.

## Hallazgos

### 1. Bloqueante: la reserva común ya no muestra todos los errores juntos

`src/models/bookings.schema.ts:64-72`

La validación de la rama (actividad y hora, o promo y horarios) quedó dentro de un `.transform()`. En Zod 4 el
transform no corre si el objeto ya tiene errores, así que los errores de actividad y horario aparecen recién en
el segundo intento.

Comprobado con el esquema real:

| Entrada | Errores que devuelve |
|---|---|
| Formulario vacío, sin promo | `holderName`, `holderPhone`, `passengers`. Faltan `activityId` y `startTime` |
| Lo mismo con titular y personas cargados | `activityId`, `startTime` |
| Con promo, sin titular y con un horario vacío | `holderName`, `holderPhone`, `passengers`. Falta `times.0.startTime` |

Escenario: alguien de la oficina toca "Guardar reserva" sin elegir actividad ni completar el titular. Ve tres
errores abajo, los arregla, guarda de nuevo, y recién ahí le aparecen "Elegí la actividad" y "Elegí la hora",
arriba del formulario y fuera de la vista. En `main` salían los cinco juntos.

Rompe la fila de aceptación de T2 "`createBooking` sin `promoId`: exactamente como hoy (mismos errores, mismas
rutas de campo)", y pasa igual en el cliente (el resolver usa el mismo esquema).

Arreglo: sumar los errores de la rama en el `superRefine` que ya existe (ese sí corre con errores de campo) y
dejar el transform solo para armar la salida. Las rutas y los mensajes no cambian.

### 2. Mayor: las pestañas de Balance en 360 px

`src/views/finance/balance-chrome.tsx:29-42`

`SegmentedNav` reparte columnas iguales, así que cada una mide lo que "Resultados". Con `max-w-none` la fila
queda en unos 410 px contra 328 px disponibles: la cuarta pestaña, "Promos", queda cortada a la derecha.
El comentario dice "como la de Ajustes", pero `SettingsNav` lleva la pestaña elegida a la vista
(`scrollIntoView`, `settings-nav.tsx:35`) y acá no.

Escenario: en un celular de 360 px se entra directo a `/balance/promos`. La pestaña activa se ve a medias y
la píldora blanca queda cortada; nada indica que la fila se desliza.

Arreglo, de menor a mayor:
- Llevar la pestaña activa a la vista, como `SettingsNav`.
- Mejor: que entren las cuatro sin deslizar. Con columnas por contenido entran (unos 313 px); con columnas
  iguales no, salvo acortar "Resultados". Es un cambio en `shared/segmented-nav.tsx`, fuera del carril del
  frontend: lo decide el hilo principal.

Sea cual sea, hay que mirarlo en el navegador a 360 px antes de darlo por bueno.

### 3. Menor: "Seña de la promo cubierta" compara sumas del pack

`src/views/bookings/booking-detail-view.tsx:43` y `113-117`

La seña es por reserva, pero la vista compara `pack.coveredCents` con `pack.depositCents`.

Escenario: pack de $ 80.000 y $ 40.000. Se cobra $ 36.000 (van $ 24.000 y $ 12.000), después $ 56.000 más a la
primera, y se anula la parte de $ 12.000 de la segunda. Cubierto del pack: $ 80.000, mayor que las señas
sumadas ($ 36.000). El detalle dice "Seña de la promo cubierta" y la vista del día muestra la segunda reserva
sin seña.

Arreglo: que `booking_pack` devuelva lo que falta para las señas (la suma de lo que le falta a cada reserva
vigente) y la vista muestre ese número. Es migración: hilo principal.

### 4. Menor: el radio de dos opciones ya está cuatro veces

`src/views/settings/promo-dialog.tsx:93-105`

Es la misma clase de 250 caracteres de `promoters/promoter-dialog.tsx:64-80`, casi igual a
`users/user-guide-field.tsx:85-98` y variante de `guides/pay-dialog.tsx:97-104`. El log del frontend dice
"candidato a primitiva si aparece una tercera vez": esta es la cuarta. Corresponde una primitiva en
`src/views/shared/` (la abre el hilo principal) y que las cuatro la usen.

### 5. Menor: `cancel_pack` devuelve éxito aunque no cancele nada

`supabase/migrations/20261214184917_promos.sql:439-445`

Si ninguna reserva del pack está por verificar o confirmada, la función termina sin error y la action
responde "Reserva cancelada". Antes, cancelar una reserva realizada daba `invalid_transition`.

Escenario: dos pestañas abiertas sobre el mismo pack; en una se marca todo como realizado, en la otra se
cancela con la casilla tildada. Sale el aviso de éxito y nada cambió.

Arreglo: `invalid_transition` si el bucle no tocó ninguna fila.

### 6. Menor: el reparto puede desbordar `bigint` con grupos muy grandes

`supabase/migrations/20261214184917_promos.sql:384`

`v_amount * sum(weight)` crece con el cuadrado de las personas. Promo por persona a $ 100.000, dos actividades
de $ 100.000 de lista y 250 personas: 2,5e9 × 5e9 supera el máximo. Falla con error genérico y no guarda
nada, así que no hay plata mal calculada. Con los grupos de hoy no se alcanza. Alcanza con dejarlo anotado
como `shortcut:` en la función; si los campamentos llegan a usar promos, se revisa.

### 7. Detalles

- **`fetchBooking` y la ronda extra** (`src/models/bookings.model.ts:354-363`): no vale la pena complicarlo.
  Es una consulta más por clave indexada en una pantalla de detalle. Si se quiere evitar para la reserva
  común, la opción barata es pedir los pagos de `[id]` en la tanda paralela y repetir la consulta solo cuando
  el pack tiene más de una reserva. No bloquea.
- **Cuenta en la vista** (`src/views/finance/promos-view.tsx:26`): suma `withPromo + withoutPromo`. Son
  personas, no plata, pero la regla es que los totales vengan de la base. Además `discountPercent` viaja en
  la RPC y nadie lo usa: la vista recalcula con `percentText` (línea 60). Elegir uno.
- **"Sin promo" en el gráfico** (`promos.sql:823`): cuenta también las reservas de otras promos. El rótulo
  exacto sería "Sin esta promo".
- **Validación de adicionales repetida en SQL** (`promos.sql:290-300` contra `create_booking`): son diez
  líneas con una condición más, y la tarea prohibía tocar `create_booking`. Aceptable; a la tercera copia,
  función privada.
- **`DeleteSettingButton`** (`src/views/settings/delete-setting-button.tsx:27-30`): `label` y `title` reciben
  el mismo texto en los tres usos. Sobra una prop.
- **Género** (`src/views/settings/promo-dialog.tsx:54`): "(desactivada)" también para un adicional.
- **Mensajes en inglés** (`src/models/bookings.schema.ts:48-51`): `z.unknown()` y `z.string()` del esquema
  externo no tienen mensaje. Desde el formulario no se alcanzan; con una entrada armada a mano responde Zod
  en inglés.
- **`covered_must_be_positive`** no está en `errors.ts`: cae en el mensaje genérico. El formulario ya lo
  valida.

## Bloqueantes

1. `src/models/bookings.schema.ts:64-72`: los errores de actividad y horario salen recién en el segundo
   intento. Rompe "sin `promoId`, exactamente como hoy".

## Lo que está bien

- **`register_payment` no rompe la reserva común.** Seguí la cuenta con un pack de una: la primera pasada da
  `min(seña que falta, monto)`, la segunda completa hasta el monto, el descuento queda entero y se inserta un
  solo pago. Mismos errores y mismo orden de candados. En un pack, la suma de las partes da exacto el monto y
  ningún descuento supera lo cubierto de su parte.
- **Plata.** Centavos enteros en todo el camino; reparto, sumas del pack, comisión y desempeño en SQL con
  método acumulado en `bigint`. TypeScript solo mapea. La única cuenta del cliente es la vista previa del
  total, la seña y el "sin promo saldría", que es lo pedido.
- **Nada se borra salvo lo sin uso.** Lo decide la FK (`restrict`), sin chequeo previo; el 23503 se traduce
  por nombre de restricción. El único `cascade` nuevo es sobre horarios de plantilla.
- **Autorización.** Las cinco RPC nuevas revocan `public, anon` y verifican `is_admin()` en el cuerpo. RLS
  activa en las tres tablas; `promos` solo admite `delete` y `update (active)` directo. Cada action y lectura
  nueva llama a `requireRole("admin")` antes de validar.
- **Datos personales.** `booking_pack` y `promo_performance` no devuelven titulares. Los logs llevan solo ids
  y `failure` no loguea el mensaje del error.
- **`day_schedule`** difiere de la versión anterior en una sola línea (`promoName`).
- **DRY.** `SlotPicker` es una extracción real (el bloque salió del formulario), el botón de borrar es uno
  solo para temporadas, actividades y promos, y `idSchema` / `notFound` locales pasaron a los compartidos.
- **Capas.** Páginas finas sin `@supabase/*`; sin tests, sin dependencias nuevas, sin migraciones de los
  carriles de desarrollo.

---

## Resolución (hilo principal, 2026-12-14)

- **Bloqueante, resuelto**: la validación de la rama pasó a un `superRefine` con `when`, y el `transform` solo arma la salida. Corrido el esquema real: el formulario vacío sin promo devuelve `holderName, holderPhone, passengers, activityId, startTime`; con promo, `… times.0.startTime`.
- **Seña del pack, resuelto**: `booking_pack` devuelve `depositOwedCents` (lo que falta, sumado reserva por reserva) y el detalle lo usa. Verificado en local: con un pago de $ 10.000 sobre señas de $ 16.800 y $ 7.200, lo que falta da $ 14.000.
- **Desborde del reparto**: anotado como `shortcut:` en la migración.
- **Quedan como están**:
  - Las pestañas de Balance en 360 px: hay que verlas en el navegador, y el arreglo de fondo va en `shared/segmented-nav.tsx`.
  - El radio repetido: refactor de cuatro archivos que nadie pidió.
  - Que `cancel_pack` devuelva éxito aunque no cancele nada.
  - Los detalles menores.

`pnpm typecheck` y `pnpm lint` dan limpio.
