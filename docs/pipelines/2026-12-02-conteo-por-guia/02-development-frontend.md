# 02 · Desarrollo frontend: anotar bajadas por guía

Tarea implementada: **T3**. `pnpm typecheck` y `pnpm lint` limpios (con T2 terminado). Sin tests.

## Archivos

- `src/views/guides/count-view.tsx`: reescrito. Server Component, cero fetch. `CountViewData` = `date`, `today`, `guides: GuideDay[]`, `activities`. Una tarjeta por guía en el orden recibido (avatar, nombre, chip "Desactivado", "N bajadas · $X" o "Sin bajadas anotadas", botón del diálogo) y debajo una línea de solo lectura por actividad (pastilla, "N bajadas", subtotal, chip "Pagado" o "N pagadas"). Vacíos: sin guías -> EmptyState a Ajustes → Guías; sin actividades con tarifa -> EmptyState a Actividades arriba de la lista.
- `src/views/guides/day-counts-dialog.tsx`: nuevo, cliente. `FormDialog` + `DialogForm` + `useActionForm(guideDayCountsSchema, setGuideDayCounts)`.
- Borrados: `add-count-form.tsx`, `count-row.tsx`.

## Cómo se arman las filas del diálogo (`buildRows`)

- Guía activo: las `activities` ofrecidas (activas con tarifa) -> `max` 50. Más las líneas del guía cuya actividad ya no se ofrece -> `max` = su total actual (solo se pueden bajar).
- Guía desactivado: solo sus líneas, todas con `max` = total actual. No se muestran filas de actividades ofrecidas sin línea (un stepper trabado en 0 no sirve).
- Orden por nombre (`localeCompare "es"`) sobre la unión. `min` = `paidRuns`. Tarifa mostrada = `pendingRateCents ?? guideRateCents` (para las que ya no se ofrecen y sin pendiente, 0: no se puede subir igual).
- Valor inicial = `runs` de la línea, o 0. Se envían todas las filas, en el mismo orden que se renderizan, para que `counts.<i>.runs` del servidor caiga bajo su stepper.
- Si no hay ninguna fila, el diálogo devuelve `null` (no hay botón; nunca se envía `counts` vacío).
- Vista previa en vivo (`useWatch`): sin cambios -> `subtotalCents` de la línea; con cambios -> `(subtotalCents - pendingCents) + max(0, runs - paidRuns) × tarifa`. Es la única cuenta en el cliente.

## Comportamientos visibles

- Anotar a un guía 3 actividades = un diálogo, un guardado. Reabrir muestra lo cargado.
- Con bajadas pagadas el stepper no baja de ese número y la leyenda "N ya pagadas: no se puede bajar de ese número." la explica (va como `hint`, ligada por `aria-describedby`).
- Error por fila bajo su stepper (Zod o servidor); errores generales en el `FormAlert` del `DialogForm`.
- Éxito: `toast.success("Bajadas guardadas.")` y cierra; la action refresca la página.
- A11y: el spinbutton lleva `aria-label="Bajadas de <actividad>"` (la etiqueta visible "Bajadas del día" se repite por fila). Total en `aria-live="polite"`.
- Rol: pantalla solo admin (la página y la action lo verifican).

## Verificación visual

Una pasada en local: escritorio (tarjetas) y 360 px (diálogo con tres filas, `scrollWidth` 360, sin scroll horizontal). No se guardó nada.

## Desvíos del plan

Ninguno de fondo. Detalle: la etiqueta de cada fila es el texto fijo "Bajadas del día" y el nombre de la actividad va en la pastilla y en el `aria-label`.
