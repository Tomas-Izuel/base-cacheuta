# 03 · Revisión: balance (ingresos, egresos y rentabilidad)

Fecha: 2026-12-02. Revisado sobre el árbol de trabajo sin commitear (rama `main`).

## Veredicto: CHANGES REQUESTED

Dos bloqueos, los dos de frontend y chicos. La plata, la seguridad de las RPC y los permisos están bien.

## Alcance revisado

- Migración `20261202184548_expenses_and_balance.sql`, `database.types.ts`, `errors.ts`, `period.ts`, `csv.ts`.
- `src/models/finance.*`, bloque Balance de `types.ts`, `src/controllers/finance.*`, `src/app/api/balance/**`.
- `src/app/(panel)/balance/**`, `src/views/finance/**`, `chart.tsx`, recharts, `globals.css`.
- `segmented-nav.tsx`, `view-switch.tsx`, `void-dialog.tsx`, `nav-links.tsx`, `app-shell.tsx`, `guias/layout.tsx` y las vistas de Guías que los usan.
- Hunks de Balance de `DESIGN.md`, contra el brief y la maqueta `balance-desktop.png` / `balance-mobile.png`.

Fuera de alcance, sin mirar: `day_owed_total`, `src/views/day/**`, `(agenda)/**`, `schedule.controller.ts`, "Resumen de Hoy".

Qué se corrió y qué no:

- `pnpm typecheck` y `pnpm lint`: limpios. Los 3 avisos de lint son de `.impeccable/comps/balance-comp.mjs`.
- No se pudo abrir el navegador (la conexión a Chrome fue rechazada). Nada de lo visual está medido: el hallazgo 2 sale de una cuenta.
- "Cargar egreso" y "Anular" se leyeron de punta a punta (formulario, hook, action, modelo, RPC, CHECK). No encontré defectos, pero siguen sin ejecutarse en un navegador.

## Hallazgos

### 1. Bloqueo · "Elegir fechas → Ver" recarga el documento entero

`src/views/finance/period-bar.tsx:68`

- **Qué pasa:** el formulario es un `<form method="get" action={path}>` nativo. Next no lo intercepta, así que el envío es una navegación completa del navegador.
- **Escenario:** en `/balance/egresos?categoria=nafta`, abrir "Elegir fechas", elegir del 1 al 15 de noviembre y tocar "Ver". Se recarga todo: marco del panel, encabezado, pestañas y atajos se montan de nuevo, y la píldora no se desliza.
- **Por qué bloquea:** contradice la decisión de que encabezado y filtros no se vuelvan a renderizar al cambiar el período. Los atajos (`Link`) y los filtros (`router.push`) sí la respetan; este camino no.
- **Arreglo:** usar `Form` de `next/form` (`node_modules/next/dist/docs/01-app/03-api-reference/02-components/form.md`). Navega del lado del cliente con los mismos inputs ocultos; es cambiar la etiqueta.
- `until-form.tsx` de Guías tiene el mismo patrón, pero es anterior y no está bajo esa decisión: no bloquea.

### 2. Bloqueo (a confirmar midiendo) · El control de tres pestañas no entra en 360 px

`src/views/shared/segmented-nav.tsx:22-26`, `src/views/finance/balance-chrome.tsx:32`

- **Qué pasa:** las columnas son `repeat(n, 1fr)`, cuyo mínimo es el ancho del contenido, y los textos llevan `whitespace-nowrap` y `px-5`.
- **Cuenta:** en 360 px quedan 328 px (márgenes de 16), 320 sin el `p-1`. Las tres pestañas piden 120 px de relleno más unos 210 a 220 px de texto en Plus Jakarta Sans 16/500: unos 330 a 346 px. Las columnas no pueden achicarse y desbordan el `nav`.
- **Escenario:** en un celular de 360 px, "Egresos" se sale de la pastilla gris y la página gana scroll horizontal. La aceptación de T4 pide que no lo haya, y el log reconoce que 360 no se capturó.
- **Segundo efecto, ya en 390 px:** cuando el espacio no alcanza para tres columnas iguales, "Resultados" queda más ancha que las otras. La píldora mide un tercio del total y se mueve de a 100% de su ancho, así que queda corrida unos píxeles respecto de la pestaña activa.
- **Arreglo:** menos relleno en celular (`px-3 sm:px-5` en `itemClassName`) y `minmax(0, 1fr)` para que las columnas sean siempre iguales. Medir en 360 Balance y también Guías.
- **Guías:** con columnas iguales, "Anotar bajadas / Liquidación" pasó de unos 285 px a unos 324 px. Entra por unos 4 px según la misma cuenta; hay que medirlo.

### 3. Menor · `rows` cuenta los anulados y el total no

`supabase/migrations/20261202184548_expenses_and_balance.sql:255` y `:305`; `src/views/finance/income-view.tsx:101`; `src/views/finance/expenses-view.tsx:98`

- **Qué pasa:** `rows` es `count(*)` del filtro con anulados; `collectedCents` y `amountCents` son solo los vigentes; el CSV saca los anulados.
- **Escenario:** tres cobros de $ 10.000, uno anulado. La pantalla dice "3 cobros · $ 20.000 cobrado" y el CSV trae 2 filas.
- **Además:** el comentario de `IncomeList` en `types.ts` dice "(vigentes)" para los dos campos.
- **Arreglo:** que el texto de la vista lo diga ("3 cobros, 1 anulado"), o que la RPC devuelva la cantidad de vigentes aparte de la que usa el paginador. Lo segundo toca la migración, que es del hilo principal y todavía no está commiteada.

### 4. Menor · Lecturas que ya nadie usa después de mover el encabezado al layout

`src/controllers/finance.controller.ts:37-44`, `:82-118`

- **Qué pasa:** `frame()` sigue leyendo temporadas y armando `presets` y `today` en `getBalance`, `getIncome` y `getExpenses`. Las páginas ya no los pasan a ninguna vista: los usa solo el layout, vía `getBalanceFrame`.
- `getBalance` además lee `activities` y la página usa solo `summary`.
- **Costo:** una o dos consultas tiradas por cada navegación de Balance, más código muerto.
- **Arreglo:** que las tres lecturas resuelvan solo el período con `resolvePeriod` y devuelvan lo que su página usa. `frame()` desaparece.

### 5. Menor · "Hoy" queda viejo en los layouts que no se vuelven a montar

`src/app/(panel)/guias/layout.tsx:9`, `src/app/(panel)/balance/layout.tsx:9`

- **Qué pasa:** un layout no se vuelve a renderizar al navegar, así que su `today` es el del día en que se cargó, hasta una recarga o una action con `refresh()`.
- **Escenario en Guías:** la PC de la oficina queda abierta en Liquidación de un día para el otro. A la mañana, "Anotar bajadas" lleva a `/guias/conteo/<ayer>`. Antes cada página volvía a calcular el enlace.
- **Escenario en Balance:** "Este mes" termina ayer, el tope de los `DateField` es ayer y "Cargar egreso" propone la fecha de ayer.
- **Arreglo en Guías:** enlazar a `/guias/conteo`, que ya redirige a hoy, y sacar el `today` del layout y de `GuidesNav`. Es menos código.
- **Arreglo en Balance:** calcular `today` y los atajos dentro de `Chrome` (cliente) con `todayInArgentina()` y `periodPresets`, que son puros. El layout pasa solo temporadas y actividades.

### 6. Menor · Accesibilidad del gráfico día por día

`src/views/finance/daily-chart.tsx:30-34`

- La alternativa en texto repite los totales del período y manda a las pestañas. La serie por día, semana o mes no está en texto en ningún lado; la aceptación pedía lectura en texto de los gráficos.
- Los ejes van a 14 px. Es un desvío declarado y coincide con la maqueta aprobada; lo anoto para que quede aceptado a conciencia.
- Sin verificar: si Recharts 3 deja su capa de teclado activa, queda un elemento enfocable dentro de un `role="img"`. Si es así, apagar `accessibilityLayer` en el `BarChart`.

### 7. Detalles

- **`DESIGN.md`, "Balance (firma)":** no coincide con el código ni con la maqueta. Dice veredicto en "tarjeta" a 36 px (es una sección con línea, a 40/48 px), "la ganancia en texto sí usa tinta" (va en `ok`) y "la dona es decorativa" (lleva `role="img"` con frase). Tampoco dice que la pestaña activa de Guías y Balance pasó a píldora blanca. Cita `.impeccable/comps/balance.html`, que nunca se commitea.
- **`src/views/finance/donut.tsx:41` y `:92`:** el comentario dice que los porcentajes vienen de la base y los calcula el cliente. No es una suma de plata; corregir el comentario.
- **`src/views/finance/results-view.tsx:133`:** vuelve a ordenar "General" al final, que la RPC ya hace (`order by x.activity_id is null`). Sobra.
- **`src/app/(panel)/balance/error.tsx`:** importa `GuidesError` de `views/guides`. El componente es genérico; debería vivir en `views/shared` sin "Guides" en el nombre.
- **`src/app/api/balance/*/route.ts`:** con la sesión vencida, `requireRole` redirige y el enlace con `download` baja el HTML de `/ingresar`. Sin fuga de datos, pero confunde.
- **`void_expense` (migración, línea 140):** un id que no existe responde "Ese egreso ya estaba anulado". Es el mismo patrón que `void_guide_payment`.
- **`add_expense`:** acepta por RPC directa una actividad desactivada, y un id inexistente da el error genérico. El formulario solo ofrece las activas.
- **`src/views/finance/period-bar.tsx:61`:** `aria-controls="period-dates"` apunta a un elemento que no existe con el formulario cerrado.
- **Higiene del commit:** `.impeccable/comps/` y `.impeccable/questions/` no están en `.gitignore`; un `git add -A` los sube. No incluir tampoco `day_owed_total` ni lo del otro agente.

## Bloqueos

1. `period-bar.tsx`: el formulario de fechas tiene que navegar del lado del cliente (`next/form`).
2. `segmented-nav.tsx` / `balance-chrome.tsx`: medir en 360 px Balance y Guías. Si desborda, como da la cuenta, achicar el relleno en celular y fijar columnas iguales.

Recomendado antes del commit, sin ser bloqueo: enviar una vez "Cargar egreso" (con "Otros" sin detalle) y una vez "Anular" en el navegador.

## Lo que está bien

- **Plata:** centavos enteros de punta a punta. Ingreso = `collected_cents` (después del descuento) en `paid_on`. Los sueldos de guías se derivan de `guide_payments` sin copiarse, y la suma de los renglones por actividad coincide con el `amount_cents` del pago: los conteos pagados no se pueden bajar y los nuevos nacen pendientes. Todas las sumas, el margen y las series salen de la RPC. Nada se borra ni se edita.
- **Seguridad:** las cinco funciones son `security definer` con `search_path = ''`, `is_admin()` en la primera línea (cubre inactivo y contraseña temporal), `revoke` de `public, anon` y `grant` a `authenticated`. Las vistas están en `private`, con `security_invoker` y sin grants. `expenses` tiene RLS, solo `select`, y escritura únicamente por RPC.
- **Permisos:** `requireRole("admin")` en cada lectura del controller, en el layout, en las dos actions y, por el controller, en los dos Route Handlers.
- **CSV:** BOM, `;`, CRLF, todo entre comillas, guardado de fórmulas (`= + - @ \t \r`), plata con aritmética entera, `no-store`, y nombre de archivo solo con el período.
- **Zod y formularios:** un mensaje en español por regla; errores bajo el campo, incluido `future_date` del servidor en `spentOn`. El motivo de anular se valida en cliente, action y CHECK.
- **Layout persistente:** `useSearchParams` en un componente cliente dentro de `Suspense` es lo que indica la documentación de Next 16 para leer la dirección desde un layout.
- **DRY:** `SegmentedNav` reemplaza de verdad a `ViewSwitch` y a `GuidesNav`, y `VoidDialog` al diálogo de guías, sin restos. `voidGuidePaymentSchema` sigue usándose en la action.
- **Alcance:** sin tests, sin devoluciones, sin edición de egresos, sin otra librería de gráficos. Recharts entra por el chart de shadcn, como pide `CLAUDE.md`.
- **Dona:** la lista con `aria-pressed` es la fuente accesible; respeta "reducir movimiento"; ninguna suma en el cliente.

## Resolución (hilo principal, 2026-12-02)

- **Bloqueante 1, "Elegir fechas → Ver" recargaba todo:** `period-bar.tsx` usa `Form` de `next/form`. Medido en el navegador: la URL cambia a `?desde=…&hasta=…`, el `h1` del encabezado es el mismo nodo y la página no se recarga.
- **Bloqueante 2, pestañas a 360 px:** `SegmentedNav` reparte con `repeat(n, minmax(0, 1fr))` y Balance y Guías usan `px-3 sm:px-5`. Medido a 360 y 390: Balance 107/110 px por pestaña, Guías 139 px, sin texto cortado, la píldora calza exacto con la pestaña actual (0 px de diferencia) y sin desborde de página.
- **Lecturas muertas:** `frame()` se fue; las pantallas solo resuelven el período (`periodOf`), y hoy, atajos y actividades del formulario los lee el layout.
- **"Hoy" viejo en Guías:** "Anotar bajadas" va a `/guias/conteo`, que redirige a hoy; se sacó la prop. En Balance, atajos y fecha máxima pueden quedar del día anterior con la pestaña abierta toda la noche: se acepta (se corrige al recargar).
- **DESIGN.md "Balance (firma)":** se alineó con lo construido (bloque abierto, palabra en `ok`/`danger`, cifra en tinta).
- **Comentario de la dona:** corregido (el porcentaje se calcula para mostrar; los montos vienen sumados de la base).
- **`.impeccable/comps/` y `.impeccable/questions/`:** al `.gitignore`.
- **Extra (prueba a mano):** "Cargar egreso" y "Anular" se probaron en el navegador de punta a punta (errores por campo, "Otros" sin detalle, guardado con aviso, anulado con motivo y tachado); el egreso de prueba se borró. La ayuda de Detalle se oculta cuando hay error, para no decir lo mismo dos veces.
- **Pedido del usuario durante la revisión:** "Cargar egreso" está en las tres pestañas y `PageHeader` centra la acción con el título cuando no hay descripción: el encabezado mide lo mismo en Resultados, Ingresos y Egresos (medido a 1440 y 390).
- **Quedan:** `rows` cuenta anulados (la lista también los muestra, tachados); texto alternativo del gráfico solo con totales; CSV con sesión vencida baja el HTML del login.
