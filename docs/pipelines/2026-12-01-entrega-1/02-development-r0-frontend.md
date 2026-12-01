# R0 frontend: T6 (acceso, marco del panel, usuarios)

## Qué se hizo
- **Primitivas** (`src/views/shared/`): `form-field.tsx` (`FormField` con render prop y `TextField`, error debajo ligado con `aria-describedby`/`aria-invalid`), `money-field.tsx`, `password-field.tsx` (con "Mostrar"), `submit-button.tsx`, `form-alert.tsx`, `page-header.tsx`, `page-container.tsx`, `empty-state.tsx`, `confirm-dialog.tsx`, `use-action-form.ts`. `status-badge.tsx` ahora usa `EffectiveBookingStatus` y `PaymentStatus` de `src/models/types.ts` (Sin seña / Pago parcial / Señó / Pagó todo); `day-view.tsx` y `sample-day.ts` ajustados solo en tipos y valores.
- **`useActionForm({ schema, defaultValues, action, onSuccess })`**: react-hook-form + Zod del modelo; llama la action con `form.getValues()` (valores crudos); `fieldErrors` del servidor van a `form.setError` (mismo lugar que los del cliente); si no hay `fieldErrors`, el `message` queda en `formError` para `<FormAlert>`. Todo formulario nuevo lo reutiliza.
- **Acceso**: `/ingresar` (`(auth)/ingresar`), `/cambiar-contrasena` (`(auth)/cambiar-contrasena`, usa `requireSession`; `forced` = `mustChangePassword`; sin menú, con "Salir" si es obligatorio y "Volver sin cambiarla" si es voluntario). Vistas en `src/views/auth/`.
- **Marco**: `(panel)/layout.tsx` ya no tiene usuario fijo: `UserName` (async, `requireSession`) va dentro de `<Suspense>` con `Skeleton`. `AppShell` recibe `userName: ReactNode`. "Salir" es `SignOutButton` (`<form action={signOut}>`). Se suma "Cambiar contraseña" en el menú lateral de escritorio. `(panel)/loading.tsx` + `PanelLoading` (banda y tarjetas en `muted`, `role=status`, sin pulso con reduced-motion).
- **`/sin-acceso`** (`(panel)/sin-acceso`): `requireSession` (no `requireRole`, sería un bucle); redirige a `/cambiar-contrasena` si la clave es temporal.
- **`/ajustes/usuarios`**: lista (`ul` con filas que colapsan en celular), "Agregar persona" (único botón primario, diálogo con nombre, mail, rol), "Restablecer contraseña" y "Desactivar" con `ConfirmDialog` que dice la consecuencia, "Reactivar" directo. Para el usuario actual no hay desactivar ni restablecer: se ve "Sos vos" y "Cambiar mi contraseña". La contraseña temporal sale en `TemporaryPasswordDialog`: grande, `select-all`, botón Copiar (maneja el fallo del portapapeles), texto "Pasásela a la persona. No la vas a poder ver de nuevo.", no se cierra tocando afuera.
- **Navegación a Usuarios**: `SettingsNav` (`src/views/panel/settings-nav.tsx`), pestañas de Ajustes en una fila que se desliza; hoy solo "Usuarios". Se renderiza dentro de `UsersView`.
- `Toaster` (sonner) agregado a `src/app/layout.tsx`; se usa para confirmar desactivar/reactivar.

## Comportamientos visibles (para quien verifique)
- Login con campos vacíos: errores del esquema debajo de cada input; error del servidor sin campo ("El mail o la contraseña no coinciden") en alerta arriba del formulario.
- `<title>` fijo por pantalla ("Ingresar", "Usuarios", etc.); ningún nombre ni mail en títulos ni URLs.
- Crear/restablecer: la contraseña aparece una vez; cerrar solo con "Listo, ya se la pasé".
- Roles: `/ajustes/usuarios` exige `requireRole("admin")`; el ocultar botones es solo UX.

## Para el hilo principal
1. **Nav "Ajustes" apunta a `/ajustes/actividades`**, que no existe hasta R1 (404 mientras tanto). Cada pantalla nueva de Ajustes debe sumarse a `ITEMS` de `settings-nav.tsx` y renderizar `<SettingsNav />` (T9; guías en R4).
2. **Falta `src/app/(panel)/error.tsx`** (límite de error del panel): no está en los archivos de T6. Hay que asignarlo (el DESIGN pide estado de error en toda pantalla con datos).
3. El menú del panel se muestra completo también a roles sin pantallas (guía, jefe): cada enlace termina en `/sin-acceso`. Ocultar por rol requiere pasar el rol al marco; no se hizo para no leer la sesión en el layout.
4. Vía a "Cambiar contraseña" en celular: no está en la barra superior (poco lugar); se llega desde Usuarios (admin) o `/sin-acceso`. Si la clienta lo necesita en celular, decidir dónde.
5. `src/app/page.tsx` no se tocó (sigue redirigiendo al día de hoy).
6. Los diálogos de shadcn traen "Close" en inglés en el botón de cierre (`DialogContent`); se usó `showCloseButton={false}` y botones propios. Si otra tarea quiere esa X, hay que traducirla en `src/components/ui/dialog.tsx`.

## Verificación
`npm run typecheck` y `npm run lint` pasan (el backend ya estaba escrito). `/ingresar` renderiza (200, título correcto) y muestra los errores de campo en pantalla; las pantallas con sesión no se probaron en navegador (no hay Supabase local corriendo en esta corrida).
