# 02 · Desarrollo backend: feriados (T2)

Fecha: 2026-12-02. Carril `backend`. Decisión del usuario que pisa el plan: **quitar un feriado siempre lo
oculta** (`active = false`), importado o manual. No hay delete en ningún lado (ni action, ni modelo, ni
mensaje de error, ni policy, ni grant).

## Archivos

- `src/services/holidays/argentina-datos.ts` (nuevo): `HolidaySource` + `holidaySource`, `server-only`.
- `src/lib/errors.ts`: códigos `holidays_unavailable` y `holidays_not_published`.
- `src/models/types.ts`: `Holiday`.
- `src/models/settings.schema.ts`: `holidaySchema`, `holidayYearSchema`, `HolidayInput`.
- `src/models/settings.model.ts`: `listHolidays`, `listActiveHolidays`, `saveHolidayRow`, `importHolidays`;
  `"holidays"` entra en `ActiveTable` (así `setRowActive` y `toggle` sirven tal cual).
- `src/controllers/settings.controller.ts`, `src/controllers/settings.actions.ts`.

## Contratos para el frontend

```ts
// types.ts
type Holiday = { id: number; date: string; name: string; imported: boolean; active: boolean };

// settings.schema.ts
holidaySchema      // { date: calendarDate, name: requiredText(120) }
type HolidayInput  // z.input<typeof holidaySchema> = { date: string; name: string }
holidayYearSchema  // acepta número o texto ("2027"); error: "Elegí un año entre <año-2> y <año+2>."
                   // ?anio= -> holidayYearSchema.safeParse(searchParams.anio)

// settings.controller.ts (server-only, requireRole("admin"))
listHolidays(year: number): Promise<Holiday[]>                          // activos y ocultos, por fecha
listActiveHolidays(): Promise<{ date: string; name: string }[]>         // solo activos, desde el 1/1 del año pasado, tope 200

// settings.actions.ts ('use server', requireRole("admin") -> Zod -> actuar -> refresh() si salió bien)
saveHoliday(input: HolidayInput, id?: number): Promise<ActionResult<{ id: number }>>
setHolidayActive(id: number, active: boolean): Promise<ActionResult>
importHolidays(year: number): Promise<ActionResult<{ added: number; removed: number }>>
```

- **No existe `deleteHoliday`.** "Quitar" en la pantalla = `setHolidayActive(id, false)`; "volver a mostrar" = `true`.
- `saveHoliday` sin `id` inserta fecha y nombre; con `id` **actualiza solo el nombre** (la fecha del input se ignora;
  la base ni siquiera da `update (date)`).
- Fecha repetida (oculta o no) -> `{ ok: false, fieldErrors: { date: ["Ya hay un feriado ese día."] } }`.
- Id inexistente -> "No encontramos ese feriado. Recargá la página."
- `importHolidays`: año inválido -> `invalidInput` (mensaje "Elegí un año entre X y Y.") **sin salir a internet**.
  Falla de la fuente -> `{ ok: false, message, code }` con `code` `holidays_not_published` o `holidays_unavailable`
  (el mensaje ya está en español y dice qué hacer: mostrarlo tal cual).

## Servicio

`GET https://api.argentinadatos.com/v1/feriados/{year}`, `AbortSignal.timeout(8000)`, `cache: "no-store"`, sin
headers ni parámetros propios. 404 -> `holidays_not_published`. Red caída, timeout, otro estado, JSON roto, lista
vacía o de más de 100, fecha inválida o de otro año, nombre vacío o de más de 120 -> `holidays_unavailable`.
`tipo` se ignora. Una fila por fecha (queda la primera). Nunca sube un error crudo de `fetch`.
La fuente está en el servicio; el modelo solo recibe las filas ya validadas y llama a la RPC (atómica).

## Reglas de negocio

- Reimportar un año: la RPC saca los importados que la fuente ya no trae y agrega los nuevos; no toca ocultos,
  renombrados ni cargados a mano (`on conflict (date) do nothing`). Segunda vez seguida: `{ added: 0, removed: 0 }`.
- Si la fuente falla no se escribe nada (el servicio falla antes de llamar a la RPC).
- Logs: solo `action`, `actorId`, `year` o `id`.
- `invalid_holidays` de la RPC no tiene mensaje de dominio: con las filas ya validadas por el servicio no
  debería pasar; si pasara, sale el genérico y queda logueado.

## Verificación (base local, como admin@base.local)

- `typecheck`: mis archivos limpios. Hoy falla solo por trabajo en curso del frontend
  (`src/app/(panel)/ajustes/feriados/page.tsx` importa `holidays-view`, que todavía no existe, y un `type` en
  `import-holidays-button.tsx` que `Button` no acepta). `lint`: limpio.
- No hay tsx ni servidor Next; corrí un script temporal (fuera del repo) que carga el servicio real con Node y
  llama a la RPC con sesión de admin:
  - 1999 -> `holidays_not_published` (404 real de la fuente).
  - 2026 primera vez: 20 filas; en la base quedaron **20 importados activos** (added 20, removed 0).
  - 2026 segunda y tercera vez: `{ added: 0, removed: 0 }`.
- Las actions y el modelo (cookies de sesión) solo se verificaron con typecheck, no se ejecutaron.
- Quedan en la base local los 20 feriados de 2026 como datos de demo. No se insertó nada más.

## Pedidos al hilo principal

Ninguno de esquema. Nota: `holidays_date_key` se mapea por nombre de restricción en `CONSTRAINT_ERRORS`.

---

# T2b · Importación mensual programada (2026-12-02)

Decisión del usuario que pisa lo anterior: **los feriados ya no se importan a mano.** Una tarea de Vercel corre el
día 1 de cada mes y trae el año en curso y el que viene. La Server Action `importHolidays` se eliminó.

## Archivos

- `vercel.json` (nuevo), `package.json` + `package-lock.json` (`@vercel/schedules` ^0.0.3, instalado con npm).
- `src/app/api/jobs/holidays-import/route.ts` (nuevo): `export const POST = handleSchedule(runHolidaysImport)`.
- `src/controllers/holidays-import.controller.ts` (nuevo, `server-only`): `runHolidaysImport(): Promise<void>`.
- `src/models/settings.model.ts`: `importHolidays(year, rows)` ahora usa `createAdminClient()` (no hay sesión). Se
  sacó la variante con sesión: no le quedaba ningún llamador.
- `src/controllers/settings.actions.ts`: fuera `importHolidays` y sus imports (`holidaySource`, `holidayYearSchema`).
  `holidayYearSchema` **se queda** en `settings.schema.ts`: lo usan la página y la vista (`?anio=`).
- `src/lib/supabase/admin.ts` y `src/services/holidays/argentina-datos.ts`: solo comentarios.

## Configuración (vercel.json)

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "functions": {
    "src/app/api/jobs/holidays-import/route.ts": {
      "experimentalTriggers": [{ "type": "schedule/v1beta" }]
    }
  },
  "schedules": {
    "holidays-import": {
      "schedule": "0 6 1 * *",
      "timezone": "America/Argentina/Buenos_Aires",
      "function": "api/jobs/holidays-import"
    }
  }
}
```

- Destino `function` privado: sin `path`, sin `CRON_SECRET`, sin rewrites. Sin `jitter` (Hobby fuerza 15).
- La clave de `functions` lleva el prefijo `src/` (el proyecto usa `src/`). El valor de `function` es la ruta de
  salida del build sin `.func`; los route groups no entran, y acá no hay ninguno.
- No renombrar `holidays-import`: renombrar borra la tarea y su historial.

## Reglas de negocio

- Año Y = año actual en Argentina (`todayInArgentina()`), se importan Y e Y+1, en ese orden.
- Y+1 con `holidays_not_published` (404 de la fuente): se saltea en silencio
  (`{ year, skipped: "not_published" }`). Y con 404 **no** se saltea: es un error.
- Cualquier otro error (fuente caída, JSON roto, RPC) se loguea (`year`, `name`, `code`) y, después de probar el
  otro año, se relanza: la corrida queda fallida en el historial de Vercel. Un año roto no impide el otro.
- Idempotente: la RPC no toca filas editadas, ocultas ni cargadas a mano; segunda corrida `{added:0, removed:0}`.
- Logs solo `{ year, added, removed }` o `{ year, skipped }`. Sin datos personales.
- `import_holidays` acepta `service_role` (hecho por el hilo principal). Sin pedidos de esquema.

## Verificación

- `npm run typecheck`, `npm run lint`, `npm run build`: limpios (`/api/jobs/holidays-import` figura como ruta dinámica).
- `vercel build` con CLI 65+ (`npx vercel@latest`; el 59.5.0 instalado rechaza `schedule/v1beta` en el esquema de
  `vercel.json`): OK. Salida: `.vercel/output/functions/api/jobs/holidays-import.func` con
  `experimentalTriggers: [{type: "schedule/v1beta"}]` en su `.vc-config.json`, y `config.json` con
  `schedules.holidays-import` apuntando a `api/jobs/holidays-import`. Ninguna ruta pública apunta a esa función.
- Corrida local contra la base local (script temporal fuera del repo que llama a `runHolidaysImport` con la clave de
  servicio de `.env.local`, sin imprimirla): primera corrida `{2026: 0/0}` y `{2027: added 16}`; segunda y tercera
  `{0/0}` en ambos. (2027 ya estaba cargado: se borraron sus 16 importados locales para ver el alta real.)
  La fuente tiene 16 feriados 2027 y devuelve 404 para 2028.
- No se ejecutó: la rama `not_published` ni la de error (revisadas por lectura), ni el POST HTTP a la ruta.

## Sin verificar

- Que la tarea se registre en el próximo deploy a producción: solo pasa cuando el deployment queda como actual.
  Ver con `vercel schedules list` y `vercel schedules invoke holidays-import` después de deployar.
- Que `proxy.ts` no intercepte la invocación. Su matcher cubre `/api/*` y sin sesión redirige a `/ingresar`.
  Si el planificador entra a la función sin pasar por el ruteo (lo esperable: "sin URL pública") no hay problema;
  si pasara por el proxy, la corrida daría 307 en el historial. Si pasa, excluir `api/jobs` del matcher.
- `handleSchedule` solo valida headers, no autentica: la privacidad depende de que Vercel no exponga la ruta.
