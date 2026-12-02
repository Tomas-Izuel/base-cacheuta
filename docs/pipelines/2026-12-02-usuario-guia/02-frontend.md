# 02 · Frontend (T3): alta de usuario vinculada a un guía

## Qué se hizo
- `src/views/users/user-guide-field.tsx` (nuevo): bloque del diálogo, se monta con `key={role}` para Guía y Jefe de guías.
  Opciones como tarjetas de radio (mismo estilo que `pay-guide-dialog`): "Ya está en la lista de guías" (solo si hay
  guías vinculables), "Crear el guía con estos datos" y, solo para Jefe, "Sin guía (no hace bajadas)". Debajo, el select
  de guías (`guide.guideId`) o el teléfono (`guide.phone`, con el aviso de que el guía lleva el nombre de la persona).
  Con una sola opción posible (Guía sin guías vinculables) no hay radios: va directo el teléfono.
- Valor por defecto mientras la persona no eligió: nombre que coincide con un único vinculable (sin tildes ni mayúsculas)
  → "existing" con ese guía; si no, Jefe → "none", Guía → sin elegir (o "new" si no hay vinculables). Si ya está en
  "existing" y el nombre pasa a coincidir después, se completa el guía.
- Errores: `guide.mode` y `guide` (Zod pone ahí el error si falta el objeto) bajo el grupo de radios; `guide.guideId`
  bajo el select; `guide.phone` bajo el teléfono. Los del servidor (`guide_not_linkable`) caen en `guide.guideId` por `useActionForm`.
- `create-user-dialog.tsx`: recibe `linkableGuides`, muestra el bloque según el rol; el diálogo ahora scrollea
  (`max-h` + `overflow-y-auto`) porque con el bloque no entra en celular.
- `users-view.tsx` exporta `UserWithGuide`; `user-row.tsx` muestra "Guía: <nombre>"; `page.tsx` pasa `{ users, linkableGuides }`.

## Decisiones
- El bloque tipa el formulario con `GuideFormValues` (forma plana) y el diálogo hace un único `as unknown as`:
  los paths de una unión discriminada no son navegables por RHF.
- Rol Administración: el bloque se desmonta; el backend descarta cualquier `guide` suelto.
- Sin primitivas nuevas en `shared/`.

## Verificado (dev server, 1440 y 390)
Cambio de rol muestra/oculta solo el bloque; Guía sin elegir → error bajo los radios; "new" con teléfono vacío → error bajo
el teléfono; coincidencia por nombre preselecciona. Alta real por el diálogo: Guía + guía existente (fila "Guía: Guía Ejemplo Dos",
contraseña temporal mostrada) y Jefe + "Sin guía" (por defecto sin coincidencia). Usuarios de prueba, vínculo y filas borrados.
No se probó a mano el teléfono inválido con valor (solo vacío) ni "new" creando guía.

## Cambios tras la revisión (03-review.md)
- B1: elegir un guía en el select marca `picked`; el nombre ya no lo pisa. Verificado en pantalla: preelegido Dos → Uno → nombre que no coincide / que vuelve a coincidir → Uno se queda.
- S1: se fue `GuideFormValues` y el `as unknown as`; el bloque usa el tipo real del formulario. `resetField("guide")` en vez de `{ mode: undefined }` y `getFieldState` para los errores.
- N1: si la action devuelve error en `guide.guideId`, el diálogo hace `router.refresh()`; el bloque suelta el guía elegido si ya no está entre los vinculables.
- N3: se recuerda el guía elegido; Crear → Ya está en la lista lo restaura (verificado), y solo si no hubo elección cae al del nombre.
- N5: `UserWithGuide` se importa (type-only) de `users.controller.ts`; ya no hay ciclo entre user-row y users-view.
- N6: se dejó el efecto con `key={role}`; con B1 resuelto no pisa nada.
