# 03 · Revisión: anotar bajadas por guía

Fecha: 2026-12-02. Revisado: árbol de trabajo contra `HEAD` (sin commitear) más los archivos nuevos.

## Veredicto

**CHANGES REQUESTED** — un bloqueante, chico. El resto está bien y no frena el commit.

## Resumen

10 archivos modificados (146 líneas más, 399 menos), más `supabase/migrations/20261202180304_guide_day_counts.sql`
(133) y `src/views/guides/day-counts-dialog.tsx` (151). Se borran `add-count-form.tsx` y `count-row.tsx`.

Leí el diff completo, la migración, `pay_guide` y `void_guide_payment` (`20261201212808_guides.sql`), y las
primitivas que usa el diálogo (`QuantityStepper`, `FormField`, `useActionForm`, `FormDialog`, `action-result.ts`).
No repetí `typecheck`, `lint`, `build` ni los casos SQL de T1: los corrió el hilo principal. Lo único que ejecuté
fue el esquema de `runs` con un campo vacío (hallazgo 1). No abrí la pantalla en el navegador.

## Hallazgos

### 1. Bloqueante · Un stepper vacío se guarda como 0 y borra las bajadas pendientes, con la vista previa diciendo otra cosa

`src/models/guides.schema.ts:32`, `src/views/guides/day-counts-dialog.tsx:83`

`wholeNumber(RUNS_MESSAGE, 0)` es `z.coerce.number()`: `Number("")` es 0, y con mínimo 0 pasa la validación
(comprobado: `safeParse("")` devuelve `{ success: true, data: 0 }`; lo mismo con `" "` y `null`). Con el mínimo
anterior (1) el vacío fallaba con su mensaje; al bajar el mínimo a 0, el mensaje "Ingresá cuántas bajadas hizo en
el día; 0 si no hizo ninguna." ya no se dispara nunca para el vacío.

Del otro lado, la vista previa trata el vacío como "sin cambios": `parseRuns("") ?? row.runs`.

Caso: rafting tiene 5 pendientes a $8.000 congelados y la tarifa hoy es $10.000. La oficina abre "Corregir",
toca el número (el foco lo selecciona entero), lo borra para escribir otro y aprieta Enter o "Guardar bajadas".
El total al pie sigue diciendo las 5 bajadas y su plata. Se guarda `runs = 0`: la RPC borra el renglón pendiente.
Cuando lo vuelven a cargar, el renglón nuevo toma $10.000: se pierde la tarifa congelada y el guía cobra $10.000
de más por un error de tipeo que la pantalla no mostró. Si había pagadas, cae en `count_closed`, que al menos avisa.

Arreglo: que el esquema de `runs` rechace el vacío con `RUNS_MESSAGE` antes de convertir (el error aparece bajo el
stepper y no se envía). Con eso la vista previa puede quedar como está. Hacerlo en `guideDayCountsSchema`; si se
prefiere en `wholeNumber`, los otros tres usos tienen mínimo 1 y no cambian de comportamiento.

### 2. Menor · "1 pagadas"

`src/views/guides/count-view.tsx:113`

Con una sola bajada pagada de varias, el chip dice "1 pagadas". El diálogo ya resuelve el singular
(`day-counts-dialog.tsx:105`). Arreglo: el mismo singular en el chip.

### 3. Menor · Filas que no se pueden tocar: "$ 0 por bajada" y un "Corregir" que no corrige nada

`src/views/guides/day-counts-dialog.tsx:42`, `:50`, `:97`, `:135`

Una línea sin pendiente que no se puede subir (actividad que ya no se ofrece, o guía desactivado, con todo pagado)
queda con `rateCents = 0` y `min = max = pagadas`. Caso: guía desactivado con 3 de rafting, pagadas. La tarjeta
muestra "Corregir"; el diálogo abre una fila que dice "$ 0 por bajada", con el stepper trabado y "Guardar bajadas"
que no hace nada. T3 pedía no mostrar el botón "si no habría ninguna fila para editar".

Arreglo: no mostrar la tarifa cuando la fila no tiene tarifa que aplicar, y no mostrar el botón cuando ninguna fila
admite cambio (`max === paidRuns` en todas). No conviene sacar esas filas del diálogo cuando hay otras editables:
el total al pie dejaría de coincidir con el de la tarjeta.

### 4. Nit · La etiqueta visible no es el nombre accesible

`src/views/guides/day-counts-dialog.tsx:104`, `:112`

El `FormField` dice "Bajadas del día" y el input lleva `aria-label="Bajadas de <actividad>"`, que la pisa. Quien
usa control por voz dice lo que lee y no coincide. Más corto y sin el `aria-label`: usar "Bajadas de <actividad>"
como `label`.

### 5. Nit · Repeticiones chicas

- `"1 bajada" / "N bajadas"` está tres veces: `count-view.tsx:90`, `:103`, `day-counts-dialog.tsx:125`. No hay
  helper en `src/lib` ni en `src/views/shared`; alcanza con una función en `count-view.tsx` que importe el diálogo
  (ya importa el tipo de ahí).
- `MAX_RUNS = 50` (`day-counts-dialog.tsx:18`) repite el 50 de `guides.schema.ts:32` y el de la RPC. Si cambia uno,
  el stepper y la validación se desfasan.
- `parseRuns` (`day-counts-dialog.tsx:61`) repite la expresión de `quantity-stepper.tsx:47`.

### 6. Nit · `guide_inactive` para un guía que no existe

`supabase/migrations/20261202180304_guide_day_counts.sql:28`

Un `p_guide_id` inexistente devuelve "Ese guía está desactivado". No se llega desde la pantalla. No amerita un
código nuevo; lo dejo anotado.

### 7. Nit · `FIELD_OF_CODE` quedó con una sola entrada

`src/controllers/guides.actions.ts:27-39`

El plan pidió dejar `future_payment_date`, y está bien. Queda un mapa de una clave y `rpcFailure` usado también por
`voidGuidePayment`, que no tiene ningún código con campo. No es de este cambio; para la próxima vez que se toque.

## Lo que revisé y está bien

- **Candados**: `set_guide_day_counts` toma `for update` la fila del guía antes de leer, igual que `pay_guide`:
  se serializan, y como cada sentencia lee con su propia foto, el que entra segundo ve lo que dejó el primero.
  Mismo orden (guía, después conteos): sin deadlock. Con las tres RPC viejas eliminadas no queda otro escritor de
  renglones pendientes.
- **`void_guide_payment` en el medio** (no toma el candado del guía): toca solo renglones pagados y la carga solo
  los pendientes que leyó, por id. Recorrí los dos órdenes: los totales dan bien en ambos y, a lo sumo, quedan dos
  renglones pendientes que se funden en el próximo cambio, como dice el plan.
- **Lo pagado no se toca**: todo `update` y `delete` es por los ids leídos con `guide_payment_id is null`. El
  `update` cambia solo `runs`: la tarifa congelada se conserva. Sin cambio no escribe.
- **Permisos**: `is_admin()` en el cuerpo, `search_path = ''`, `revoke` de `public, anon`; `guide_day_totals`
  conserva firma y grants. La migración la escribió el hilo principal; los carriles no tocaron `supabase/`.
- **Índice del error**: `detail.activityId` llega como número y se busca en `parsed.data.counts`, que conserva el
  orden enviado; el diálogo arma valores iniciales y filas desde el mismo `rows`. `counts.<i>.runs` cae bajo su
  stepper. Sin `activityId` en el detalle, `findIndex` da -1 y el mensaje va al `FormAlert`.
- **Vista previa**: es la fórmula del plan, con la tarifa del pendiente más viejo, que es la que conserva la RPC al
  fundir. Es la única cuenta en el cliente; después de guardar todo vuelve a ser de la base.
- **Capas y rol**: `requireRole("admin")` en página, controller y action. Las vistas importan solo el esquema, los
  tipos y la action. El controller junta y ordena, no suma. Un día futuro se redirige en la página, así que
  `workDate` no puede fallar en silencio.
- **Código muerto**: ninguna referencia a lo eliminado en `src/` ni en los tipos generados. `GuideCount` sigue en
  uso por la liquidación.
- **Piso de diseño**: texto en 16 px o más (badge, hint, error y pastilla en `text-base`), botones de 44 px
  (`h-11`, `size-11`), montos con `tabular-nums`, total con `aria-live`. El carril frontend midió 360 px sin scroll
  horizontal; no lo volví a medir.
- Sin tests, sin dependencias nuevas, sin datos personales en logs (el contexto lleva solo ids).

## Bloqueantes

1. El campo vacío se guarda como 0 (hallazgo 1).

## Resolución (hilo principal)

- **Bloqueante resuelto**: `runs` en `guideDayCountsSchema` rechaza vacío antes de convertir (`z.preprocess` a `undefined`), con `RUNS_MESSAGE` bajo el stepper. Probado en el navegador: borrar el número de Rafting y guardar muestra el error y la base queda igual.
- "1 pagada" en singular en la tarjeta.
- Sin tarifa (fila que no se puede subir y sin pendiente) no se muestra "$ 0 por bajada"; el botón se oculta si ninguna fila es editable (`max <= paidRuns` en todas).
- `aria-label` del stepper pasa a "Bajadas del día de <actividad>": contiene el texto visible de la etiqueta.
- Quedan como están (nits): la plural "bajada/bajadas" repetida, `MAX_RUNS` en la vista, `parseRuns`, el `guide_inactive` para un id inexistente y `rpcFailure` con una sola entrada.

Veredicto final: **APROBADO** para commit.
