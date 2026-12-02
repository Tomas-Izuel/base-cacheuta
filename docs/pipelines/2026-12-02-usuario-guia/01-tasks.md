# 01 · Tareas: usuario de rol Guía vinculado a un guía

Ver `00-plan.md`. Nadie escribe tests. Verificación de cada tarea: `pnpm typecheck` y `pnpm lint`
(**pnpm**, nunca npm). Los agentes de desarrollo no escriben migraciones ni tocan
`src/lib/database.types.ts`.

Orden: **T1 → (T2 backend ∥ T3 frontend)**. Todo en un mismo commit.

---

## T1 · Migración `create_app_user` (carril `schema`, **hilo principal**)

Skills: `supabase:supabase`, `supabase:supabase-postgres-best-practices`.
Archivo: migración nueva con `supabase migration new create_app_user`. Después `pnpm db:types`.

Contenido: `00-plan.md` sección 6.1 (RPC `create_app_user` solo para `service_role` + trigger
`guides_user_role`). Si la pregunta 3 se responde "sin trigger", el chequeo de rol va en línea en la RPC.

Aceptación, a mano en local:

| Caso | Resultado |
|---|---|
| Rol `admin`, sin parámetros de guía | Fila en `app_users`, `must_change_password = true`, `created_by` cargado; `guides` intacta |
| Rol `guide` + `p_guide_id` de un guía activo sin usuario | Ese guía queda con `user_id`; nombre y teléfono del guía sin cambios |
| `p_guide_id` de un guía con usuario, desactivado o inexistente | `guide_not_linkable`; **no** queda fila en `app_users` |
| Rol `guide` + `p_guide_phone` | Guía nuevo activo con el nombre del usuario, ese teléfono, `user_id` y `created_by` |
| `p_guide_id` y `p_guide_phone` juntos | `guide_not_linkable`, nada escrito |
| Rol `admin` + `p_guide_id` | `user_not_linkable` (trigger), nada escrito |
| Mail repetido | `23505`, nada escrito |
| Llamada como `authenticated` (admin incluido) o `anon` | Sin permiso de `execute` |
| `update guides set user_id = <usuario admin>` como admin | `user_not_linkable` |
| Editar nombre o teléfono de un guía ya vinculado | Funciona (el trigger solo mira cambios de `user_id`) |

No hacer: tocar tablas, políticas o grants existentes; migrar datos.

---

## T2 · Backend (carril `backend`, `senior-backend-engineer`)

Skills: `supabase:supabase`, `ponytail:ponytail`.
Depende de: T1 (tipos regenerados).

**Archivos propios**: `src/models/users.schema.ts`, `src/models/users.model.ts`,
`src/controllers/users.controller.ts`, `src/controllers/users.actions.ts`, `src/lib/errors.ts`.
**No tocar**: `src/views/**`, `src/app/**`, `supabase/**`, `src/lib/database.types.ts`,
`src/models/guides.*`, `src/controllers/guides.*`, `src/models/fields.schema.ts`, `src/models/types.ts`.

### Contratos (descritos, no código)

**`createUserSchema`** — unión discriminada por `role`, mensaje "Elegí qué rol tiene la persona.":
- Rama `role` ∈ `admin | guide_lead`: `fullName`, `email`, `role` como hoy.
- Rama `role = guide`: lo mismo más `guide`, unión discriminada por `mode` con mensaje "Elegí si ya está
  en la lista de guías o si hay que crearlo.":
  - `mode = "existing"`: `guideId` con `selectedId("Elegí el guía de la lista.")`.
  - `mode = "new"`: `phone`, el de `fields.schema.ts` tal cual.
- Rutas de error que consume el frontend: `role`, `guide` / `guide.mode`, `guide.guideId`, `guide.phone`.
- `ROLE_LABELS` y el tipo `CreateUserInput` (`z.input`) se conservan.

**`users.model.ts`**
- `createAppUser`: su entrada suma el `guide` validado (opcional). Reemplaza el insert en `app_users`
  por `rpc("create_app_user")` con el cliente admin, pasando `p_created_by` y, según el modo,
  `p_guide_id` o `p_guide_phone`. **Conserva la compensación**: ante cualquier error de la RPC borra el
  usuario de Auth (con el log de huérfano actual, solo id); `23505` → `"email_taken"`; el resto se
  relanza. Sigue devolviendo `"created" | "email_taken"`.
- `listAppUsers`: cada usuario suma `guideName: string | null`, embebiendo `guides` por la FK
  `guides_user_id_fkey` (hay tres FK de `guides` a `app_users`: hay que nombrarla). El tipo es
  `AppUser & { guideName: string | null }`, local al modelo como hace `listGuides`; `findAppUser` no cambia.

**`users.controller.ts`**
- `listUsers()` pasa a devolver `{ users, linkableGuides }`, con
  `linkableGuides: { id: number; fullName: string }[]` = guías **activos y sin usuario**, por nombre.
  Reusar `listGuides()` de `guides.model.ts` y filtrar; no escribir otra consulta.

**`users.actions.ts`**
- `createUser`: misma firma y mismo resultado. `guide_not_linkable` vuelve con
  `fieldErrors["guide.guideId"]`. El contexto de `failure` suma como mucho `guideId`; nunca nombre, mail
  ni teléfono.

**`errors.ts`** — dos códigos nuevos:
- `guide_not_linkable`: "Ese guía ya tiene usuario o está desactivado. Recargá la página y elegí otro."
- `user_not_linkable`: "Elegí un usuario con rol guía o jefe de guías."

### Aceptación

| Caso | Resultado |
|---|---|
| Quien llama no es admin | `requireRole` corta antes de validar |
| Rol Guía sin `guide` o sin `mode` | Error de validación en `guide` / `guide.mode`; no se crea nada en Auth |
| `existing` sin `guideId`; `new` con teléfono inválido | Error en `guide.guideId` / `guide.phone`, con el mensaje del esquema |
| Rol admin con un `guide` viejo en el payload | Se crea el usuario; el `guide` se ignora |
| Guía tomado entre que abrió el diálogo y guardó | Error en `guide.guideId`; **no queda** usuario en Auth ni en `app_users` |
| Mail repetido | Mensaje actual en `email`; el guía no se toca |
| Éxito | Devuelve la contraseña temporal como hoy; `refresh()` |

No hacer: chequeo previo del guía antes de crear el usuario de Auth; flujo de edición o cambio de rol;
tocar `saveGuide`; sincronizar nombres.

---

## T3 · Frontend (carril `frontend`, `frontend-react-craftsman`)

Skills: `impeccable` (seguir `DESIGN.md`; la dirección visual ya está decidida, no se abre),
`ponytail:ponytail`.
Depende de: T1. Trabaja contra los contratos de T2 (en paralelo).

**Archivos propios**: `src/views/users/create-user-dialog.tsx`, `src/views/users/users-view.tsx`,
`src/views/users/user-row.tsx`, `src/app/(panel)/ajustes/usuarios/page.tsx`.
**No tocar**: `src/models/**`, `src/controllers/**`, `src/views/shared/**`, `src/views/guides/**`,
`src/components/ui/**`, `supabase/**`.

### Qué hace

- **Página**: `listUsers()` ahora devuelve `{ users, linkableGuides }`; se pasan a `UsersView`, que le
  pasa `linkableGuides` a `CreateUserDialog`. La página sigue sin importar modelos.
- **Diálogo**, solo cuando el rol elegido es Guía, debajo del rol:
  - Un `fieldset` con dos opciones en radios (patrón de los radios de medio de pago en
    `pay-guide-dialog.tsx`): "Ya está en la lista de guías" y "Todavía no: crearlo ahora". Ligadas a
    `guide.mode`. El error de `guide.mode` (o de `guide`, si no hay modo) va debajo del grupo.
  - `existing`: `Select` de `linkableGuides` ligado a `guide.guideId`, con su error debajo (el del
    servidor cae en el mismo lugar por `useActionForm`).
  - `new`: `TextField` de teléfono ligado a `guide.phone`, mismos atributos y hint que el de
    `guide-dialog.tsx`, más una línea: se crea en Ajustes → Guías con el nombre de arriba.
  - Sin guías libres: no se muestran las opciones; queda `mode = "new"` con una línea que dice que no
    hay guías sin usuario y que se va a crear uno.
  - **Preselección**, en el handler del cambio de rol (sin `useEffect`): si exactamente un guía libre
    coincide con el nombre escrito (sin mayúsculas, acentos ni espacios de más), se elige `existing` y
    ese guía. Si no, nada preelegido.
  - El hint del rol y el diálogo de contraseña temporal quedan igual. Al cerrar o crear, `form.reset()`
    limpia también el bloque.
  - Los errores de la unión no tipan cómodo en `formState.errors`: usar `Controller`/`fieldState` o
    `form.getFieldState(ruta, formState)`.
- **Fila de usuario**: si `guideName` no es nulo, una línea "Guía: {guideName}" bajo el mail, en el
  estilo del texto secundario. El tipo de la fila es `AppUser & { guideName: string | null }`.

### Aceptación

| Caso | Resultado |
|---|---|
| Rol Administración o Jefe de guías | El diálogo es el de hoy; no aparece nada de guías |
| Rol Guía, sin elegir opción, Agregar | Error bajo las opciones; no se envía |
| Cambiar de Guía a otro rol y enviar | Se crea sin vínculo; no hay error por el bloque oculto |
| Nombre igual al de un único guía libre | Queda preelegido ese guía |
| Sin guías libres | Solo teléfono, con la línea explicativa |
| Celular (ancho 360) | Las dos opciones y el select se usan con el dedo, sin scroll horizontal |
| Teclado y lector | Radios en un `fieldset` con `legend`; cada error con `aria-describedby` y `aria-invalid` |

No hacer: componente nuevo en `src/views/shared/` ni en `components/ui/`; tocar Ajustes → Guías; aviso
de "guía sin vincular"; opción de vínculo para Jefe de guías (pregunta 1 del plan).
