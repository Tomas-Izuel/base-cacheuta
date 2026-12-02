# 02 · Desarrollo frontend: feriados

## T3 · Ajustes → Feriados (hecho)

**Decisión del usuario que pisa el plan**: no hay "Eliminar". Quitar un feriado, importado o manual, siempre lo oculta. Por eso:
- No se tocó `delete-season-button.tsx`, `seasons-view.tsx` ni `active-switch.tsx` (la generalización del botón de borrar y las etiquetas "Visible/Oculto" del plan no aplican).
- Se usan botones "Ocultar" / "Mostrar" (acción, no estado) en un componente propio chico, en lugar de `ActiveSwitch`.

### Archivos
- `src/app/(panel)/ajustes/feriados/page.tsx`: lee `?anio=` con `holidayYearSchema.safeParse` (coerce); inválido o ausente cae al año actual argentino. Llama `listHolidays(year)`. Sin `@supabase/*`.
- `src/views/settings/holidays-view.tsx`: `PageContainer` + `SettingsNav` + `PageHeader` + `SettingsList`/`SettingsRow`/`RowDetail` + `EmptyState`. Navegación de año con enlaces `?anio=`; el botón del año vecino se apaga si `holidayYearSchema` no lo admite (el rango vive solo en el esquema).
- `src/views/settings/import-holidays-button.tsx`: "Traer feriados de <año>", `useTransition`, toast.
- `src/views/settings/holiday-dialog.tsx`: `FormDialog` + `useActionForm` + `holidaySchema`. Alta con `DateField` limitado a `<año>-01-01..12-31`; edición ("Renombrar") muestra el día como texto, solo cambia el nombre.
- `src/views/settings/holiday-visibility-button.tsx`: Ocultar (con `ConfirmDialog` que dice las consecuencias) y Mostrar (directo).
- `src/views/panel/settings-nav.tsx`: pestaña "Feriados" después de Temporadas.

### Contratos consumidos (ya existen)
`listHolidays`, `saveHoliday`, `setHolidayActive`, `importHolidays`, `holidaySchema`, `holidayYearSchema`, tipo `Holiday`. No se usa `deleteHoliday`.

### Comportamiento visible
- Toast al importar: "Se agregaron N, se quitaron M." o "Ya estaban todos los feriados de <año>." Errores de la fuente: mensaje del servidor tal cual, botón disponible de nuevo.
- Fila: nombre, fecha en palabras, marca "Importado" / "Cargado a mano", Ocultar/Mostrar, Renombrar. Oculto: nombre en gris, etiqueta "Oculto", botón "Mostrar".
- Errores de campo bajo el input con `aria-describedby`/`aria-invalid` (verificado: vacío y fecha repetida, "Ya hay un feriado ese día." bajo el día).
- Vacío: "Todavía no hay feriados de <año>. Tocá Traer feriados de <año>, o agregalos a mano."
- Línea de ayuda: la lista del año que viene es provisoria y se puede volver a traer.
- Mostrar/ocultar/importar refrescan la lista y el calendario del marco sin recargar (verificado: el mini calendario ya marca los feriados).
- Solo admin (lo resuelve el controller).

### Verificación
`npm run typecheck`, `npm run lint`, `npm run build` pasan. En el navegador (:3100, reiniciado con `.next/dev` borrado porque HMR quedó con un módulo viejo): importar 2026 ("Ya estaban todos"), ocultar y volver a mostrar "Año nuevo", diálogo de alta con errores, diálogo de renombrar, vacío en 2028. La ventana no achicó el viewport: el celular se verificó con un iframe de 390 px (sin scroll horizontal, objetivos de 44 px o más). No quedaron feriados de prueba; "Año nuevo" quedó visible. Se intentó agregar el 8/12 (ya existía) y fue rechazado.

### Pendiente / a revisar
- El mensaje del backend para fecha repetida es "Ya hay un feriado ese día." (el plan pedía sumar "Si está oculto, volvé a mostrarlo."). Ajustar en `CONSTRAINT_ERRORS` de `settings.actions.ts`.
- No se agregó primitiva a `src/views/shared/`.

## Cambio posterior: sin importación manual

El usuario decidió que los feriados se importan solos con un cron el 1 de cada mes (año actual y siguiente, se arma aparte). En la pantalla:
- Se borró `import-holidays-button.tsx` y el botón "Traer feriados de <año>" con su toast. Ninguna vista llama a `importHolidays`.
- Descripción: "Se actualizan solos el 1 de cada mes desde la lista oficial. Podés agregar los provinciales a mano y ocultar los que no correspondan."
- Vacío: "Todavía no hay feriados para <año>. Si es el año que viene, aparecen solos cuando se publiquen."
- "Agregar feriado" pasó a ser la acción principal del encabezado (botón lleno). El texto del diálogo de alta ya no menciona el año.
- Se mantiene selector de año, lista, Renombrar, Ocultar/Mostrar. Typecheck, lint y build pasan; verificado en navegador (escritorio y iframe de 390 px, sin scroll horizontal).
