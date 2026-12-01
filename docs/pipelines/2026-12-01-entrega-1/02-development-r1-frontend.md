# R1 · Frontend de ajustes (T9)

## Qué se hizo
T9 completo: cuatro pantallas de Ajustes con la misma gramática (lista, "Agregar" en la cabecera, edición en diálogo, Desactivar/Reactivar), más `error.tsx` y `not-found.tsx` en español (pendiente de la revisión de R0).

## Archivos
- `src/views/settings/`
  - `settings-list.tsx`: `SettingsList`, `SettingsRow`, `RowFacts`/`RowFact` (lista de vidrio con divisores; lo inactivo va en gris ciruela con etiqueta, no con opacidad, para no bajar el contraste).
  - `form-dialog.tsx`: `FormDialog` (diálogo con disparador, monta el contenido recién al abrir, así cada apertura arranca el formulario con los valores actuales) y `DialogForm` (error general, campos, Cancelar + acción).
  - `active-toggle.tsx`: Desactivar (con `ConfirmDialog` que explica qué pasa) y Reactivar directo, con toast.
  - `pesos-text.ts`: centavos a texto de pesos para precargar los formularios ("1250000" a "12.500"). Reusa `formatMoney`.
  - `activities-view / activity-dialog`, `extras-view / extra-dialog`, `accounts-view / account-dialog`, `seasons-view / season-dialog / slot-dialog / slot-chip / delete-season-button`.
- `src/app/(panel)/ajustes/{page,actividades,adicionales,temporadas,cuentas}/page.tsx`: cada page llama a su controller y renderiza la vista. `/ajustes` redirige a `/ajustes/actividades`.
- `src/views/panel/settings-nav.tsx`: Actividades, Adicionales, Temporadas, Cuentas, Guías (`/ajustes/guias`, la hace T18), Usuarios.
- `src/views/panel/nav-links.tsx`: "Ajustes" apunta a `/ajustes/actividades`.
- `src/app/(panel)/error.tsx` (usa `retry`, la API de Next 16.4) y `src/app/not-found.tsx`.

## Contratos consumidos
`listActivities/Extras/Seasons/Accounts`, `saveActivity/Extra/Season/Account`, `setActivityActive/ExtraActive/AccountActive`, `addScheduleSlot`, `removeScheduleSlot`, `deleteSeason` (04-contracts R1, sin cambios). Esquemas de `settings.schema.ts` vía `useActionForm`.

## Decisiones
- **Sin `ajustes/layout.tsx`**: cada vista incluye `SettingsNav` y `PageContainer`, igual que Usuarios (R0). Un layout lo duplicaría con esa vista y con la de guías. No hacía falta.
- **"Interruptor"**: no hay `Switch` en `components/ui` y no se toca. Se usan los botones con palabra Desactivar/Reactivar de la gramática de Usuarios, que además son más claros para quien no es técnico. Temporadas y horarios: alta y baja, no activa/inactiva.
- La ayuda de "Pago al guía por bajada" está en la descripción de la pantalla y como ayuda bajo el campo. Si vale 0 la fila muestra "Falta cargarlo" (sin tarifa no se pueden cargar conteos).
- Una temporada se muestra con todas las actividades activas (para poder sumarles horarios) y las inactivas solo si ya tenían horarios ahí.
- Quitar un horario y eliminar una temporada piden confirmación y dicen que las salidas y reservas ya cargadas no cambian (la arquitectura lo garantiza: borrar un horario no afecta salidas).
- Los errores de `seasonId`/`activityId` del servidor (clave foránea, página desactualizada) no tienen campo: en `SlotDialog` suben a la alerta del formulario.
- Primitivas nuevas en `src/views/shared/`: ninguna (las nuevas viven en `views/settings`, solo las usa Ajustes).

## Comportamiento para el usuario
- Actividades: precio por persona, cupo por salida y pago al guía por bajada, cada uno con su rótulo. Editar abre un diálogo con los valores actuales (plata en pesos, no centavos). Nombre repetido: "Ya hay una actividad con ese nombre." bajo el nombre.
- Adicionales: igual, con precio por persona.
- Cuentas: nombre, titular, alias, CBU/CVU; "Cargá el alias, el CBU o los dos." bajo Alias.
- Temporadas: fechas en texto largo ("Del 1 de diciembre de 2026 al 31 de marzo de 2027"), horarios por actividad como chips con Quitar (44 px), "Agregar horario" por actividad. Fechas superpuestas: error bajo "Empieza". Horario repetido: error bajo la hora.
- Estados vacíos: Actividades explica que es lo primero que hay que cargar; Temporadas sin actividades lleva a Actividades con un botón; Adicionales, Cuentas y Temporadas sin filas dicen qué tocar.
- Todos los diálogos: Cancelar y la acción con palabra, foco atrapado y Escape (base-ui), etiquetas ligadas a cada campo.
- Solo rol admin: las pages y actions ya verifican el rol; la UI no oculta nada por rol.

## A11y
Cada campo con `label`, `aria-invalid` y `aria-describedby` (de `FormField`). Los botones de Editar y Quitar llevan `aria-label` con el nombre de la fila. Botones de 44 px o más, texto de 16 px.

## Verificado
`npm run typecheck` y `npm run lint` limpios. En el navegador (escritorio y tres iframes de 390 px): crear, editar, desactivar y toast en Actividades; error de nombre duplicado en Actividades y Adicionales; error de campo vacío en Cuentas; superposición de temporada y horario duplicado en Temporadas; alta y baja de un horario (restituido); `/no-existe` responde 404 con la pantalla en español. Capturas en `.impeccable/review/t9-*`.
Quedó una fila ficticia: la actividad "Tirolesa de prueba", inactiva (no hay forma de borrar actividades, por diseño).

## Pendientes y avisos
- El campo de hora usa `type="time"`: en un navegador en inglés muestra "12:00 p.m."; con el navegador en español de Argentina muestra 24 horas.
- `error.tsx` no se probó forzando un fallo de controller.
- `ActiveToggle` y `FormDialog` podrían servirle a Usuarios y Guías (T18) si quieren unificar; no se tocó `views/users`.
