# 00 · Plan: feriados en el calendario

Fecha: 2026-12-02. Entrega 1 (vence 2026-12-10). Estado: **propuesta, falta aprobación**.

## 1. Problema y contexto

La oficina quiere ver los feriados argentinos en el calendario del panel: un feriado es un pico de
demanda y hoy lo miran en otro lado. Ya está decidido con el usuario y no se reabre:

- Fuente: ArgentinaDatos, `GET https://api.argentinadatos.com/v1/feriados/{año}`, sin clave.
- Se guardan en una tabla nuestra. Dibujar un calendario nunca sale a internet.
- Se cargan con un botón en Ajustes ("Traer feriados de <año>"), desde una Server Action, solo admin, idempotente.
- La oficina agrega, edita y quita feriados a mano (provinciales de Mendoza, puentes de último momento).
- Se ven en el mini calendario, la tira de la semana, el encabezado del día y la vista del mes, con nombre accesible.

Restricciones: MVC, RLS por rol, Zod con mensaje por regla, fechas `date` en hora argentina, sin tests,
ponytail. No hay datos personales.

## 2. Alcance

Entra en la entrega 1 por decisión del usuario. `CLAUDE.md` todavía no lo dice: **el hilo principal
tiene que sumar "Feriados" a la tabla de entregas y a las reglas del dominio** cuando se apruebe este
plan (yo no toco el contrato).

Fuera de este plan, a propósito:

- Feriados en el selector `DateField` (ver 6.6: no vale la pena ahora).
- Guardar el `tipo` (inamovible / trasladable / puente): no se muestra en ningún lado.
- Importación automática o programada. Es un botón.
- Feriados visibles para guías o jefe de guías: hoy solo admin tiene agenda. Cuando llegue la entrega 5
  se abre la política de lectura, nada más.
- Varios feriados el mismo día: uno por día (en 2025, 2026 y 2027 la fuente no trae ninguno repetido).

## 3. Lo que hay que saber antes (hallazgos)

### 3.1 La fuente, consultada hoy

| Qué probé | Resultado |
|---|---|
| `/feriados/2025`, `/2026`, `/2027` | 200, array de `{fecha, tipo, nombre}`, una fila por día |
| `/feriados/2028`, `/2031` | **404** con `{"error":"Not found"}` |
| 2026, trasladables | Ya corridos: `2026-06-15` "…Güemes (17/6)", `2026-11-23` "…Soberanía Nacional (20/11)" |
| 2027, trasladables | **Sin correr**: `2027-06-17` (jueves), `2027-08-17` y `2027-10-12` (martes), `2027-11-20` (sábado). Sin puentes. |

Conclusión que cambia el diseño: **la lista de un año futuro es provisoria**. La fuente publica las
fechas nominales y las corrige cuando sale el decreto (se corren trasladables, aparecen puentes). 2027
es justo el año que le importa a la temporada. Entonces "volver a traer" no es un caso raro, es el uso
normal, y no alcanza con "no duplicar": si la fuente mueve Güemes del 17 al 21 de junio, el 17 que
habíamos importado tiene que irse solo. Para el verano no hay riesgo: 1 de enero y Carnaval (8 y 9 de
febrero de 2027) son inamovibles.

Es un servicio comunitario, gratis y sin garantía. Solo se lo toca al apretar el botón; si está caído
se avisa y queda la carga a mano.

### 3.2 El repo

- Temporadas (sin commitear, en revisión): `Seasons` en `src/app/(panel)/layout.tsx` lee una vez y
  `SeasonsSetter` las pasa al contexto `Calendar` de `src/views/panel/booking-counts.tsx`. De ese contexto
  ya leen `mini-calendar.tsx`, `week-strip.tsx` y `agenda-header.tsx`. Se refresca con `refresh()` en las actions.
- `getMonthBookingCounts` es una Server Action que el cliente llama en cada cambio de mes o de pantalla,
  y `calendar_range` solo devuelve **días con reservas** (agrupa por salida).
- Ajustes: `settings.model.ts` tiene `upsertRow` y `setRowActive` por tabla; `settings.actions.ts` tiene
  `save`, `toggle`, `writeFailure` y el mapa `CONSTRAINT_ERRORS` (privados del archivo). Las vistas usan
  `SettingsList`/`SettingsRow`, `ActiveSwitch`, `FormDialog` + `useActionForm`, `DateField`, `ConfirmDialog`.
- `src/services/storage/receipts.ts` es el molde de adaptador: interfaz + objeto que la cumple, `server-only`.
- `src/lib/errors.ts`: `DomainError` con mensajes en español; `failure()` lo devuelve tal cual.
- Migraciones: `private.is_admin()`, grants por columna, `created_by default auth.uid()`, RPC
  `security definer set search_path = ''` con `revoke execute … from public, anon` + `grant … to authenticated`.
- Next 16.4.6 (`node_modules/next/dist/docs`): `fetch` no cachea por defecto pero se pide `cache: "no-store"`
  explícito; `refresh()` de `next/cache` solo corre dentro de una Server Action (ya se usa así).
- `month-view.tsx` y `day-view.tsx` son vistas de servidor. `agenda-header.tsx` es cliente.

No pude usar el MCP de Supabase ni Context7 (sin autenticar en esta sesión). Cargué las dos skills de
Supabase y leí los docs de Next del `node_modules`. El esquema sigue el patrón de `20261201211009_settings.sql`.

## 4. Objeciones y riesgos

1. **Riesgo de fecha, el principal: choque de archivos.** Esta feature toca exactamente los archivos
   del cambio de temporadas que está sin commitear (`layout.tsx`, `booking-counts.tsx`, `mini-calendar.tsx`,
   `week-strip.tsx`, `month-grid.tsx`, `agenda-header.tsx`). **No se empieza el frontend hasta que
   temporadas esté revisado y commiteado.** Si esa revisión se demora, esto se demora igual.
2. **Tamaño.** Estimo media jornada de esquema + backend y una jornada de frontend. Entra antes del 10,
   pero compite con lo que falte de la entrega 1. Orden de recorte si aprieta: (a) nombre en la vista del
   mes, (b) tira de la semana, (c) edición del nombre. El núcleo que no se recorta: tabla, botón de
   traer, mini calendario y la línea "Feriado: …" en el día.
3. **2027 hoy está incompleto en la fuente** (3.1). Si se muestra el 10 de diciembre, junio a noviembre
   de 2027 van a tener fechas nominales. La pantalla lo tiene que decir (ver copy en 6.5).
4. **Reconciliar borra.** Al volver a traer un año se eliminan los importados que la fuente ya no trae.
   Si la fuente devolviera una lista recortada por un error suyo, se perderían importados (y si alguno
   estaba oculto, esa marca). Se recupera volviendo a traer. Lo cargado a mano nunca se toca. Lo acepto
   por lo que evita: feriados viejos en días que ya no lo son.
5. **No guardar `tipo`** es una decisión, no un olvido. Si después se quiere distinguir "puente", es una columna.

## 5. Opciones y recomendación

### 5.1 Por dónde llegan los feriados al calendario

| Opción | A favor | En contra |
|---|---|---|
| **A. El camino de temporadas** (layout lee una vez → contexto) **← recomendada** | Cero lecturas nuevas al navegar. Ya llega a los tres componentes cliente. Una sola fuente para toda la UI. Sin tocar RPC. | Depende del cambio de temporadas sin commitear. Manda al cliente ~60 filas `{fecha: nombre}` (irrelevante). |
| B. Sumarlos a `calendar_range` / `getMonthBookingCounts` | No toca el layout. | Hay que reescribir la RPC (hoy solo emite días con reservas), cambiar `CalendarDay` y el tipo de retorno de la action; se vuelve a pedir en cada cambio de mes y de pantalla un dato que casi no cambia; el `agenda-header` del día no usa esa lectura. |
| C. Cada página pide los suyos y los pasa por props | Vistas de servidor puras. | Dos caminos para el mismo dato (marco por contexto, páginas por props) y más consultas. |

A es la más barata y la correcta: los feriados, como las temporadas, son un puñado de filas casi
estáticas. Costo: `month-view.tsx` pasa a ser componente cliente (`"use client"`) para leer el contexto;
es presentación pura con props serializables, no cambia la página.

### 5.2 Quitar un feriado sin que vuelva al re-importar

| Opción | A favor | En contra |
|---|---|---|
| A. Borrar siempre + tabla de "fechas descartadas" | Lista limpia. | Segunda tabla y no hay forma de arrepentirse sin otra pantalla. |
| B. Marca `active` para todos, sin borrar nunca | Lo más chico: reusa `ActiveSwitch` y `setRowActive`. | Un feriado cargado a mano con el día mal queda para siempre como fila oculta. Alguien va a llamar para preguntar cómo se borra. |
| **C. Importado se oculta, cargado a mano se elimina ← recomendada** | El importado oculto queda como marca: re-importar choca con su fecha y no lo revive, y se puede volver a mostrar. El manual equivocado desaparece de verdad. | Dos acciones según el origen (se explica con una etiqueta en la fila). Una política de borrado y un botón más que B. |

Si el tiempo aprieta, B es el recorte: se saca el botón Eliminar y la política de delete.

### 5.3 Qué hace "volver a traer" un año

**Recomendada: reconciliar en una sola RPC.** En una transacción: (1) elimina los `imported` de ese año
cuya fecha ya no viene en la lista; (2) inserta los nuevos con `on conflict (date) do nothing`.
Consecuencias, todas buscadas:

- No duplica (única por fecha).
- No pisa nombres editados ni revive ocultos (el conflicto no hace nada).
- No toca nunca una fila cargada a mano, ni siquiera si cae en una fecha que la fuente después publica.
- Un importado que la fuente corrió de día se va solo y entra el nuevo.
- Un importado renombrado a mano se va igual si la fuente deja de traer esa fecha: lo que se editó fue
  el nombre, y ese día ya no es feriado.

Alternativa descartada: solo `insert … on conflict do nothing` sin limpiar. Más simple, pero deja el
17 de junio de 2027 marcado como feriado después de que pase al 21, y nadie se entera.

### 5.4 Editar

La fecha **no se edita**: solo el nombre. Mover un feriado es ocultar o eliminar el viejo y agregar el
nuevo. Motivo: si se pudiera cambiar la fecha de un importado, el próximo re-importe lo traería de
vuelta en la fecha original (haría falta una columna más para recordarla). Lo hace cumplir Postgres con
el grant de columnas.

## 6. Arquitectura recomendada

### 6.1 Esquema (lo escribe el hilo principal; SQL especificado en `01-tasks.md` T1)

Tabla `public.holidays`: `id` identity, `date` única, `name` (1 a 120), `imported boolean default false`,
`active boolean default true`, `created_at`, `created_by default auth.uid()`.

- RLS solo admin. Políticas separadas porque el borrado tiene otra regla: `select`, `insert`, `update`
  con `(select private.is_admin())`; `delete` con `(select private.is_admin()) and not imported`.
- Grants por columna: `insert (date, name)`, `update (name, active)`, `delete`, `select`. Así un cliente
  no puede marcar `imported` ni cambiar la fecha.
- RPC `public.import_holidays(p_year integer, p_rows jsonb) returns jsonb`: `security definer`,
  `search_path = ''`, `private.is_admin()`, valida que todas las fechas sean de `p_year` y los nombres
  tengan largo válido, reconcilia (5.3) y devuelve `{ "added": n, "removed": n }`.
- Sin índice extra: la única de `date` sirve para los rangos.

Por qué RPC y no un `upsert` de PostgREST: la limpieza y la inserción tienen que ser atómicas, y solo
la base puede poner `imported = true`.

### 6.2 Servicio (`src/services/holidays/argentina-datos.ts`)

Interfaz `HolidaySource` con `fetchYear(year): Promise<{ date: string; name: string }[]>` y el objeto
`holidaySource` que la cumple, con el molde de `receipts.ts`. Comportamiento:

- `fetch` con `AbortSignal.timeout(8000)`, `cache: "no-store"`, URL fija con el año ya validado.
- 404 → `DomainError("holidays_not_published")`. Cualquier otro estado, timeout, error de red o JSON
  roto → `DomainError("holidays_unavailable")`.
- Valida la forma con Zod (privado del servicio, es el borde de confianza): array de 1 a 100 de
  `{ fecha: fecha de calendario que empieza con el año pedido, nombre: texto de 1 a 120 }`. `tipo` se
  ignora (si mañana agregan un tipo nuevo no se rompe). Forma inválida → `holidays_unavailable`.
- Devuelve una fila por fecha (si hubiera dos, queda la primera).

Dos códigos nuevos en `src/lib/errors.ts`:
- `holidays_unavailable`: "No pudimos traer los feriados: el servicio no responde. Probá de nuevo en unos minutos o cargalos a mano."
- `holidays_not_published`: "Todavía no están publicados los feriados de ese año. Probá más adelante o cargalos a mano."

### 6.3 Modelo, controller y actions: dentro de los archivos de Ajustes

No se crean `holidays.model.ts` ni `holidays.actions.ts`: los helpers `upsertRow`, `setRowActive`,
`save`, `toggle` y `CONSTRAINT_ERRORS` son privados de los archivos de settings y sirven tal cual.
Feriados es una pantalla más de Ajustes.

- `settings.schema.ts`: `holidaySchema` (`date` con `calendarDate`, `name` con `requiredText(…, 120)`) y
  `holidayYearSchema` (entero entre el año actual −2 y +2, el mismo margen que `calendarDate`).
- `settings.model.ts`: `listHolidays(year)`, `listActiveHolidays(from)`, `saveHolidayRow`,
  `deleteHolidayRow`, `importHolidays(year, rows)` (la RPC); `"holidays"` entra en `ActiveTable`/`WritableTable`.
- `settings.controller.ts`: `listHolidays(year)` y `listActiveHolidays()`, con `requireRole("admin")`.
- `settings.actions.ts`: `saveHoliday`, `setHolidayActive`, `deleteHoliday`, `importHolidays(year)`.
  Todas: `requireRole("admin")` → Zod → actuar → `refresh()`.
- `types.ts`: `Holiday = { id; date; name; imported; active }`.

### 6.4 Lectura para el marco

El componente `Seasons` del layout pide temporadas y feriados juntos (`Promise.all`) y el setter los
pasa al contexto, que suma `holidays: Record<string, string>` (fecha → nombre, solo activos). Ventana:
desde el 1 de enero del año pasado, tope 200 filas. `refresh()` en las actions lo actualiza, igual que
temporadas.

### 6.5 Pantalla Ajustes → Feriados (`/ajustes/feriados?anio=2027`)

- Pestaña nueva "Feriados" en `settings-nav.tsx`, después de Temporadas.
- La lista es **por año** (así queda paginada sin paginador): enlaces "‹ 2026" y "2028 ›" y el año
  grande. Sin `anio` o con uno inválido: el año actual en Argentina.
- Acción principal: **"Traer feriados de 2027"**. Al terminar, toast con el resultado ("Se agregaron
  16 feriados de 2027", "Se agregaron 2 y se quitaron 2 que cambiaron de día", "Ya estaban todos").
  Si falla, el mensaje del servidor.
- Acción secundaria: "Agregar feriado" (diálogo: día, limitado al año que se mira, y nombre).
- Cada fila: fecha larga y nombre. Importado: interruptor Visible / Oculto + Editar. A mano: etiqueta
  "Cargado a mano" + Editar + Eliminar (con confirmación).
- Texto de ayuda bajo el título: "Los feriados nacionales se traen de una lista pública. Los que se
  corren de día y los puentes se confirman durante el año: volvé a traerlos cuando se anuncien cambios.
  Lo que cargaste u ocultaste a mano no se pisa."
- Vacío: "Todavía no hay feriados de 2027. Tocá Traer feriados de 2027, o agregalos a mano."

Es la misma gramática de las otras pantallas de Ajustes: no hace falta un brief nuevo de `impeccable`;
vale el de `ajustes-actividades` y `DESIGN.md`.

### 6.6 Dónde se ve

| Lugar | Qué |
|---|---|
| Mini calendario | Número del día en `danger` con un punto debajo. Día elegido (fondo tinta): número blanco y punto blanco, el rojo sobre tinta no contrasta. Leyenda "Feriado" al lado de la de temporada, si hay alguno en la grilla visible. |
| Tira de la semana | El mismo número con punto. Sin leyenda (no hay lugar; el nombre está en el encabezado). |
| Encabezado del día | Bajo el título, "Feriado: Carnaval". En la vista del mes no va: los nombres están en la grilla. |
| Vista del mes | Escritorio: el nombre junto al número del día, en `danger`, truncado. Celular: la lista suma los feriados del mes aunque no tengan reservas, con su nombre. |
| Nombre accesible | `dayLabel` suma ", feriado: Carnaval" (marco y vista del mes). Nunca solo color: punto + texto + leyenda. |
| `DateField` | **No ahora.** `MonthGrid` queda con la prop lista, pero `DateField` vive en `views/shared` y no puede leer el contexto del panel sin invertir la dependencia; habría que pasarle los feriados desde cinco formularios. Mismo criterio que temporadas ("el selector de día todavía no la usa"). Donde más serviría es en Nueva reserva: se evalúa después del 10. |

No se agrega token de color: se usa `danger`, que ya existe. `day-view.tsx` no se toca.

## 7. Transversales

- **Autorización**: RLS admin en la tabla, `is_admin()` en la RPC, `requireRole("admin")` en cada
  controller y action. El layout ya mira el rol antes de leer (evita el bucle con `/sin-acceso`).
- **Superficie anónima**: ninguna. `anon` no tiene grants.
- **Salida a internet**: un solo host fijo, solo desde la action de importar, con timeout y respuesta
  validada. El año es un entero validado: no hay forma de armar otra URL.
- **Fechas**: todo `date` / "YYYY-MM-DD". El "año actual" sale de `todayInArgentina()`.
- **Datos personales**: no hay. El contexto de los logs lleva `action`, `actorId`, `year`, `id`.
- **Fallas**: API caída → mensaje claro y carga manual. Fecha repetida al agregar → error en el campo
  día: "Ese día ya tiene un feriado cargado. Si está oculto, volvé a mostrarlo." (por nombre de
  restricción `holidays_date_key`). Fila que ya no existe → "No encontramos ese feriado. Recargá la página."
- **Migración**: tabla nueva y función nueva; no toca nada existente. Sin datos semilla: se carga con el botón.
- **Refresco**: `refresh()` en las cuatro actions.

## 8. Preguntas abiertas

Ninguna bloquea. Para el usuario, a confirmar al aprobar:

1. ¿Va la opción C (ocultar importados, eliminar manuales) o preferís el recorte B (solo ocultar)?
2. ¿Quién actualiza `CLAUDE.md` con Feriados en la entrega 1? Propongo el hilo principal junto con la migración.

Para la clienta: nada. A lo sumo avisarle que los feriados provinciales de Mendoza los carga la oficina.

## Decisiones del usuario (2026-12-02)

- Plan aprobado; entra en la entrega 1 y quedó anotado en `CLAUDE.md`.
- **Quitar un feriado siempre lo oculta**, importado o manual. No hay delete: ni policy ni grant. La migración
  `20261202151835_holidays.sql` ya está aplicada en local con esa variante; las tareas que hablan de "eliminar"
  manuales no aplican.
- **Sin importación manual** (2026-12-02): el botón "Traer feriados" y la action `importHolidays` se sacaron. Una tarea
  programada de Vercel (`holidays-import`, función privada, `0 6 1 * *` hora argentina) importa el año en curso y el
  siguiente el 1 de cada mes con la clave de servicio; `import_holidays` acepta el rol `service_role`. Donde este plan
  y `01-tasks.md` hablan del botón o de la action, quedó reemplazado por eso.
