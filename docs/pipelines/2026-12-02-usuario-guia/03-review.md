# 03 · Revisión: usuario de rol Guía vinculado a un guía

**Veredicto: CHANGES REQUESTED** (1 bloqueante, de una línea; el resto está para commitear).

## Resumen

Diff del árbol de trabajo contra `HEAD` (rama `main`, sin commitear): 11 archivos modificados (+103 −31), más
`src/views/users/user-guide-field.tsx` y `supabase/migrations/20261202214648_create_app_user.sql` nuevos.

Verificado, no solo leído:

- `pnpm typecheck` limpio. `pnpm lint` sin errores (3 warnings viejos en `.impeccable/comps/balance-comp.mjs`, ajenos).
- Base local: `create_app_user` es `security definer`, `search_path=""`, ACL `{postgres, service_role}`;
  `private.guides_user_role` igual, ACL solo `postgres`. Como admin `authenticated`: `permission denied` en la RPC.
- Trigger con sesión de admin (transacción revertida), que es el camino de `saveGuideRow` (siempre manda `user_id`):
  vincular a un jefe de guías, re-guardar un guía vinculado y desvincular funcionan; vincular a un admin da
  `user_not_linkable`. Ninguna fila actual viola la regla.
- Pantalla a 390×700 en `localhost:3100`: el diálogo scrollea (877 px de contenido en 666), sin scroll horizontal,
  opciones de 48 px. Preselección por nombre con otra caja y sin tildes: funciona. Sin opción elegida: error bajo los
  radios con `aria-describedby`. Teléfono corto: error bajo el input con `aria-invalid` y `aria-describedby`.
  Carrera (guía desactivado con el diálogo abierto): error en el select, **0 usuarios en Auth y 0 filas** después.
  Alta real Guía + guía nuevo: `must_change_password = true`, `created_by` cargado en las dos filas, teléfono
  normalizado, contraseña temporal mostrada, fila con "Guía: X", diálogo limpio al reabrir.
- Datos de prueba borrados (guía, `app_users`, `auth.users`); la base quedó como estaba (2 usuarios, 3 guías, 0 vínculos).

No verificado: lector de pantalla real, iPad, y el caso "sin guías libres" en pantalla (solo leído).

## Hallazgos

### Bloqueante

**B1 · La preselección pisa el guía que la persona eligió en el select** — `src/views/users/user-guide-field.tsx:53-60` y `:107`

`picked` solo se marca al tocar un radio (`:83`). Elegir un guía en el select no lo marca, así que el efecto sigue
tratando la elección como automática.

Reproducido en pantalla: nombre "guia ejemplo DOS" + rol Guía → queda preelegido "Guía Ejemplo Dos". Cambio el select a
"Guía Ejemplo Uno". Corrijo una letra del nombre → el nombre deja de coincidir, corre `choose(undefined)` y se borran
el modo y el guía elegido (radios sin marcar, select desaparecido). Si el nombre vuelve a coincidir, el efecto pone de
nuevo "Dos": la oficina eligió Uno y se guarda Dos, sin aviso. El vínculo equivocado es justo lo que en la entrega 5
le muestra a un guía lo de otro.

Arreglo: en el `onValueChange` del select (`:107`) marcar `picked.current = true` antes de `field.onChange`. Con eso el
efecto solo completa un `guideId` vacío, que es lo que ya hace la rama `picked`.

### Conviene arreglar

**S1 · El `as unknown as UseFormReturn<GuideFormValues>` no hace falta** — `src/views/users/create-user-dialog.tsx:104`, `src/views/users/user-guide-field.tsx:10-11`

El motivo del log ("los paths de una unión discriminada no son navegables por RHF") no vale para react-hook-form 7.92:
`Path<T>` distribuye sobre la unión. Lo probé con `tsc` contra el tipo real del formulario
(`UseFormReturn<z.input<typeof createUserSchema>, unknown, z.output<typeof createUserSchema>>`) y compilan sin cast:
`useWatch` de `"guide.mode"` y `"fullName"`, `setValue("guide", { mode: "new", phone: "" })`,
`setValue("guide", { mode: "existing", guideId: undefined })`, `setValue("guide", { mode: "none" })`,
`setValue("guide.guideId", …)`, `getValues("guide.mode")`, `register("guide.phone")`, `clearErrors("guide")`.

Solo dos cosas no tipan, y las dos tienen salida directa:

- `choose(undefined)` (`{ mode: undefined }`): usar `form.resetField("guide")`.
- `formState.errors.guide…` (`:62-64` y `:135`): usar `form.getFieldState("guide.mode" | "guide" | "guide.phone", form.formState)`,
  que es lo que pedía `01-tasks.md`. De paso se va el segundo cast, `errors.guide as { message?: string }`.

Por qué importa: hoy `GuideFormValues` es una copia a mano del esquema. Si mañana alguien renombra `phone` o `guideId`
en `users.schema.ts`, `pnpm typecheck` sigue verde y el campo escribe en una ruta que el servidor no lee; como no hay
tests, el typecheck es la única red. No lo marco bloqueante porque hoy las rutas coinciden (verificado en pantalla).

### Menores

**N1 · La opción vencida queda en la lista** — `src/lib/errors.ts:22`, `src/controllers/users.actions.ts:36-41`.
Tras `guide_not_linkable` el mensaje dice "Elegí otro", pero el guía tomado sigue en el select hasta recargar (la action
no hace `refresh()` en ese camino). Dos personas dando altas a la vez → la segunda puede volver a elegir el mismo.
Arreglo: `refresh()` antes de devolver ese error, o volver al texto de `01-tasks.md` ("Recargá la página y elegí otro").

**N2 · El trigger en Ajustes → Guías cae sin campo** — `src/controllers/guides.actions.ts:27`.
Solo en carrera, `user_not_linkable` sale como cartel general y no bajo "Usuario del sistema". Es sumar el código a
`FIELD_OF_CODE` → `userId`. Además hay dos textos casi iguales para lo mismo (`USER_NOT_LINKABLE` en `:24` y
`MESSAGES.user_not_linkable`): dejar uno.

**N3 · Volver a "Ya está en la lista" pierde el guía elegido** — `src/views/users/user-guide-field.tsx:47`.
`choose("existing")` siempre pone `guideId: matchId`. Elegir un guía, tocar "Crear el guía…" por error y volver deja
el select vacío. Molesto, no peligroso (la validación lo frena).

**N4 · Mensaje del modo para Jefe de guías** — `src/models/users.schema.ts:12`.
"Elegí si ya está en la lista de guías o si hay que crearlo" no nombra la tercera opción. Casi no se ve (Jefe siempre
arranca con una opción marcada); alcanza con un texto que sirva a los dos.

**N5 · Tipos repetidos** — `AppUser & { guideName }` está en `users.model.ts:37`, `users.controller.ts:9` y
`users-view.tsx:10`; `{ id, fullName }` en `users.controller.ts:10` y `user-guide-field.tsx:8`; `GuideLink`
(`users.model.ts:49`) copia a mano la salida del esquema. `user-row.tsx` importa el tipo desde `users-view.tsx`, que a
su vez importa `UserRow` (ciclo solo de tipos). Un tipo exportado desde el modelo alcanza; no frena el commit.

**N6 · Efecto con `eslint-disable` de `exhaustive-deps`** — `src/views/users/user-guide-field.tsx:59`.
`01-tasks.md` pedía la preselección en el handler del cambio de rol, sin efecto. Seguir el nombre mientras se escribe
es mejor para quien elige el rol antes de escribir el nombre, así que lo acepto; con B1 arreglado no hay caso roto.

## Bloqueantes

1. **B1**: marcar `picked` cuando la persona elige un guía en el select (`user-guide-field.tsx:107`).

## Lo que está bien

- **Seguridad**: la RPC solo la ejecuta `service_role` (grant y chequeo del JWT adentro), `search_path = ''`, función
  del trigger en `private`. El cliente admin sigue solo en `users.model.ts`, detrás de `requireRole("admin")` en la
  página y en la action. El rol sale de `app_users`, nunca de `user_metadata`.
- **Sin medios estados**: cualquier falla de la RPC borra el usuario de Auth; comprobado con la carrera real. `23505`
  solo puede venir del mail (`guides` no tiene otro índice único alcanzable), así que "ya hay una persona con ese mail"
  no miente.
- **Datos personales**: `failure` loguea solo `action`, `actorId`, `guideId` y el código; nada de nombre, mail ni
  teléfono. Sin datos en URL ni en el título. Los documentos del pipeline no traen datos reales.
- **Contraseña temporal y cambio obligatorio**: sin cambios; `must_change_password = true` lo pone la RPC.
- **Zod**: un mensaje en español por regla, `phone` y `selectedId` reusados de `fields.schema.ts`, el mismo esquema en
  cliente y servidor; un `guide` suelto en rol Administración se descarta en el servidor.
- **DRY**: `listGuides()` reusado en vez de otra consulta; radios con el patrón de `pay-guide-dialog`, sin primitiva
  nueva; el diálogo usa las mismas clases de scroll que `FormDialog`.
- **Alcance**: entrega 1, sin tests, sin dependencias nuevas, migración del hilo principal y aditiva.

---

## Re-review (2026-12-02)

**Veredicto final: APPROVED.** El bloqueante está resuelto; quedan tres menores que no frenan el commit.

`pnpm typecheck` limpio; `pnpm lint` sin errores (los mismos 3 warnings viejos, ajenos).

| Hallazgo | Estado | Cómo se comprobó |
|---|---|---|
| B1 | Resuelto | En pantalla (390): preelegido Dos → elijo Uno en el select → nombre que no coincide → nombre que vuelve a coincidir: Uno se queda las dos veces. |
| S1 | Resuelto | Sin `as unknown as` ni `GuideFormValues`; el bloque recibe el tipo real del formulario, usa `resetField("guide")` y `getFieldState`. |
| N1 | Resuelto, con un resto (R1, R2) | Guía desactivado con el diálogo abierto → error bajo el select, la opción vencida desaparece de la lista, 0 usuarios en Auth y 0 filas. |
| N2 | Resuelto | Leído: `user_not_linkable` → `userId` en `FIELD_OF_CODE`, `saveGuide` usa `rpcFailure`, un solo texto en `MESSAGES`. No lo forcé en pantalla (solo salta en carrera). |
| N3 | Resuelto | En pantalla: elegir Uno → "Crear el guía…" → "Ya está en la lista" restaura Uno. |
| N4 | Resuelto | Leído: mensaje propio para Jefe de guías. |
| N5 | Resuelto en parte (R3) | `UserWithGuide` y `GuideLink` en un solo lugar; ya no hay ciclo de tipos. |

### Menores que quedan

**R1 · El select muestra un "3" suelto** — `src/views/users/user-guide-field.tsx:68-73` y `:115`.
Reproducido: elegir un guía, tocar "Crear el guía…", volver a "Ya está en la lista" (el guía se restaura), y que
justo ese guía se desactive antes de Agregar. Tras el `router.refresh()` la opción sale de la lista pero el valor no
se limpia, y el select muestra el id crudo ("3") con el mensaje del servidor debajo. No se guarda nada mal (el
servidor lo rechaza de nuevo), pero es un número sin sentido para la oficina. Arreglo: que el `value` del `Select`
sea `null` cuando el valor no está entre los `items`.

**R2 · El mensaje que explica se pierde** — mismo efecto, `:68-73`.
En el camino directo (sin la ida y vuelta de R1) el mensaje "Ese guía ya tiene usuario o está desactivado. Elegí
otro." se ve unos 0,2 s y lo reemplaza "Elegí el guía de la lista." al vaciarse el select. La persona ve que su
elección desaparece sin saber por qué. Sigue siendo accionable; alcanza con no revalidar al limpiar o volver a poner
el mensaje del servidor después.

**R3 · `LinkableGuide` sigue declarado dos veces** — `src/controllers/users.controller.ts:8` y
`src/views/users/user-guide-field.tsx:10`. Importar el del controller, como ya se hace con `UserWithGuide`.

Sin datos de prueba restantes: no se creó ningún usuario; el guía que desactivé para la carrera quedó activo otra vez.
