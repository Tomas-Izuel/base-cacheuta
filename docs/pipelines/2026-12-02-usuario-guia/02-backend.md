# 02 · Backend (T2)

Hecho: `users.schema.ts`, `users.model.ts`, `users.controller.ts`, `users.actions.ts`, `errors.ts`. Con las respuestas del
usuario: Guía obligatorio, Jefe de guías opcional (`none`). `guides.*` sin tocar (ver abajo).

## Contrato para el frontend

**`createUserSchema`** (`z.discriminatedUnion("role", ...)`, `CreateUserInput = z.input`):
- `role: "admin"` -> `{ fullName, email, role }`. Un `guide` suelto se descarta solo.
- `role: "guide_lead"` -> más `guide`: `{ mode: "existing", guideId } | { mode: "new", phone } | { mode: "none" }`.
- `role: "guide"` -> más `guide`: `{ mode: "existing", guideId } | { mode: "new", phone }`.

Rutas de error y mensajes (verificados):

| Caso | Ruta | Mensaje |
|---|---|---|
| Rol ausente o inválido | `role` | Elegí qué rol tiene la persona. |
| `guide` ausente (Guía o Jefe) | `guide` | Elegí si ya está en la lista de guías o si hay que crearlo. |
| `guide` sin `mode` o `mode` inválido (incl. `none` en Guía) | `guide.mode` | idem |
| `existing` sin `guideId` | `guide.guideId` | Elegí el guía de la lista. |
| `new` con teléfono vacío o inválido | `guide.phone` | Ingresá un teléfono con código de área, solo números. |

Ojo: con `guide` ausente el error sale en `guide`, sin modo; con `guide: {}` sale en `guide.mode`.

**`listUsers()`** -> `{ users: (AppUser & { guideName: string | null })[], linkableGuides: { id: number; fullName: string }[] }`
(guías activos y sin usuario, por nombre; reusa `guides.listGuides()`).

**`createUser(input)`**: misma firma y resultado (`{ temporaryPassword }`). Errores por campo:
- `email_taken` -> `fieldErrors.email`: "Ya hay una persona con ese mail. Usá otro o restablecele la contraseña."
- `guide_not_linkable` (guía tomado, desactivado o inexistente) -> `fieldErrors["guide.guideId"]`:
  "Ese guía ya tiene usuario o está desactivado. Elegí otro." Con `code: "guide_not_linkable"`.
- `failure` loguea como mucho `guideId`; nunca nombre, mail ni teléfono.

## Decisiones
- `createAppUser` pasa a `rpc("create_app_user")` con el cliente admin; recibe `guide?` ya validado (`existing|new|none`)
  y manda `p_guide_id` / `p_guide_phone` (`none` y rol admin no mandan nada). Compensación intacta: cualquier error de
  la RPC borra el usuario de Auth (log de huérfano, solo id); `23505` -> `"email_taken"`; el resto se relanza y
  `failure()` lo traduce con `toDomainError`.
- `errors.ts`: `guide_not_linkable` y `user_not_linkable`. Texto de `guide_not_linkable` acortado a lo pedido en
  este encargo (el de `01-tasks.md` decía "Recargá la página y elegí otro").
- `saveGuide` no se tocó: ya valida rol y estado del usuario antes de escribir, así que el trigger solo salta en
  una carrera; ahí `failure()` devuelve el mensaje de `user_not_linkable` (ahora registrado) sin campo, en vez del
  genérico. Si se quiere en el select de usuario, es una línea en `FIELD_OF_CODE`/`saveGuide` de `guides.actions.ts`.

## Verificación
`pnpm typecheck` y `pnpm lint` limpios (solo 3 warnings viejos en `.impeccable/comps/balance-comp.mjs`).
Script descartable con bun contra la base local (modelo + schema + `failure`; la action en sí exige sesión, no se
corrió): admin (ignora `guide`), guía+existente (nombre y teléfono del guía intactos), guía+nuevo (guía con nombre
del usuario y teléfono normalizado), jefe+none, jefe+existente tomado y desactivado (`guide_not_linkable`, 0 usuarios
en Auth, 0 filas), mail repetido (`email_taken`, guía sin tocar), y los 7 errores de validación de la tabla. Datos de
prueba, filas y usuarios de Auth borrados (0 restantes).

## Ajustes por la revisión (03-review.md)
- N2: `user_not_linkable` -> `userId` en `FIELD_OF_CODE` de `guides.actions.ts` (`saveGuide` ahora usa `rpcFailure`); un solo texto, el de `MESSAGES` ("Elegí un usuario activo con rol guía o jefe de guías."), que el pre-chequeo toma de `DomainError`.
- N4: mensaje de `guide.mode` propio de Jefe de guías: "Elegí si ya está en la lista de guías, si hay que crearlo o si no hace bajadas." (Guía sin cambios).
- N5: `UserWithGuide` (definido en el modelo, reexportado por `users.controller.ts`) y `LinkableGuide` exportados una vez; `GuideLink` sale de `z.output` del esquema (`users.schema.ts`).
- N1: texto de `guide_not_linkable` se mantiene; el frontend refresca la lista.
