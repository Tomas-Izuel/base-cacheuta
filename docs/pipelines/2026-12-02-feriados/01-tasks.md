# 01 · Tareas: feriados

Ver `00-plan.md`. Nadie escribe tests. Verificación de cada tarea: `npm run typecheck` y `npm run lint`.
Los agentes de desarrollo no escriben migraciones ni tocan `src/lib/database.types.ts`.

Orden: **T0 → T1 → (T2 backend ∥ T3 y T4 frontend)**. T3 y T4 son del mismo carril y no comparten archivos.

---

## T0 · Commitear temporadas (hilo principal) — bloquea a T4

El cambio de temporadas sin commitear toca los mismos archivos que T4. Tiene que estar revisado y
commiteado antes de que arranque el frontend. Si hay cambios pedidos por la revisión, van antes.

## T1 · Esquema `holidays` (carril `schema`, **hilo principal**)

Skills: `supabase:supabase`, `supabase:supabase-postgres-best-practices`.
Archivo: migración nueva creada con `supabase migration new holidays`. Después `npm run db:types`.

Contenido que tiene que tener (especificación, la escribe el hilo principal):

```sql
-- Feriados del calendario. Solo admin. Los importados se ocultan (active = false), no se borran:
-- la fila oculta es lo que impide que vuelvan al re-importar. Los cargados a mano sí se eliminan.
create table public.holidays (
  id bigint generated always as identity primary key,
  date date not null check (date between date '2000-01-01' and date '2100-12-31'),
  name text not null check (length(btrim(name)) between 1 and 120),
  -- Solo la RPC de importación lo pone en true: queda fuera de los grants de columna.
  imported boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id),
  constraint holidays_date_key unique (date)
);

alter table public.holidays enable row level security;

create policy holidays_select on public.holidays for select to authenticated
  using ((select private.is_admin()));
create policy holidays_insert on public.holidays for insert to authenticated
  with check ((select private.is_admin()));
create policy holidays_update on public.holidays for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
create policy holidays_delete on public.holidays for delete to authenticated
  using ((select private.is_admin()) and not imported);

grant select on public.holidays to authenticated;
-- La fecha no se edita y imported no se toca desde afuera.
grant insert (date, name), update (name, active), delete on public.holidays to authenticated;

-- Trae (o vuelve a traer) los feriados de un año. Atómico: saca los importados que la fuente ya no
-- publica y agrega los nuevos. No toca nombres editados, ocultos ni filas cargadas a mano.
create function public.import_holidays(p_year integer, p_rows jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_removed integer;
  v_added integer;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if jsonb_typeof(p_rows) is distinct from 'array'
     or jsonb_array_length(p_rows) not between 1 and 100
     or exists (
       select 1 from jsonb_to_recordset(p_rows) as r(date date, name text)
       where r.date is null or extract(year from r.date) <> p_year
          or length(btrim(coalesce(r.name, ''))) not between 1 and 120
     )
  then raise exception 'invalid_holidays'; end if;

  delete from public.holidays h
  where h.imported
    and h.date >= make_date(p_year, 1, 1) and h.date < make_date(p_year + 1, 1, 1)
    and not exists (select 1 from jsonb_to_recordset(p_rows) as r(date date) where r.date = h.date);
  get diagnostics v_removed = row_count;

  insert into public.holidays (date, name, imported)
  select distinct on (r.date) r.date, btrim(r.name), true
  from jsonb_to_recordset(p_rows) as r(date date, name text)
  order by r.date
  on conflict (date) do nothing;
  get diagnostics v_added = row_count;

  return jsonb_build_object('added', v_added, 'removed', v_removed);
end;
$$;

revoke execute on function public.import_holidays(integer, jsonb) from public, anon;
grant execute on function public.import_holidays(integer, jsonb) to authenticated;
```

Aceptación (a mano, en la base local):
- Como admin: importar dos veces la misma lista → la segunda devuelve `added 0, removed 0`.
- Ocultar un importado y re-importar → sigue oculto. Renombrarlo y re-importar → conserva el nombre.
- Re-importar con una fecha menos → ese importado desaparece; una fila manual del mismo año queda.
- Una fecha de otro año en `p_rows` → `invalid_holidays`, sin cambios.
- `delete` de un importado por la API → 0 filas. `update` de `date` o de `imported` → permiso denegado.
- Como `guide` o `anon`: no lee ni escribe; la RPC responde `not_authorized` o permiso denegado.
- `supabase db advisors` sin avisos nuevos.

También en T1: sumar Feriados a `CLAUDE.md` (entrega 1 y reglas del dominio) si el usuario lo aprueba.

---

## T2 · Backend de feriados (carril `backend`, `senior-backend-engineer`)

Skills: `supabase:supabase`, `supabase:supabase-postgres-best-practices`, `ponytail:ponytail`.
Depende de T1 (tipos generados).

**Archivos propios**
- `src/services/holidays/argentina-datos.ts` (nuevo)
- `src/models/settings.schema.ts`, `src/models/settings.model.ts`, `src/models/types.ts`
- `src/controllers/settings.controller.ts`, `src/controllers/settings.actions.ts`
- `src/lib/errors.ts`

**No tocar**: `src/views/**`, `src/app/**`, `supabase/**`, `src/lib/database.types.ts`, `src/lib/seasons.ts`.

**Contratos que entrega** (los consume el frontend; descritos, no codeados)

- `types.ts`: `Holiday = { id: number; date: string; name: string; imported: boolean; active: boolean }`.
- `settings.schema.ts`:
  - `holidaySchema`: `date` con `calendarDate("Elegí el día del feriado.")`, `name` con
    `requiredText("Ingresá el nombre del feriado, por ejemplo Carnaval.", 120)`. Tipo `HolidayInput`.
  - `holidayYearSchema`: entero entre el año actual en Argentina −2 y +2, con mensaje
    "Elegí un año entre <min> y <max>." Se exporta: la página lo usa para leer `?anio=`.
- `settings.controller.ts` (ambos con `requireRole("admin")`):
  - `listHolidays(year: number): Promise<Holiday[]>`: todos los del año (activos y ocultos), por fecha.
  - `listActiveHolidays(): Promise<{ date: string; name: string }[]>`: solo activos, desde el 1 de enero
    del año pasado, por fecha, tope 200 (comentario `shortcut:` como en `LIST_LIMIT`).
- `settings.actions.ts`:
  - `saveHoliday(input: HolidayInput, id?: number): Promise<ActionResult<{ id: number }>>`. Con el helper
    `save`. Sin `id` inserta fecha y nombre; con `id` **actualiza solo el nombre** (la fecha del input se ignora).
  - `setHolidayActive(id: number, active: boolean): Promise<ActionResult>`. Con el helper `toggle`.
  - `deleteHoliday(id: number): Promise<ActionResult>`. Molde de `deleteSeason`. 0 filas (no existe o es
    importado, lo frena RLS) → "No encontramos ese feriado. Recargá la página."
  - `importHolidays(year: number): Promise<ActionResult<{ added: number; removed: number }>>`.
- `errors.ts`: códigos `holidays_unavailable` y `holidays_not_published` con los textos de `00-plan.md` 6.2.
- `CONSTRAINT_ERRORS`: `holidays_date_key` → campo `date`, "Ese día ya tiene un feriado cargado. Si está
  oculto, volvé a mostrarlo."

**Servicio** (`00-plan.md` 6.2): interfaz `HolidaySource` + objeto `holidaySource`, `import "server-only"`.
Timeout de 8 s con `AbortSignal.timeout`, `cache: "no-store"`, esquema Zod privado para la respuesta,
`tipo` ignorado, una fila por fecha. Todo lo que no sea una lista válida se traduce a uno de los dos
`DomainError`; nunca sube un error crudo de `fetch`.

**Aceptación**
- Las cuatro actions: `requireRole("admin")` primero, después Zod, después actuar, y `refresh()` solo si salió bien.
- `importHolidays`: año fuera de rango → error sin salir a internet. 404 de la fuente → `holidays_not_published`.
  Timeout, red caída, 500, JSON roto, lista vacía, fecha de otro año → `holidays_unavailable`. En ningún
  caso se escribe en la base. Éxito → `{ added, removed }` de la RPC.
- Importar dos veces seguidas: la segunda devuelve `{ added: 0, removed: 0 }` y no cambia nada.
- `saveHoliday` con fecha repetida → `fieldErrors.date` con el mensaje de arriba.
- `listActiveHolidays` no devuelve ocultos.
- El modelo es lo único que importa `@/lib/supabase/server`; el servicio no toca Supabase.
- Logs: solo `action`, `actorId`, `year` o `id`.

**No hacer**: archivos `holidays.model.ts` / `holidays.actions.ts` nuevos; guardar `tipo`; reintentos;
caché de la respuesta; cambiar `calendar_range`, `day_schedule` o `schedule.*`; tests.

---

## T3 · Ajustes → Feriados (carril `frontend`, `frontend-react-craftsman`)

Skills: `impeccable` (seguir `DESIGN.md` y `.impeccable/surfaces/src-app-panel-ajustes-actividades-page-tsx.md`;
no se abre dirección visual nueva), `ponytail:ponytail`.
Depende de los contratos de T2.

**Archivos propios**
- `src/app/(panel)/ajustes/feriados/page.tsx` (nuevo)
- `src/views/settings/holidays-view.tsx`, `holiday-dialog.tsx`, `import-holidays-button.tsx` (nuevos)
- `src/views/settings/delete-season-button.tsx` (extenderlo, ver abajo) y `seasons-view.tsx` solo para adaptar su uso
- `src/views/panel/settings-nav.tsx`
- `src/views/shared/active-switch.tsx`

**No tocar**: los archivos de T4, `src/models/**`, `src/controllers/**`, `src/services/**`.

**Qué hace** (`00-plan.md` 6.5)
- Página: lee `anio` de `searchParams` (precedente: `guias/liquidacion/page.tsx`), lo valida con
  `holidayYearSchema`; inválido o ausente → año actual (`todayInArgentina()`). Llama `listHolidays(year)` y
  renderiza la vista. `metadata.title = "Feriados"`. No importa `@supabase/*`.
- Pestaña "Feriados" después de "Temporadas".
- Vista con `PageContainer`, `SettingsNav`, `PageHeader`, `SettingsList`/`SettingsRow`/`RowDetail`, `EmptyState`.
  Navegación de año con enlaces `?anio=`, sin pasar del rango del esquema.
- Botón "Traer feriados de <año>" con estado pendiente y toast según `added`/`removed` (textos en 6.5).
- Diálogo de alta y edición con `FormDialog` + `useActionForm` + `holidaySchema`: `DateField` con `min`/`max`
  del año que se mira y `TextField` para el nombre. Al editar, el día se muestra como texto, no como campo.
- Fila importada: `ActiveSwitch` con `setHolidayActive` + Editar. Fila manual: etiqueta "Cargado a mano" +
  Editar + Eliminar.
- `ActiveSwitch`: sumar etiquetas opcionales (por defecto las de hoy) para decir "Visible" / "Oculto".
  Texto de confirmación al ocultar: "Deja de marcarse en el calendario. Si volvés a traer los feriados,
  sigue oculto. Lo podés volver a mostrar cuando quieras."
- Eliminar: `DeleteSeasonButton` casi sirve; se generaliza (action y textos por props) y lo usan temporadas
  y feriados. No se escribe un segundo botón de borrar.

**Aceptación**
- Cada error de campo aparece bajo su input con `aria-describedby` / `aria-invalid`, incluido el de fecha
  repetida que devuelve el servidor.
- Si la fuente falla, se lee el mensaje del servidor tal cual y el botón vuelve a quedar disponible.
- Después de traer, agregar, editar, ocultar o eliminar, la lista y el calendario del marco se actualizan sin recargar.
- Funciona a 360 px de ancho; objetivos táctiles de 44 px; teclado completo.
- Un usuario que no es admin termina en `/sin-acceso` (lo hace el controller).

**No hacer**: paginador, buscador, importación de varios años a la vez, mostrar `tipo`, tests.

---

## T4 · Feriados en el calendario (carril `frontend`, `frontend-react-craftsman`)

Skills: `impeccable` (briefs `src-app-panel-layout-tsx.md`, `src-app-panel-dia-fecha-page-tsx.md`,
`src-app-panel-calendario-mes-page-tsx.md`), `ponytail:ponytail`.
Depende de T0 y del contrato `listActiveHolidays` de T2.

**Archivos propios**
- `src/app/(panel)/layout.tsx`
- `src/views/panel/booking-counts.tsx`, `mini-calendar.tsx`, `week-strip.tsx`
- `src/views/shared/month-grid.tsx`
- `src/views/day/agenda-header.tsx`
- `src/views/calendar/month-view.tsx`

**No tocar**: `src/views/day/day-view.tsx`, `src/views/shared/date-field.tsx`, `src/lib/seasons.ts`,
`src/app/globals.css` (se usa el token `danger` que ya existe), `schedule.*`, los archivos de T3.

**Qué hace** (`00-plan.md` 6.4 y 6.6)
- Layout: el componente que hoy lee temporadas pide también `listActiveHolidays()` en el mismo
  `Promise.all`, dentro de la misma guarda de rol, y le pasa al setter un `Record<fecha, nombre>`.
- Contexto `Calendar`: suma `holidays: Record<string, string>` (vacío por defecto) y el setter existente lo carga.
  No se crea un segundo contexto ni un segundo setter.
- `dayLabel`: cuarto dato opcional, el nombre del feriado → "…, feriado: Carnaval".
- `MonthGrid`: prop opcional para marcar un día como feriado (número en `danger` + punto). Con el día
  elegido, número y punto en blanco. `DateField` no la pasa.
- Mini calendario: marca + leyenda "Feriado" junto a la de temporada, solo si hay alguno en la grilla visible.
- Tira de la semana: la misma marca.
- Encabezado: en vista día, línea "Feriado: <nombre>" bajo el título, fuera del `h1`, que entra con la
  misma animación que el título. En vista mes, nada.
- Vista del mes: pasa a `"use client"` y lee el contexto. Escritorio: nombre junto al número, truncado.
  Celular: la lista incluye los feriados del mes aunque no tengan reservas, y el texto de arriba pasa a
  "Los días con reservas y los feriados. Tocá uno para ver sus salidas." Su `dayLabel` local suma el feriado.

**Aceptación**
- 2027-02-08 con feriados cargados: número rojo con punto en el mini calendario y la tira; "Feriado: Carnaval"
  en `/dia/2027-02-08`; el nombre en `/calendario/2027-02`; lector de pantalla lo anuncia en los tres.
- Un feriado oculto no se marca en ningún lado.
- Feriado + temporada + insignia de reservas + hoy + elegido conviven sin taparse. Contraste AA del número
  rojo sobre blanco y sobre la banda de temporada.
- Los días de meses vecinos que muestra la grilla también se marcan.
- Navegar entre días y meses no dispara lecturas nuevas por feriados.
- Otro rol que no sea admin: el marco no pide feriados (misma guarda que temporadas).
- `page.tsx` y `layout.tsx` siguen sin importar `@supabase/*`; ninguna vista importa modelos.

**No hacer**: token de color nuevo, toast de feriado, feriados en `DateField`, tocar `calendar_range` o
`getMonthBookingCounts`, `src/lib/holidays.ts` (alcanza con `holidays[date]`), tests.

---

## Recorte si la fecha aprieta (en este orden)

1. Nombre en la vista del mes (T4 sin `month-view.tsx`).
2. Tira de la semana.
3. Eliminar manuales (opción B de `00-plan.md` 5.2: se saca `deleteHoliday`, el botón y la política de delete).
