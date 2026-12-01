# 03 · Revisión R0 (T2 a T6 + M2)

**Veredicto: PASS-WITH-FIXES.** Dos arreglos de una línea antes del commit (hallazgos 1 y 2). El resto entra en R1.

## Alcance

Árbol de trabajo sin commitear sobre `75d3aa6`: 16 archivos modificados (+131 −55) más los nuevos de `src/controllers`, `src/models`, `src/lib/supabase`, `src/proxy.ts`, `src/views/{auth,panel,shared,users}`, `src/app/(auth)`, `src/app/(panel)/{ajustes,sin-acceso,loading.tsx}`, M1, M2 y `seed.sql`. `npm run typecheck` y `npm run lint` pasan. `20261201211348_bookings.sql` no se revisó: **no tiene que entrar en el `git add`**. `database.types.ts` coincide con M1 + M2 (no arrastra tablas de M3).

No se probó en navegador ni contra la base: lo de RLS y el flujo completo queda en lo verificado por el hilo principal, y el código no lo contradice.

## Hallazgos

### Antes del commit

1. **major · `src/controllers/action-result.ts:25` · mail en los logs.** `failure()` loguea `message` del error crudo. Los mensajes de Auth pueden citar el mail (GoTrue responde `Email address "x@y" is invalid` con código `email_address_invalid`). Caso: alta con un mail que pasa Zod y Auth rechaza → el mail de la persona queda en los logs de Vercel. Rompe "los logs llevan ids, nunca mail" (T5, Ley 25.326). Arreglo: loguear solo `name`, `code` y `status`, sin `message`.

2. **major · `src/lib/money.ts:21` · plata mal leída en silencio.** `parseMoneyCents` borra todos los puntos antes de validar. Medido: `"28000.00"` → 280.000.000 centavos ($ 2.800.000 en vez de $ 28.000); `"1.5"` → $ 15; `"1.2.3"` → $ 123. Caso: alguien pega un monto con punto decimal en un precio o en un pago y queda cien veces más grande, sin error. Hoy no lo usa ninguna pantalla, pero es el contrato de T4 y lo consumen R1 y R3. Arreglo: aceptar el punto solo como separador de miles bien formado (`\d{1,3}(\.\d{3})*` o dígitos sin puntos) y devolver `null` en lo demás; el mensaje del esquema ya explica el formato.

### En R1

3. **major · falta `src/app/(panel)/error.tsx` y `src/app/not-found.tsx`.** Si `listUsers` falla o una action tira por red, aparece la pantalla de error por defecto de Next, en inglés y sin menú. Lo mismo el 404: `nav-links.tsx:11-12` enlaza a `/calendario` y `/guias/liquidacion`, que no existen hasta R4 y R5. DESIGN pide estado de error en toda pantalla con datos. Arreglo: un `error.tsx` y un `not-found.tsx` en castellano con "Reintentar" y "Volver a hoy"; hasta que existan las rutas, sacar o deshabilitar esos dos enlaces.

4. **minor · `src/views/users/temporary-password-dialog.tsx:40` · Escape cierra el diálogo.** `disablePointerDismissal` solo frena el clic afuera; `onOpenChange` sigue llamando a `onClose` con Escape y la contraseña se pierde (hay que restablecer de nuevo). El log del frontend dice "se cierra solo con el botón". Arreglo: ignorar el cierre cuando el motivo es la tecla Escape. Sin verificar en navegador.

5. **minor · `supabase/migrations/20261201210216_users_and_roles.sql:6` · el "seguro por defecto" no cubre `public`.** Un `alter default privileges ... in schema public revoke execute ... from public` no revierte el `EXECUTE` global de `PUBLIC` (Postgres solo deja revertir por esquema lo otorgado por esquema). Las dos funciones de M1 están bien porque revocan a mano. Riesgo: una RPC de M3 en adelante que se olvide el `revoke ... from public` queda ejecutable por `anon`. Arreglo: en la próxima migración, el mismo `alter default privileges` sin `in schema`, o mantener el revoke explícito por función y corregir el comentario.

6. **minor · `src/models/payments.schema.ts:14,17` · reglas sin mensaje.** `accountId` y `discountPercent` usan `z.coerce.number()` sin texto: con `"abc"` sale `Invalid input: expected number, received NaN` debajo del input. Arreglo: pasar el mensaje al `coerce`, como ya hace `wholeNumber`.

7. **minor · `src/views/shared/use-action-form.ts:35-39` · error del servidor que no se ve.** Si `fieldErrors` trae una clave sin input en pantalla, no se muestra nada (`formError` solo se llena cuando no hay ninguna clave). En R0 no ocurre; en R2 sí: `z.flattenError` aplana `extras.0.quantity` a `extras`. Arreglo: mostrar `message` en `FormAlert` cuando alguna clave no corresponde a un campo registrado.

8. **nit · `src/views/day/day-view.tsx:10`** define su propio `DayBooking`, duplicado de `src/models/types.ts:102`. Se va con T12.

9. **nit · M1 y M2:** `service_role` conserva los privilegios por defecto (incluido `delete`) sobre todas las tablas nuevas; 7.7 dice "select, insert, update sobre `app_users` y nada más". La clave solo vive en el servidor.

## Lo que está bien

- Autorización: cada página y cada action empieza con `requireRole` o `requireSession`; el rol y la marca de temporal salen de `app_users`; no encontré bucles de redirección (`/ingresar` fuera del proxy y sin redirección propia, `/sin-acceso` y `/cambiar-contrasena` con `requireSession`).
- Cliente admin solo en `users.model.ts`; la clave secreta sin `NEXT_PUBLIC_`; `logging.serverFunctions: false` evita contraseñas en la consola de dev.
- Orden de pasos de 7.3 respetado, con compensación en el alta y sin autodesactivación.
- Capas: páginas finas, sin `@supabase/*`; las vistas importan solo `*.schema.ts`, `types.ts` y actions.
- Formularios: un esquema en cliente y servidor, errores debajo del input con `aria-describedby` y `aria-invalid`, mismo lugar para los del servidor.
- SQL: CHECK, únicos, exclusión de solapamiento, RLS con `(select private.is_admin())`, grants por columna sin `created_by`.
- Fechas en hora argentina con `Intl`; seña y descuento en enteros con la fórmula de 7.4.
- Títulos fijos, sin datos personales en URLs; `transcript.md`, `notas.md` y `.env.local` ignorados.
