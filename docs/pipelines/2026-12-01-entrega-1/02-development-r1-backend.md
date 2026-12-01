# 02 · Desarrollo R1 · backend de ajustes (T8)

## Archivos
- `src/models/settings.model.ts` (`server-only`, cliente de sesión; RLS admin es la barrera real). Lecturas: `listActivities`, `listExtras`, `listAccounts`, `listSeasons` (temporadas por `starts_on` con sus horarios embebidos, `startTime` "HH:MM" vía `formatTime`; horarios ordenados en TS por nombre de actividad y hora). Escrituras: `saveActivityRow/ExtraRow/SeasonRow/AccountRow(valoresParseados, id?)` (insert sin id, update con id; devuelven el id o `null` si no existe), `setRowActive(tabla, id, active)`, `insertScheduleSlot`, `deleteScheduleSlot`, `deleteSeasonRow` (los dos últimos y `setRowActive` devuelven `false` si no existe). Listas con tope de 200, orden por nombre/etiqueta/`starts_on` + `id`.
- `src/controllers/settings.controller.ts`: las cuatro listas, cada una con `requireRole('admin')`.
- `src/controllers/settings.actions.ts`: las diez actions con las firmas del encargo. Helpers privados `save` (parsea con el esquema de T4, valida el id, escribe), `toggle`, `writeFailure`, `notFound`.

## Reglas implementadas (T8)
- Toda action arranca con `requireRole('admin')` y valida con el esquema de T4 (los esquemas ya convierten pesos a centavos; plata entra y sale en centavos enteros).
- Restricciones a `fieldErrors`, buscando el **nombre de la restricción** dentro del mensaje de PostgREST (PostgREST no expone la restricción en un campo aparte): `activities_name_key`/`extras_name_key` → `name`; `seasons_no_overlap` (23P01) → `startsOn`; `schedule_slots_unique` → `startTime`; FKs `schedule_slots_season_id_fkey`/`_activity_id_fkey` (23503) → `seasonId`/`activityId` ("ya no existe, recargá"). Un solo mapa (`CONSTRAINT_ERRORS`) y una sola función; lo demás va a `failure()` (log con ids, mensaje genérico).
- Id inexistente o inválido (update, activar/desactivar, quitar horario, borrar temporada) → "No encontramos esa actividad/ese adicional/…. Recargá la página." Sin crash.
- `refresh()` después de cada mutación, fuera del `try` (si no, un fallo de refresh se confundiría con un error de guardado).
- Logs: `action`, `actorId`, ids. Nunca nombres, alias ni CBU. `created_by` no se envía (lo pone la base).
- Cambiar un precio no toca reservas: las reservas copian el precio al crearse (M3).
- No se borran actividades, adicionales ni cuentas (no hay grant de delete): se desactivan.

## Verificado a mano contra el stack local (ruta temporal ya borrada, datos de prueba borrados con `docker exec ... psql`; recuento final igual al de antes)
Actividad: alta (12.500 → 1250000, tarifa 3000 → 300000), edición (13.000,50 → 1300050, cupo 12), desactivar (`active=false`), nombre repetido con otras mayúsculas/espacios → `fieldErrors.name`, Zod inválido (nombre vacío, precio "abc"), id inexistente y id negativo. Adicional: alta y nombre repetido. Cuenta: alta (alias a minúsculas, cbu null) y sin alias ni CBU → error en `alias`. Temporada: alta, solapada → `startsOn`, actualizarse a sí misma (rango más corto) OK. Horarios: dos altas, repetido → `startTime`, actividad inexistente → `activityId`, hora inválida; `listSeasons` los devuelve ordenados con `activityName` y "HH:MM"; quitar inexistente; `deleteSeason` borra en cascada los horarios (el recuento de `schedule_slots` vuelve al de antes) y borrar de nuevo da "No encontramos esa temporada".
- Limitación de la verificación: `refresh()` solo existe dentro de una Server Action real, así que en la ruta temporal lanzó después de que la escritura se había hecho (verificado leyendo con las listas). Los caminos de error, que no llegan a `refresh`, devolvieron el `ActionResult` real. `requireRole` con un no admin no se re-probó acá (cubierto en R0).
- `npm run typecheck` y `npm run lint` limpios.

## Atajos conocidos
- Horarios de una temporada sin paginar (decenas como mucho; comentado en el modelo).
- `upsertRow` castea `from(table)` y `values as never`: el tipado genérico de supabase-js no resuelve tablas por parámetro; los valores sí van tipados con `TablesInsert<T>` en los cuatro llamadores.
- Un horario puede cargarse para una actividad desactivada (no hay regla pedida).

## Pedidos al hilo principal
Ninguno de esquema ni de contratos compartidos.
