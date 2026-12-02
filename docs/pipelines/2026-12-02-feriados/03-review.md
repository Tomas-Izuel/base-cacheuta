# 03 · Revisión: feriados

Fecha: 2026-12-02. Diff sin commitear contra `f83ecfd`, más los archivos sin seguimiento.

## Veredicto: CHANGES REQUESTED

Dos bloqueantes, los dos chicos y del hilo principal (migración y `CLAUDE.md`). El código de los carriles de
desarrollo está bien: no hay nada que devolverles como bloqueante.

## Qué revisé

`git diff --stat HEAD`: 20 archivos, +441 −66. Sin seguimiento: la migración `20261202151835_holidays.sql`,
`src/services/holidays/`, `src/controllers/holidays-import.controller.ts`, `src/app/api/jobs/holidays-import/route.ts`,
`vercel.json`, `src/app/(panel)/ajustes/feriados/`, y las tres vistas `src/views/settings/holiday*.tsx`.

Corrí:

- `npm run typecheck`, `npm run lint`, `npm run build`: los tres limpios. `/api/jobs/holidays-import` sale como ruta dinámica.
- `POST` y `GET` sin sesión a `http://localhost:3100/api/jobs/holidays-import`: 307 a `/ingresar` (lo corta `proxy.ts`).
- La RPC `import_holidays` en la base local, con `p_rows = '[]'` dentro de una transacción con `rollback` (no escribe
  nada; la tabla quedó en 36 filas): ver B1.
- Grants y políticas reales de `public.holidays` desde el catálogo.

No corrí: un `POST` con sesión y encabezados `ce-*` falsos (habría ejecutado la importación), ni un deploy a Vercel.

## Bloqueantes

### B1 · La verificación de rol de `import_holidays` falla abierta con NULL (blocker)

`supabase/migrations/20261202151835_holidays.sql:41` y `:71`.

```sql
if not (private.is_admin() or (select auth.jwt() ->> 'role') = 'service_role') then
```

Si el JWT no trae el claim `role`, la comparación da NULL; `false or NULL` es NULL, `not NULL` es NULL y el `if` no
entra: **no levanta `not_authorized`**. Lo medí en la base local, con rol de base `authenticated`:

| Claims | Resultado |
|---|---|
| `{"sub": …, "role": "authenticated"}` | `not_authorized` (bien) |
| `{"sub": …, "role": "authenticated", "user_metadata": {"role": "service_role"}}` | `not_authorized` (bien: no mira metadata) |
| `{"sub": …}` sin `role`, o sin claims | **pasa** la autorización (llega a `invalid_holidays`) |
| rol `anon` | `permission denied` (bien) |

Hoy no se puede explotar por PostgREST: un JWT sin `role` entra como `anon`, que no tiene `execute`, y Supabase Auth
siempre emite `role`. Pero es una función `security definer` que borra filas, y su única defensa en el cuerpo queda
abierta ante un NULL. Además el grant a `authenticated` ya no tiene quien lo use: la action `importHolidays` se sacó
y el único llamador es la tarea, con la clave de servicio. Mientras exista, un admin puede llamar la RPC directo por
PostgREST con una lista de una fila y borrar todos los importados de un año, que es justo lo que "nunca se borra"
quería evitar.

Arreglo (hilo principal, en la misma migración, que todavía no está commiteada; después `supabase db reset` o
re-aplicar en local):

- Línea 71: `grant execute … to service_role` solamente (sacar `authenticated`).
- Línea 41: sacar la rama `private.is_admin()` y hacer la comparación a prueba de NULL:
  `if coalesce((select auth.jwt() ->> 'role'), '') <> 'service_role' then raise exception 'not_authorized'; end if;`
- Regenerar `src/lib/database.types.ts` no hace falta (la firma no cambia).

### B2 · `CLAUDE.md` describe la importación que se sacó (blocker)

`CLAUDE.md:148-150`: "Ajustes → Feriados trae un año de ArgentinaDatos […]". Eso es el botón que el usuario eliminó.
El contrato manda sobre los agentes: el próximo que lo lea reconstruye el botón y la action. Tampoco dice que existe
una tarea programada ni que `import_holidays` corre con la clave de servicio.

Arreglo (hilo principal): reemplazar ese punto por lo decidido: una tarea programada de Vercel (`holidays-import`,
función privada, día 1 de cada mes a las 06:00 hora argentina) trae el año en curso y el siguiente con la clave de
servicio; no hay importación manual; reconcilia igual que antes. Conviene sumar una línea en "Stack" o "Transversal":
es la única tarea programada del sistema.

## Foco 1 · Seguridad de la ruta programada

**Conclusión: no es invocable públicamente; no es bloqueante.** Queda una verificación obligatoria después del primer
deploy (M1).

- **En Vercel.** La documentación de Schedules (`vercel.com/docs/schedules/handle-runs`, leída hoy) dice: "A function
  target runs a Vercel Function that has no public URL. Only Vercel's scheduler can invoke it, so you don't need to
  check a secret." El README del paquete usa de ejemplo una ruta de App Router (`app/api/cleanup/route.ts`) con la
  misma forma de `vercel.json` que la nuestra. `vercel.json` cumple las reglas: `schedule/v1beta` es el único trigger,
  no hay rewrites ni rutas hacia la función, la clave de `functions` lleva `src/` y `function` es la ruta de salida.
  El agente de backend reporta que en `.vercel/output/config.json` ninguna ruta apunta a la función; no lo pude repetir
  (`.vercel/` ya no está). **No está verificado en un deployment real**, ni por mí ni por el agente.
- **`handleSchedule` no autentica.** Leí `node_modules/@vercel/schedules/dist/index.js:277-329`: solo exige que
  existan diez encabezados `ce-*` con valores de forma válida. Cualquiera los puede escribir a mano.
- **Fuera de Vercel (`next dev`, `next start`).** La ruta es un `POST` común. Sin sesión: 307 a `/ingresar`, medido.
  Con la sesión de **cualquier** usuario (hoy solo admins tienen pantallas, pero los roles de guía existen) y los
  encabezados falsos, corre la importación con la clave de servicio. Lo afirmo por lectura (`src/lib/supabase/proxy.ts`
  deja pasar con claims válidos y `route.ts` no mira el rol); no lo ejecuté para no tocar datos. El daño posible es
  bajo: la fuente es fija, no entra ningún dato del pedido, y la RPC es idempotente. Producción es Vercel, así que
  queda como defensa en profundidad, no como bloqueante.
- **`proxy.ts`.** Su matcher cubre `/api/*`. Si el planificador invocara pasando por el ruteo, la corrida daría 307 y
  no importaría nada. La documentación no lo aclara para Next. **No excluir `api/jobs` del matcher "por las dudas"**:
  esa sesión es hoy la única barrera de la ruta fuera de Vercel, y sacarla la dejaría anónima.
- **Clave de servicio en la RPC.** Un JWT de usuario no llega a la rama `service_role`: el claim `role` lo firma
  Supabase, y la RPC no mira `user_metadata` ni `app_metadata` (medido, tabla de B1). El hueco es el NULL de B1.
- `createAdminClient` se importa solo desde `users.model.ts` y `settings.model.ts` (`importHolidays`), y a
  `importHolidays` solo lo llama el controller de la tarea. Bien.

## No bloqueantes

### M1 · Verificar la privacidad y el proxy en el primer deploy (major, operativo)

Después de deployar a producción, antes de dar la feature por cerrada:

1. `vercel schedules list` muestra `holidays-import`, y `vercel schedules invoke holidays-import` termina en 200 en
   `vercel schedules executions list holidays-import`. Si da 307, el proxy lo interceptó: ahí sí hay que decidir (y la
   salida correcta es que la ruta verifique algo propio, no abrir el matcher a secas).
2. `curl -i -X POST https://<dominio>/api/jobs/holidays-import` con los diez encabezados `ce-*` puestos a mano **no**
   devuelve 200. Si devuelve 200, la función es pública y pasa a bloqueante: arreglo mínimo, un secreto propio en una
   variable de entorno comparado en `route.ts` antes de llamar a `runHolidaysImport`.

### M2 · La base de producción arranca sin feriados hasta el día 1 (major, operativo)

`vercel.json:11`. La tarea corre el 1 de cada mes. Con el deploy del 10 de diciembre, la pantalla Feriados y el
calendario quedan vacíos hasta el 1 de enero a las 06:00, y ya no hay botón para traerlos. La oficina ve "Todavía no
hay feriados para 2026" tres semanas. Arreglo sin código: correr `vercel schedules invoke holidays-import` una vez
después del deploy (es el mismo paso 1 de M1). Anotarlo en el checklist de salida.

### M3 · Schedules está en beta (major, riesgo de deploy)

`vercel.json:5` y `package.json:18`. El README del paquete avisa: "Deploying `schedules` or a `schedule/v1beta`
trigger fails unless Schedules is enabled for your team." Si el equipo de Vercel no lo tiene habilitado, **falla el
deploy entero**, no solo la tarea, a días de la entrega. Además la CLI instalada (59.5.0) rechaza el esquema; hace
falta 65 o más. Arreglo: confirmar en un deploy de preview antes del 10.

### m1 · Dependencia nueva para leer encabezados que no se usan (minor)

`src/app/api/jobs/holidays-import/route.ts:2-5`, `package.json:18`. `runHolidaysImport` ignora la metadata.
`handleSchedule` son unas 50 líneas que validan encabezados y no agregan seguridad (la privacidad la da el trigger de
`vercel.json`). A cambio, `package-lock.json` suma 16 paquetes (`@vercel/oidc`, `@vercel/cli-exec`, `execa`, `jose`,
…) de un paquete en versión 0.0.3. `CLAUDE.md` dice "sin dependencias por unas pocas líneas". La alternativa es
`export async function POST() { await runHolidaysImport(); return new Response(null, { status: 200 }); }`. A favor de
dejarlo: es el patrón oficial documentado y devuelve 400 a un `POST` que no viene del planificador. Decisión del hilo
principal; no bloquea.

### m2 · `DESIGN.md` describe la vista del mes anterior al cambio (minor)

`DESIGN.md:434` dice "el nombre bajo el número, centrado, en `danger`, hasta dos líneas" y "16 px semibold" para la
línea del encabezado. El código (`src/views/calendar/month-view.tsx:141`, `src/views/day/agenda-header.tsx:66`) lo
pone al pie de la celda, en gris, en una línea truncada, y el encabezado en `font-medium`. Actualizar el documento a
lo que pidió el usuario.

### m3 · El nombre truncado en la celda del mes (minor)

`src/views/calendar/month-view.tsx:141`. Con `truncate`, "Paso a la Inmortalidad del General José de San Martín" se
ve como "Paso a la Inmort…" y el nombre completo queda solo en el `aria-label`. Quien ve la pantalla tiene que entrar
al día para leerlo. Arreglo: `line-clamp-2` en lugar de `truncate` (lo que decía `DESIGN.md`).

### m4 · Textos y comentarios que quedaron del botón (minor)

- `src/lib/errors.ts:21-22`: los dos mensajes dicen "Probá de nuevo en unos minutos o cargalos a mano", pero ya no
  los ve nadie: la tarea solo loguea el código. Los códigos hacen falta; el texto puede quedar corto y verdadero.
- `src/models/settings.schema.ts:33`: "Año a traer" ya no aplica; el esquema hoy valida `?anio=`.
- `src/views/settings/holiday-visibility-button.tsx` (descripción del diálogo): "Si volvés a traer los feriados, sigue
  oculto" habla de una acción que la oficina ya no tiene. Mejor: "Cuando se actualicen solos, sigue oculto."

### m5 · Si la fuente está caída el día 1, nadie se entera (minor)

`src/controllers/holidays-import.controller.ts:31`. Los destinos `function` no se reintentan: la corrida queda en 500
en el historial de Vercel y se vuelve a probar al mes. Aceptable para esta entrega (queda la carga a mano); cuando
exista el módulo de pendientes de la entrega 2, es un aviso natural.

### Nits

- `src/models/settings.model.ts:184`: el `as TablesInsert<"holidays">` sobre `{ name }` tapa el tipo. Funciona.
- `src/views/panel/booking-counts.tsx`: `SeasonsSetter` ahora también lleva feriados; el nombre quedó corto.
- `src/views/settings/holidays-view.tsx:47`: `aria-live` en un texto que cambia por navegación no anuncia nada.
- `src/views/calendar/month-view.tsx`: en celular, un mes sin reservas muestra un instante el vacío y después
  aparecen los feriados (el contexto llega por efecto). No rompe nada.

## Foco 2 · Cumplimiento de `CLAUDE.md`

- **Capas**: `layout.tsx` y `page.tsx` solo importan controllers, vistas, `lib` y el esquema; nada de `@supabase/*`.
  Las vistas no importan modelos ni piden datos (importan el esquema y los tipos, como el resto de Ajustes).
  `'use server'` sigue en la primera línea de `settings.actions.ts` y solo exporta funciones async.
- **Zod**: `holidaySchema` con un mensaje por regla, el mismo esquema en el diálogo y en la action. Los errores van
  bajo el input; el de fecha repetida vuelve del servidor al campo día por `holidays_date_key`.
- **Rol**: `saveHoliday`, `setHolidayActive`, `listHolidays` y `listActiveHolidays` llaman a `requireRole("admin")`.
  La tarea no tiene usuario, a propósito.
- **RLS y grants** (leídos del catálogo): `select` para `authenticated` con política de admin; `insert (date, name)`;
  `update (name, active)`. Sin `delete`, sin política de borrado, nada para `anon`. `imported` y `date` no se pueden
  tocar desde el cliente.
- **Sin borrar**: no hay `deleteHoliday` en ningún lado. El único `delete` es el de la reconciliación dentro de la RPC.
- **DRY**: reusa `upsertRow`, `setRowActive`, `save`, `toggle`, `CONSTRAINT_ERRORS`, `SettingsList`, `FormDialog`,
  `useActionForm`, `DateField`, `ConfirmDialog`, `EmptyState`. `HolidayDot` se define una vez y se usa en tres lugares.
- **Sin tests**: ninguno.
- **Datos personales**: no hay. Los logs llevan año, conteos y código de error.
- **Dependencia nueva**: ver m1.
- **Alcance**: entra en la entrega 1 por decisión del usuario; el contrato lo refleja mal (B2).

## Foco 3 · Corrección

- **Año**: `todayInArgentina()` en la tarea, en la página y en `listActiveHolidays`. El 1 de enero a las 06:00 hora
  argentina el "año en curso" ya es el nuevo. Bien.
- **No publicado**: solo se saltea el año siguiente con `holidays_not_published`; el año en curso con 404 es error.
  Un año roto no frena al otro y el error se relanza al final. Leído, no ejecutado.
- **Idempotencia**: `on conflict (date) do nothing` y el borrado solo de importados que la fuente ya no trae. Dos
  entregas simultáneas de la misma corrida no duplican ni rompen.
- **Feriado oculto que bloquea su fecha**: el mensaje es "Ya hay un feriado ese día. Si está oculto, volvé a
  mostrarlo." y la fila oculta se ve en la lista del mismo año. Bien.
- **Contexto**: `holidays` arranca en `{}` y `seasons` en `null`; quien no es admin se queda con `{}` y no se marca
  nada. La ventana (desde el 1 de enero del año pasado, tope 200) alcanza: como mucho cuatro años de unas 25 filas.
- **Vista del mes como cliente**: props serializables, no pide nada, vive dentro de `CalendarProvider`. Correcto.

## Foco 4 · Accesibilidad

- Los nombres accesibles incluyen el feriado: `dayLabel` del marco (mini calendario y tira) y el de la vista del mes.
- Nunca solo color: número rojo más punto más leyenda "Feriado" más el nombre en texto.
- Texto de 16 px o más en todo lo nuevo (`text-base` o el tamaño heredado). Contraste calculado: `danger` sobre la
  banda `season`, 5,6:1; gris `muted-foreground` sobre blanco, alrededor de 6:1. Pasan AA.
- Ocultar pide confirmación y dice qué pasa; los botones nombran el feriado en su `aria-label`.

## No se commitea

`pnpm-lock.yaml`, `pnpm-workspace.yaml`, `.impeccable/questions/` y `.impeccable/comps/` están sin seguimiento y
**ningún `.gitignore` los cubre**: hay que dejarlos afuera a mano al hacer `git add` (nada de `git add -A`).
`.vercel/` ya está ignorado.

## Lo que está bien

El servicio valida la respuesta entera en el borde y nunca sube un error crudo. Los grants por columna hacen cumplir
en Postgres que la fecha no se edita y que `imported` no se toca. La pantalla sigue la gramática de Ajustes sin
primitivas nuevas, y el calendario no suma ninguna lectura al navegar.
