# Rediseño, carril C: calendario mensual, ajustes y usuarios

Contrato visual: `.impeccable/surfaces/src-app-panel-dia-fecha-page-tsx.md`. Cubre T19.

## T19 Calendario mensual `/calendario/[mes]`
- `src/app/(panel)/calendario/page.tsx` redirige al mes actual (hora argentina). `[mes]/page.tsx` llama a `getCalendar(mes)` (valida rol y formato; mes inválido da 404) y renderiza `views/calendar/month-view.tsx`.
- Escritorio (lg): grilla lunes a domingo con `monthGrid`; cada día es un enlace a `/dia/<fecha>` con el número (hoy en círculo negro) y una línea por actividad con reservas ("Rafting 30", pastel y punto de `activityTone`). Cantidades = `occupied` por actividad, sumadas en SQL; no se suma nada en TypeScript. Días de meses vecinos en gris.
- Celular: lista de los días con reservas (fecha a la izquierda, actividades a la derecha), no grilla. Vacío con texto que dice qué pasa.
- Encabezado: mes grande, ‹ Hoy › (mes anterior, mes actual, siguiente) y Día / Mes. "Día" lleva a hoy si hoy está en el mes, si no al día 1.
- `views/calendar/view-switch.tsx`: el control Día / Mes. `day-view.tsx` (carril A) tiene una copia inline; puede importar éste y borrar la suya.
- Accesibilidad: cada día tiene `aria-label` ("martes 1 de diciembre: Rafting 30 personas"); hoy lleva `aria-current="date"`. Sin nombres ni teléfonos.

## Ajustes y usuarios
- `settings/settings-list.tsx`: `SettingsList` sobre `surface` con divisores `line`; `SettingsRow` ahora acepta `aside` (plata a la derecha) y mantiene `title/active/inactiveLabel/actions/children` (la usa guías). Se reemplazaron `RowFact/RowFacts` por `RowDetail` (gris) y `RowAmount` (cifra + "por persona"). El monto va a la izquierda en celular y a la derecha desde `sm`.
- `settings/active-switch.tsx` (nuevo): interruptor "Activa" (`role="switch"`, 44 px de alto). Apagar pide confirmación que dice qué pasa; encender es directo; toast en ambos. Mismas props que `shared/ActiveToggle` pero genérico en `id` (número o texto), así lo usan también usuarios. Reemplaza al botón rojo "Desactivar" en actividades, adicionales, cuentas y usuarios. "Editar" queda como botón visible (más claro que un menú "⋯" para quien no es técnico).
- Temporadas: cada temporada es una tabla horario por actividad: columnas = las horas que existen en la temporada, filas = actividades (pastilla de color), chips de la hora en el pastel de la actividad con su "x" (quitar, con confirmación), "–" donde no hay salida y "Agregar horario" al final. En celular cada actividad lista solo sus horas. "Eliminar temporada" pasó a texto rojo sin relleno. `SlotChip` recibe `activityId` para el color.
- Usuarios: misma fila, con interruptor y "Restablecer contraseña"; el confirm de desactivar ahora lo hace `ActiveSwitch`. Un solo estado de confirmación (restablecer) queda en `user-row.tsx`. El link "Cambiar mi contraseña" va con `cn()` porque `buttonVariants` solo deja `border-transparent` ganando sobre `border-border`.
- `glass`/`glass-flat` ya no se usan en mis archivos.

## Para el hilo principal
- `shared/active-toggle.tsx` lo sigue usando `views/guides/guide-row.tsx` (carril de guías): cambiar el import a `@/views/settings/active-switch` (mismas props) y borrar `ActiveToggle`.
- `buttonVariants()` sin `cn()` pierde el borde de `outline` en enlaces (también en las flechas ‹ › de la agenda y del mes, que quedan sin borde; coincide con la referencia).
- Prueba hecha (datos restaurados): adicional creado, editado, desactivado y reactivado ("Prueba carril C" quedó **desactivado**, no se puede borrar); horario 09:30 de Rappel agregado y quitado.
- Verificación: `npm run typecheck` y `npm run lint` limpios. Celular revisado en un iframe de 390 px (la ventana del navegador no se achica).
- Capturas: `.impeccable/review/{mes-desktop,mes-mobile,ajustes-desktop,ajustes-mobile,usuarios-desktop,temporadas-desktop}.png`.
