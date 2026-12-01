# R4 frontend · T18 Frontend de guías

## Archivos
- `src/views/guides/`: `guides-view.tsx`, `guide-row.tsx`, `guide-dialog.tsx` (alta y edición en un solo componente; el formulario vive dentro del diálogo y se monta limpio en cada apertura), `count-view.tsx`, `add-count-form.tsx`, `count-row.tsx`, `settlement-view.tsx`, `pay-guide-dialog.tsx`, `void-payment-dialog.tsx`, `guides-nav.tsx`, `guides-error.tsx`.
- `src/app/(panel)/ajustes/guias/{page,error}.tsx`, `src/app/(panel)/guias/error.tsx`, `guias/conteo/page.tsx` (redirige a hoy), `guias/conteo/[fecha]/page.tsx`, `guias/liquidacion/page.tsx`.
- Primitivas nuevas en `shared/`: ninguna. No se tocó `settings-nav` ni `nav-links`.

## Comportamiento
- **/ajustes/guias**: lista (activos primero, como llega del controller), teléfono como `tel:`, "Desactivado" atenuado, "Agregar guía", "Editar", "Desactivar" (confirmación con "Su historial se conserva") y "Reactivar". Sin botón de borrar. Selector "Usuario del sistema (opcional)" con "Sin usuario"; al editar se suma el usuario ya vinculado a las opciones. Errores bajo cada campo (incluido `userId` ya vinculado).
- **/guias/conteo/[fecha]**: fecha inválida 404; fecha futura redirige a hoy. Día anterior / Hoy / Siguiente (deshabilitado desde hoy). Formulario de carga rápida (guía activo, actividad con su tarifa, bajadas); al anotar se conserva guía y actividad y se limpia solo "Bajadas". Renglones agrupados por guía con subtotal; pendientes: Corregir (inline) y Quitar (confirmación); pagados: marca "Pagado", sin acciones. Sin guías activos o sin actividades con tarifa: estado vacío con enlace a Ajustes (`/ajustes/guias`, `/ajustes/actividades`).
- **/guias/liquidacion?hasta=YYYY-MM-DD**: formulario GET (funciona sin JS); fecha inválida o futura cae a hoy. Por guía: total pendiente, bajadas por actividad, detalle por día (`<details>`), último pago. "Pagar a X" (outline: el único primario es "Confirmar pago de $ X" dentro del diálogo) pide fecha (default hoy) y medio (dos botones grandes, sin default a propósito: es plata). `amount_changed`: aviso "Se cargaron bajadas nuevas. Revisá el total antes de pagar.", `router.refresh()` y el diálogo pasa al nuevo monto con el medio ya elegido. Historial por guía (`<details>` "Historial de pagos"): fecha, medio, hasta qué día, monto, quién lo cargó; anulados tachados con "Anulado", autor y motivo; "Anular pago" pide motivo (obligatorio) y explica que las bajadas vuelven a pendientes. Guía sin pendiente: texto, sin botón.
- Enlace entre pantallas: `GuidesNav` (Anotar bajadas / Liquidación) arriba en ambas.
- Nombres y teléfonos de guías: nunca en URLs ni `<title>`; solo ids y fechas en rutas.

## Decisiones y límites
- `GuidePaymentRow` se importa solo como tipo desde `guides.model`.
- "Pagado el …": `GuideCount` no trae la fecha del pago (solo `guidePaymentId`), así que la marca es "Pagado" a secas, como pide T18.
- El historial se carga solo para los guías que figuran en la liquidación (activos o con pendiente): un guía desactivado, sin pendiente, no muestra su historial en esta pantalla.
- Una consulta de historial por guía (hasta 50 pagos cada una), en paralelo.
- `error.tsx` mínimos en `guias/` y `ajustes/guias/` (no existía ninguno en el panel). Carga: reusa `(panel)/loading.tsx`.

## Verificado en el navegador (:3100)
Alta con teléfono "12" → error bajo Teléfono; alta correcta; carga de renglones, error de bajadas vacías, corregir; liquidación $105.000 → otra pestaña carga 1 bajada → confirmar da `amount_changed`, el diálogo pasa a $120.000 con el aviso; pago OK (conteos "Pagado"); anular sin motivo → error en el campo, con motivo → pendiente reabierto y pago tachado en el historial; 390 px sin scroll horizontal (iframe de 390), botones y medios de pago ≥44 px. Limpieza: renglones quitados, pagos anulados (quedan en historial), guía de prueba "Guía Prueba R4" desactivado (no se puede borrar). Capturas en `.impeccable/review/guias-*`.
`npm run typecheck` y `npm run lint` pasan.

## Ronda de revisión R4 (03-review-r4.md)
- **Plata sin aritmética en TS**: `count-row`, el diálogo de quitar y el detalle por día de la liquidación usan `subtotalCents`. **Totales por guía del día (subtotal y bajadas)**: PostgREST no tiene los agregados activados (no hay `db_aggregates_enabled` en el rol `authenticator` ni en `config.jsonc`), así que no se pueden sumar sin un RPC. Los saqué de la cabecera del grupo en `count-view.tsx` (queda el nombre del guía y cada renglón con su subtotal). **Pendiente del hilo principal**: un RPC tipo `guide_day_totals(p_date)` que devuelva `guide_id, runs, subtotal_cents`; con eso se vuelve a poner la cabecera (`getGuideCounts` + `GuideCount` group header), unas pocas líneas.
- **Primitivas de T9**: `GuideDialog` y `PayGuideButton` con `FormDialog` + `DialogForm`; `GuideRow` con `SettingsRow` + `ActiveToggle` (el error ahora sale por toast, como en el resto de Ajustes); lista con `SettingsList`. Sin `opacity-80`. `GuideRow` pasó a ser Server Component. El diálogo de pago ya no tiene el aviso de éxito de guardar guía (se sacó el toast del alta/edición, igual que Cuentas).
- **Desactivados en la liquidación**: un guía inactivo sin pendiente muestra "Desactivado", un texto que lo explica y su historial abierto, sin botón de pagar. Verificado: pagado, desactivado, aparece en la liquidación con su historial y "Anular pago" funciona.
- **Una lectura**: `getSettlement(until)` ahora devuelve `{ settlement, payments }`; `listPaymentsByGuides(ids)` en el modelo hace un solo `.in("guide_id", ids)` (más recientes primero, tope `50 × guías`) y el controller reparte y corta a 50 por guía. `listGuidePayments` (por guía) se eliminó: no tenía otro uso. Límite conocido: el tope es global, no por guía.
- **Menores**: `FormField` en la edición de bajadas, el motivo de anular y la fecha "Hasta" (ésta con `TextField`, porque `FormField` recibe una función y no se puede pasar desde un Server Component); sin re-orden del detalle por día; sin `aria-disabled` en el span de "Día siguiente"; `createdByName` nulo no se muestra.
- Verificado en :3100 (reactivar guía, cargar renglón con subtotal de la base, pagar por transferencia, desactivar, liquidación con historial, anular, quitar renglón). `typecheck` y `lint` pasan.
