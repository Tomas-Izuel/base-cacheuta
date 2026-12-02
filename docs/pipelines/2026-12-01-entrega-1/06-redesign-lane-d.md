# Rediseño, carril D: guías y acceso

Mundo de la agenda (contrato en `.impeccable/surfaces/src-app-panel-dia-fecha-page-tsx.md`). Archivos propios: `src/views/guides/**`, `src/views/auth/**`; las páginas de `app/` no cambiaron.

## Qué cambió
- **Control Anotar bajadas / Liquidación** (`guides-nav.tsx`): mismo segmentado que Día / Mes (activo en tinta).
- **Conteo** (`count-view.tsx`, `add-count-form.tsx`, `count-row.tsx`): fecha grande con ‹ Hoy › (iguales a la agenda; el › se apaga en hoy). Barra de carga de una línea sobre fondo gris (Guía, Actividad, Bajadas, Agregar); al agregar queda el mismo guía y actividad y el foco vuelve a Bajadas. Debajo, un grupo por guía: iniciales, nombre, "N bajadas · $ X" (totales de la base) y sus renglones con `ActivityPill`, subtotal (`subtotalCents`), Corregir / Quitar; cerrado = "Pagado" con tilde. "Guardar" de la corrección pasó a botón primario.
- **Liquidación** (`settlement-view.tsx`, `pay-guide-dialog.tsx`, `void-payment-dialog.tsx`): una tarjeta por guía con avatar, último pago, el pendiente como cifra más grande y "Pagar $ X" (primario). Quienes tienen algo pendiente van primero. Bajadas por actividad con pastilla; detalle por día e historial plegados (`Disclosure` local con chevron). Anulados tachados con motivo y autor. Desactivado con pagos recientes: etiqueta y historial abierto. Diálogo de pago: monto grande, dos botones grandes (Efectivo / Transferencia con íconos), fecha, **nota opcional (campo nuevo: el esquema ya la aceptaba y no había dónde cargarla)**; `amount_changed` intacto. "Anular pago" ahora confirma en rojo (`destructive`).
- **Ajustes → Guías** (`guide-row.tsx`): `ActiveSwitch` + Editar y `RowDetail`, como el resto de Ajustes (pedido de lane C). El teléfono ya no va en naranja sino en tinta subrayada.
- **Ingresar / Cambiar contraseña** (`auth-frame.tsx` y formularios): fondo gris, tarjeta blanca `surface`, logo y título centrados, inputs de 48 px, botón primario a todo el ancho. Textos sin cambios. En "Cambiar contraseña" el "Volver sin cambiarla" y "Salir" quedan a todo el ancho.
- `glass`/`glass-flat` ya no aparecen en mis archivos. Los `buttonVariants()` sobre `Link` van envueltos en `cn()` (si no, el borde del outline se pierde).

## Decisiones
- El título de la liquidación sigue siendo "Liquidación" (igual que la pestaña). Sin sumas de plata en TypeScript: solo se muestran totales de la base.
- El avatar del guía usa `HolderAvatar` con el id del guía como tono; puede coincidir con el color de una actividad (decorativo, el texto lo dice todo).

## Verificado en http://localhost:3100
Agregar, corregir y quitar un renglón; pagar a un guía (con y sin medio: error en el campo) y anular con motivo; sesión: salir, contraseña equivocada ("El mail o la contraseña no coinciden."), volver a entrar. `npm run typecheck` y `npm run lint` sin errores en mis archivos.
Datos de prueba: renglones quitados; **queda un pago de $ 45.000 anulado ("Prueba de diseño") en el historial de Guía Ejemplo Uno** (los pagos no se borran).
Capturas: `.impeccable/review/{conteo,liquidacion,ingresar}-{desktop,mobile}.png`. Las de celular de conteo/liquidación son a 500 px y la de ingresar-mobile es un iframe de 390 px (el navegador compartido no dejó redimensionar).

## Pendientes
- El diálogo de pago en celular necesita scroll para llegar a "Confirmar pago" (la nota es opcional pero ocupa lugar).
- `ActiveToggle` (`views/shared`) ya no tiene usos desde mi carril.
- Durante la prueba `/ingresar` dio 404 unos segundos (recompilación del servidor por rutas de otro carril); volvió solo.
