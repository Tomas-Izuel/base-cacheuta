# 03 · Revisión R1 · Ajustes (T8 backend + T9 frontend)

## Veredicto: CHANGES REQUESTED

El backend está para commitear tal cual. Lo que frena es del frontend y es todo DRY (la primera
directiva de `CLAUDE.md`): R1 creó primitivas buenas pero las dejó en `src/views/settings/`, y en
el árbol ya hay una segunda y una tercera versión de lo mismo. Son movidas de archivo, no reescrituras.

## Alcance revisado

Sin commits todavía en la rama: se revisaron los archivos del árbol de trabajo, no un diff.

- Backend: `src/models/settings.model.ts` (166), `src/models/settings.schema.ts` (55),
  `src/controllers/settings.controller.ts` (24), `src/controllers/settings.actions.ts` (167).
- Frontend: `src/views/settings/**` (15 archivos, 908 líneas), las cinco `page.tsx` de
  `src/app/(panel)/ajustes/`, `src/app/(panel)/error.tsx`, `src/app/not-found.tsx`,
  `src/views/panel/settings-nav.tsx`, `src/views/panel/nav-links.tsx`.
- Referencia: `supabase/migrations/20261201211009_settings.sql` (M2, ya commiteada).
- `npm run typecheck` y `npm run lint`: limpios en todo el árbol (incluye lo que está en vuelo).

## Hallazgos

### 1. Major · `pesosText` es la segunda versión de un helper de plata, y ya existe la otra
`src/views/settings/pesos-text.ts:4` hace `formatMoney(cents).replace(/[$\s]/g, "")`.
`src/views/payments/payment-form.tsx:38` hace `formatMoney(balanceCents).replace(/[^\d.,]/g, "")`
para lo mismo (precargar un `MoneyField`).
- Falla concreta: el día que cambie `formatMoney` o `parseMoneyCents` (por ejemplo, signo para
  negativos), una de las dos regex queda desalineada y un formulario precarga un texto que su
  propio esquema rechaza al guardar sin tocar nada.
- Arreglo: una sola función al lado de `formatMoney` y `parseMoneyCents` en `src/lib/money.ts`
  (es la inversa de `parseMoneyCents`), borrar `pesos-text.ts`, y que `activity-dialog.tsx:19,21`
  y `extra-dialog.tsx:17` la importen de ahí. `payment-form.tsx:38` la adopta el hilo de pagos.

### 2. Major · `FormDialog`/`DialogForm` y `ActiveToggle` son la tercera copia del mismo patrón
- `src/views/settings/form-dialog.tsx:21-80` repite el esqueleto de
  `src/views/users/create-user-dialog.tsx:49-110` y de `src/views/guides/guide-dialog.tsx`
  (Dialog sin cruz, título 1.25rem, `FormAlert`, pie con Cancelar + `SubmitButton`, mismas clases).
- `src/views/settings/active-toggle.tsx:13-64` repite `src/views/users/user-row.tsx:36-97` y
  `src/views/guides/guide-row.tsx` (Desactivar con `ConfirmDialog`, Reactivar directo, toast).
- `SettingsList` (`settings-list.tsx:6-8`) es el mismo `ul.glass-flat divide-y…` de
  `src/views/users/users-view.tsx:21`.
- Falla concreta: ya divergieron. En Ajustes un error al desactivar sale en un toast que se va
  solo; en Usuarios y Guías sale en un `FormAlert` fijo bajo la fila. La misma acción, tres
  pantallas de la misma sección, dos comportamientos. Guías además baja el contraste de lo
  inactivo con `opacity-80`, justo lo que `SettingsRow` evita.
- Arreglo: mover `form-dialog.tsx` y `active-toggle.tsx` a `src/views/shared/` (solo cambia la
  ruta de los imports; no llevan nada propio de Ajustes). El hilo principal decide cuándo
  Usuarios y Guías los adoptan, pero la primitiva tiene que quedar donde se la encuentra. El
  propio log de T9 lo reconoce ("podrían servirle a Usuarios y Guías").

### 3. Minor · "Inactiva" en un adicional, y una prop que nadie usa
`src/views/settings/settings-list.tsx:17` tiene `inactiveLabel = "Inactiva"` y ningún llamador la
pasa. `src/views/settings/extras-view.tsx:26` muestra entonces "Almuerzo · Inactiva" (el adicional
es masculino). O `extras-view` pasa `inactiveLabel="Inactivo"`, o se saca la prop y se usa una
palabra que sirva para los tres.

### 4. Minor · Error de una acción de fila en un toast
`active-toggle.tsx:34`, `slot-chip.tsx:29`, `delete-season-button.tsx:18`: si la action falla, el
mensaje ("No encontramos esa actividad. Recargá la página.") vive unos segundos en un toast. Para
alguien de más de 50 que mira el teclado, desaparece antes de leerlo y la fila queda igual, sin
explicación. Se resuelve junto con el hallazgo 2 al unificar con el `FormAlert` de `user-row`.

### 5. Minor · Fecha larga reimplementada en la vista
`src/views/settings/seasons-view.tsx:15-17` vuelve a escribir el "mediodía UTC" que ya es
`toUtcNoon` en `src/lib/dates.ts:12` y arma su propio `Intl.DateTimeFormat`. Va en `lib/dates.ts`
al lado de `formatDayLong` y `formatMonth`.

### 6. Minor · Cupo sin tope: un número enorme da el error genérico
`src/models/settings.schema.ts:7`: `wholeNumber` no tiene máximo y `capacity` es `integer`.
Cupo "3000000000" pasa Zod, Postgres responde 22003 y la pantalla dice "No se pudo guardar.
Probá de nuevo…" arriba del formulario, sin marcar el campo. Un máximo razonable con su mensaje.

### 7. Minor · Nombre accesible de los botones de fila
"Editar" lleva `aria-label` con el nombre de la fila; "Desactivar", "Reactivar"
(`active-toggle.tsx:42,50`) y "Eliminar" (`delete-season-button.tsx:25`) no: un lector de pantalla
oye "Desactivar" N veces. Y `season-dialog.tsx:47-48` tiene texto visible "Editar fechas" con
`aria-label="Editar Verano 2027"`: el nombre accesible no contiene el texto visible (WCAG 2.5.3),
y el diálogo también edita el nombre, así que "Editar" a secas es más cierto.

### 8. Nits
- `slot-chip.tsx:23`: `formatTime` sobre una hora que el modelo ya devuelve como "HH:MM".
- `seasons-view.tsx:59` reordena por hora lo que `settings.model.ts:104` ya ordenó; el orden por
  nombre de actividad del modelo no lo usa nadie. Queda uno de los dos.
- El tipo `Season & { slots: … }` está escrito tres veces (`settings.model.ts:81`,
  `settings.controller.ts:16`, `seasons-view.tsx:13`); un alias en `models/types.ts`.
- `form-dialog.tsx:55,63`: `pendingLabel` nunca se pasa.
- `seasons-view.tsx:56-61`: si todas las actividades están inactivas y la temporada no tiene
  horarios, queda un encabezado con una lista vacía, sin texto.
- `settings.model.ts:13`: el comentario dice que el tope evita el truncado silencioso, pero el
  tope de 200 también trunca en silencio. Está aceptado en T8; que el comentario lo diga.
- `settings-nav.tsx:22`: con seis pestañas a 390 px la activa (Usuarios, Guías) puede quedar fuera
  de la vista, sin indicio de que la fila se desliza.

## Bloqueantes (antes del commit)

1. `src/views/settings/pesos-text.ts:4` → a `src/lib/money.ts`; actualizar
   `activity-dialog.tsx:12,19,21` y `extra-dialog.tsx:12,17`.
2. `src/views/settings/form-dialog.tsx` y `src/views/settings/active-toggle.tsx` →
   `src/views/shared/`; actualizar los imports de los cinco diálogos y las tres vistas.
3. `src/views/settings/settings-list.tsx:17` / `extras-view.tsx:26`: "Inactiva" en adicionales.

Los hallazgos 4 a 7 conviene resolverlos en la misma pasada; no frenan solos.

## Lo que está bien

- Autorización: las diez actions y las cuatro lecturas arrancan con `requireRole('admin')`, que
  lee el rol de `app_users` y aplica el cambio obligatorio de contraseña; las páginas pasan todas
  por el controller. RLS de M2 es admin-only con grants por columna y `created_by` fuera del
  grant. Ninguna `page.tsx` importa `@supabase/*`; las vistas no tocan modelos de datos.
- `settings.actions.ts`: `'use server'` en la línea 1, solo exporta funciones async, valida el id
  aparte, `refresh()` fuera del `try`. Los errores de restricción se mapean por nombre de
  restricción al campo correcto y llegan bajo el input vía `useActionForm`; `seasonId`/`activityId`
  suben a la alerta del formulario. Nunca se devuelve `err.message`.
- Plata: centavos enteros de punta a punta, `MoneyField` + `money()` + `Money`; nunca centavos
  crudos en pantalla. La ida y vuelta "1300050 → 13.000,50 → 1300050" cierra.
- Logs con `action`, `actorId` e ids; sin nombres, alias ni CBU. Títulos y URLs sin datos.
- Fechas de calendario formateadas a mediodía UTC: no se corren de día.
- `error.tsx` usa `retry`, que es la API vigente en Next 16.4 (verificado en
  `node_modules/next/dist/docs`). `refresh` existe en `next/cache`.
- Confirmación en desactivar, quitar horario y eliminar temporada, con texto que dice qué pasa.
  Botones de 44 px, texto de 16 px, lo inactivo sin opacidad. Sin tests, sin migraciones tocadas,
  sin nada fuera de la entrega 1.

## No verificado

- No se levantó la app ni se midió contraste: `globals.css` y `src/components/ui/**` están en
  pleno restyle por otro agente, así que cualquier medición hoy no vale para el commit.
- No se probó una sesión no admin contra PostgREST; se leyó la política de M2 y `requireRole`.
- No se cargaron los skills de Supabase ni `impeccable`: la migración ya estaba commiteada y
  revisada, y la UI se juzgó contra las reglas de `CLAUDE.md` y del agente.
