# 02 · Desarrollo R0 · backend (T5)

## Archivos
- `src/lib/supabase/server.ts` (cliente con sesión, tipado con `Database`), `admin.ts` (clave secreta, `server-only`), `proxy.ts` (`updateSession`).
- `src/proxy.ts`: llama a `updateSession`; matcher excluye `ingresar`, `_next/static`, `_next/image`, `favicon.ico` e imágenes.
- `src/models/users.model.ts`: único importador del cliente admin. `findAppUser`, `listAppUsers` (sesión, RLS), `createAppUser`, `resetAppUserPassword`, `markPasswordChanged`, `setAppUserActive` (admin). Mapea snake_case a `AppUser`.
- `src/controllers/session.controller.ts`: `requireSession`, `requireRole` (lectura de usuario con `cache()`).
- `src/controllers/auth.actions.ts`: `signIn`, `signOut`, `changePassword`. `users.controller.ts`: `listUsers`. `users.actions.ts`: `createUser`, `resetPassword`, `setUserActive`.
- **Archivo extra no declarado en T5**: `src/controllers/action-result.ts` (`invalidInput(zodError)`, `failure(err, ctx)`): arma el `ActionResult` de error una sola vez para todas las actions de la entrega (DomainError y errores de RPC conocidos pasan, lo demás se loguea con ids y devuelve `GENERIC_ERROR_MESSAGE`). Las firmas pedidas no cambiaron.

## Reglas implementadas (T5 / 7.3)
- Proxy: `getClaims()`, sin sesión redirige a `/ingresar` (conserva cookies limpiadas), nunca toca la base.
- Rol siempre de `app_users`. `requireSession`: sin sesión o inactivo a `/ingresar`. `requireRole`: temporal a `/cambiar-contrasena`, rol distinto a `/sin-acceso`.
- `signIn`: error único; si el usuario no tiene fila o está inactivo se cierra la sesión recién abierta y se devuelve el mismo error (evita bucle con sesión abierta pero sin acceso).
- `changePassword`: `updateUser` con sesión, después `must_change_password=false` con admin. `same_password` y `weak_password` salen como error en el campo `password`.
- Alta: contraseña de 10 caracteres (`crypto.randomInt`, sin 0/O/1/l/I), Auth con mail confirmado, insert con `created_by`; si falla el insert se borra el usuario de Auth. Mail repetido: `fieldErrors.email` (`email_exists` de Auth o 23505).
- Restablecer: flag temporal primero, luego contraseña, luego `revoke_user_sessions`. Desactivar: `active=false`, ban 876000h, sesiones. Reactivar: desban primero, después `active=true`. No se puede desactivar uno mismo.
- Tras cada mutación sin navegación: `refresh()` de `next/cache` (solo vale dentro de una Server Action).

## Verificado a mano contra el stack local (ruta temporal ya borrada)
- Login con admin semilla, error único con contraseña mala, `requireRole('admin')` y `listUsers` OK, también justo después de `signIn` en el mismo request.
- Usuario con temporal: `requireSession` pasa; `requireRole`, `listUsers`, `createUser` redirigen a `/cambiar-contrasena`. Tras cambiar la contraseña ya no, y `requireRole('admin')` lo manda a `/sin-acceso`.
- Mail repetido, Zod inválido, id inválido o inexistente, autodesactivación: mensajes correctos. Desactivar deja `active=false`, baneado y 0 sesiones; con la cookie vieja `requireSession` redirige a `/ingresar`; no puede entrar de nuevo; reactivar lo deja entrar. Restablecer deja flag y 0 sesiones.
- Proxy: `/` y `/dia` sin sesión dan 307 a `/ingresar`; `/ingresar` e `icon.png` no pasan por el proxy.
- **"A verificar en R0" (sesión borrada)**: Auth rechaza el refresh token y `auth.getUser(token)` da "Auth session missing". **Pero el access token ya emitido sigue valiendo hasta que vence** para `getClaims()` (verificación local de firma) y para PostgREST (la fila propia se sigue leyendo). El corte efectivo lo dan los flags: `active` en `requireSession` y `must_change_password`/`active` en `private.is_admin()`. Funciona, pero no hay que confiar en el cierre de sesiones como corte instantáneo.

## Pendientes para el hilo principal / frontend
- La página `/ingresar` NO debe redirigir a `/` solo porque haya cookie de sesión: un usuario inactivo con sesión abierta rebota de `requireSession` a `/ingresar` y se armaría un bucle. (Solo `signIn` y `signOut` tocan cookies; un Server Component no puede cerrar sesión.)
- Vista de usuarios: `createUser` y `resetPassword` devuelven la contraseña en `data.temporaryPassword`; mostrarla una sola vez.
- Atajos conocidos: `listAppUsers` tope de 200 filas sin paginar (hay un puñado de usuarios); un admin puede restablecerse a sí mismo (se queda sin sesión pero recibe la temporal); si `changePassword` pasa `updateUser` y falla el flag, el reintento tiene que usar otra contraseña (el mensaje de `same_password` lo dice).
- Sin pedidos de cambio de esquema.
