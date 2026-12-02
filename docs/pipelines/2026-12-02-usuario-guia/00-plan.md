# 00 · Plan: usuario de rol Guía vinculado a un guía

Fecha: 2026-12-02. Entrega 1 (vence 2026-12-10). Estado: **propuesta, falta aprobación**.

## 1. Problema y contexto

Pedido: "crear un usuario de tipo 'Guía' permite mapearlo a un guía ya creado, o crear uno con los
mismos datos".

En Ajustes → Usuarios, "Agregar persona" pide nombre, mail y rol. Cuando el rol es Guía, el diálogo
tiene que dejar (a) vincular al usuario nuevo con un guía que ya está en Ajustes → Guías, o (b) crear el
guía en el mismo paso con el nombre de la persona y un teléfono (`guides.phone` es obligatorio).

Restricciones: MVC, invariantes en Postgres, escrituras por Server Action con Zod y rol verificado, un
mensaje por regla, nombres y teléfonos nunca en logs, sin tests, ponytail. Usuarios de más de 50 años.

## 2. Alcance

Entra en la entrega 1 (alta de usuarios + gestión de guías). **Solo establece el vínculo en el alta.**
Fuera, a propósito:

- Todo lo de la entrega 5 (qué ve un guía con su usuario). Los roles guía siguen sin pantallas.
- Editar un usuario o cambiarle el rol: hoy no existe ese flujo y no se crea.
- Sincronizar nombre entre usuario y guía. Son dos registros independientes.
- Rellenar vínculos de usuarios ya creados: se hace a mano desde Ajustes → Guías, que ya lo permite.

## 3. Lo que hay (hallazgos)

- **El vínculo ya existe en el otro sentido.** Ajustes → Guías → Editar tiene "Usuario del sistema
  (opcional)" (`guide-dialog.tsx`), `saveGuide` valida en TypeScript que el usuario esté activo y sea
  `guide` o `guide_lead`, y la fila del guía ya muestra "Usuario del sistema: X". `guides.user_id` es
  `unique` y referencia `app_users`.
- Alta de usuario (`createAppUser` en `users.model.ts`): `auth.admin.createUser` → insert en `app_users`
  con el cliente de servicio → si el insert falla, **compensa** borrando el usuario de Auth. Ese es el
  patrón a extender.
- No hay flujo de edición de usuario: solo alta, restablecer contraseña y activar/desactivar. El rol es
  inmutable después del alta (`authenticated` no tiene `update` sobre `app_users`).
- La regla "el usuario vinculado tiene rol guía" hoy vive **solo en TypeScript** (`saveGuide`).
- `guides.created_by` usa `default auth.uid()`: con la clave de servicio queda nulo si no se pasa.
- Precedente de RPC solo para la clave de servicio: `import_holidays` (chequea `auth.jwt() ->> 'role'`).
- Se reusan: `phone` y `selectedId` de `fields.schema.ts`, `useActionForm`, `FormField`/`TextField`,
  `Select`, el patrón de radios en tarjeta de `pay-guide-dialog.tsx`, `invalidInput` (arma rutas
  anidadas), `failure`/`toDomainError`, `guides.listGuides()`.
- Zod 4.6: `z.discriminatedUnion(disc, opciones, "mensaje")` acepta mensaje, y cuando el discriminador
  no coincide el error sale con ruta `[discriminador]` (leído en `node_modules/zod/v4/core/schemas.js`).

Herramientas: skill `supabase:supabase-postgres-best-practices` cargada. Context7 no está conectado en
esta sesión (pide autenticación); lo de Zod se leyó del paquete instalado. No hizo falta web: no hay
patrón externo en juego.

## 4. Objeciones

1. **No es una función nueva, es un atajo.** Hoy ya se logra en dos pasos (crear usuario, después
   editar el guía y elegirlo). El pedido vale igual: el segundo paso se olvida, y un usuario Guía sin
   guía no sirve para nada en la entrega 5. Pero hasta la entrega 5 el vínculo no cambia ninguna
   pantalla; es prolijidad de datos, no algo que la clienta vaya a ver el 10/12.
2. **Riesgo real: duplicar guías.** Si la oficina elige "crear uno nuevo" para alguien que ya está en
   la lista, las bajadas quedan repartidas entre dos guías con el mismo nombre. Por eso el diálogo
   ofrece primero vincular y preselecciona por nombre (5.3).
3. **"Con los mismos datos" alcanza solo para el nombre.** El usuario no tiene teléfono; hay que
   pedirlo en ese caso.

## 5. Decisiones

### 5.1 Qué roles: solo Guía en el alta (recomendado)

| Opción | A favor | En contra |
|---|---|---|
| **A. Solo `guide`, obligatorio** | Es lo pedido. Dos opciones, sin "ninguna". | Un jefe de guías que hace bajadas se vincula desde Ajustes → Guías. |
| B. También `guide_lead`, opcional | Un paso menos para ese caso. | Tercera opción ("no hace bajadas"), más texto, para una o dos personas. |

**A.** La base acepta los dos roles (como hoy `saveGuide`), así que pasar a B después es solo pantalla.
Para Guía la elección es **obligatoria**: siempre se puede vincular o crear.

### 5.2 Atomicidad: una RPC para todo lo que es Postgres (recomendado)

| Opción | A favor | En contra |
|---|---|---|
| A. Tres pasos desde TypeScript con compensación | Sin migración. | Si falla el paso del guía hay que deshacer `app_users`, que no se borra; quedan medios estados. |
| **B. RPC `create_app_user`** (fila de `app_users` + vínculo o guía nuevo, una transacción) | Un solo paso fuera de la transacción (Auth), con la compensación que ya existe. Las reglas del vínculo quedan en la base. | Una migración chica. |

**B.** Flujo: `auth.admin.createUser` → `rpc create_app_user` → si la RPC falla por lo que sea, se borra
el usuario de Auth (código actual) y se propaga el error. La RPC reemplaza el insert directo para
**todos** los roles: un solo camino. Sin chequeo previo: el selector ya ofrece solo guías libres, y la
carrera rara termina en un error de campo.

**Dónde vive la invariante**
- Un guía, un usuario: `unique (user_id)`, ya está.
- Solo se vincula un guía **activo y sin usuario**: un único `update ... where user_id is null and
  active` dentro de la RPC; si no toca filas, `guide_not_linkable`.
- El usuario vinculado tiene rol `guide` o `guide_lead`: **trigger de validación sobre `guides`**
  (insert o cambio de `user_id`). Cubre los dos caminos de escritura (la RPC y el `saveGuide` directo) y
  cierra el hueco de hoy. No es auditoría. Como el rol no se puede cambiar, alcanza con mirar del lado
  de `guides`. Es la única pieza recortable: la alternativa es el mismo chequeo en línea dentro de la
  RPC, que deja `saveGuide` como está (solo TypeScript).
- "Rol Guía exige vínculo" es regla del formulario (Zod, cliente y servidor), **no** de la base: el
  vínculo se puede quitar después desde Ajustes → Guías.

### 5.3 Selector

- Ofrece guías **activos y sin usuario**, por nombre. Los desactivados no: darle usuario a alguien que
  ya no trabaja es casi seguro un error; si hace falta, se reactiva primero.
- Al elegir el rol Guía: si **exactamente un** guía libre tiene el mismo nombre (sin mayúsculas, acentos
  ni espacios de más), queda elegido "ya está en la lista" con ese guía. Si no, nada preelegido.
- Sin guías libres: no se muestra la elección; se pide el teléfono con una línea que lo explica.
- No se bloquea crear un guía con nombre repetido (hay homónimos).

### 5.4 Qué pasa después (reglas, sin código nuevo)

- **Vincular no pisa nada**: el guía conserva su nombre y teléfono aunque difieran de los del usuario.
  Editar uno no cambia el otro.
- **Desactivar el usuario** no toca al guía ni al vínculo: se lo sigue liquidando. Desactivar al guía
  no toca al usuario.
- **Quitar o cambiar el vínculo**: desde Ajustes → Guías → Editar, como hoy.
- **Cambio de rol**: no existe. Quien lo construya tiene que bloquear o limpiar el vínculo al sacar un
  rol guía (el trigger no mira `app_users`).

### 5.5 Dónde se ve

- Ajustes → Guías ya muestra "Usuario del sistema: X". Sin cambios.
- Ajustes → Usuarios: la fila suma una línea "Guía: X" cuando hay vínculo. Sin aviso de "guía sin
  vincular" (nadie lo pidió).

## 6. Arquitectura

### 6.1 Migración (hilo principal)

`supabase migration new create_app_user`, después `pnpm db:types`.

1. **`public.create_app_user(p_id uuid, p_email text, p_full_name text, p_role text, p_created_by uuid,
   p_guide_id bigint default null, p_guide_phone text default null) returns void`** — plpgsql,
   `security definer`, `set search_path = ''`.
   - Primera línea: si `auth.jwt() ->> 'role'` no es `service_role`, `raise exception 'not_authorized'`
     (igual que `import_holidays`).
   - Inserta en `app_users` (`must_change_password = true`, `created_by = p_created_by`). El `23505` del
     mail sube tal cual.
   - Si llegan `p_guide_id` y `p_guide_phone` juntos: `raise exception 'guide_not_linkable'`.
   - Con `p_guide_id`: `update public.guides set user_id = p_id where id = p_guide_id and user_id is
     null and active`; si no encontró fila, `raise exception 'guide_not_linkable'`.
   - Con `p_guide_phone`: inserta en `guides` (`full_name = p_full_name`, `phone`, `user_id = p_id`,
     `created_by = p_created_by` explícito).
   - `revoke execute ... from public, anon, authenticated`; `grant execute ... to service_role`.
2. **Trigger `guides_user_role`**: `before insert or update of user_id on public.guides for each row
   when (new.user_id is not null)`. Función en `private`, `security definer`, `search_path = ''`: si no
   existe `app_users` con ese id y `role in ('guide','guide_lead')`, `raise exception
   'user_not_linkable'`. Antes de aplicar, verificar que ninguna fila actual lo viole.

Sin tablas, columnas ni índices nuevos. Sin migración de datos.

### 6.2 TypeScript

- **Esquema** (`users.schema.ts`): `createUserSchema` pasa a unión discriminada por `role`. Rama
  `admin | guide_lead`: nombre, mail, rol (un `guide` viejo que quedó en el formulario se descarta solo).
  Rama `guide`: además `guide`, unión discriminada por `mode`: `existing` con `guideId`, o `new` con
  `phone`. Rutas de error: `role`, `guide.mode`, `guide.guideId`, `guide.phone`.
- **Modelo**: `createAppUser` cambia el insert por la RPC y conserva la compensación. `listAppUsers`
  suma el nombre del guía vinculado.
- **Controller**: `listUsers()` devuelve también los guías vinculables (espejo de `listGuides()`).
- **Action**: `createUser` valida, llama, y traduce `guide_not_linkable` a error del campo
  `guide.guideId`.
- **Vista**: el diálogo suma el bloque condicional; la fila suma "Guía: X".

## 7. Transversales

- **Autorización**: `requireRole("admin")` en página y action; la RPC solo acepta la clave de servicio.
- **Datos personales**: el contexto de `failure` sigue llevando solo ids. El teléfono no se loguea.
- **Fallas**: RPC falla → se borra el usuario de Auth; si ese borrado falla queda el log de huérfano que
  ya existe (solo id). Reintentar con el mismo mail daría "ya existe": caso conocido, no se agrava.
- **Revalidación**: `refresh()` como hoy; la lista de guías libres viaja con la página.
- **Migración**: aditiva. Código y migración en el mismo commit.

## 8. Preguntas abiertas (para Tomás; ninguna para la clienta)

1. ¿El alta ofrece el vínculo también para **Jefe de guías**? Por defecto: **no**, solo Guía (5.1).
2. ¿Para Guía el vínculo es **obligatorio**? Por defecto: **sí**.
3. ¿El **trigger** de rol sobre `guides`, o solo el chequeo dentro de la RPC? Por defecto: **trigger**.
4. Sumar una línea a `CLAUDE.md` ("un usuario de rol Guía se crea vinculado a un guía")? Por defecto:
   **sí**, la escribe el hilo principal al aprobar.

## Respuestas del usuario (2026-12-02) — mandan sobre lo de arriba

1. **Guía y Jefe de guías.** El diálogo ofrece el vínculo a los dos roles. Para **Guía es obligatorio** (ya cargado o
   nuevo); para **Jefe de guías es opcional**: tercera opción "Sin guía" (no hace bajadas), elegida por defecto solo si
   no hay coincidencia de nombre. Esquema: la rama `guide_lead` lleva `guide` con `mode` ∈ `existing | new | none`; la
   rama `guide` solo `existing | new`.
2. Vínculo obligatorio para Guía: sí.
3. Trigger: sí (decisión del hilo principal, ya escrito).
4. CLAUDE.md: sumada la línea "Usuario de un guía" en Guías y liquidación.

T1 hecho: `supabase/migrations/20261202214648_create_app_user.sql` aplicada en local y `pnpm db:types` corrido. Casos
de aceptación verificados a mano (admin sin guía; vincular existente sin tocar nombre/teléfono; guía ya vinculado →
`guide_not_linkable` sin fila en app_users; jefe con guía nuevo; ambos parámetros → `guide_not_linkable`; admin con
guía → `user_not_linkable`; mail repetido → 23505; `authenticated` sin permiso; update directo a usuario admin →
`user_not_linkable`).
