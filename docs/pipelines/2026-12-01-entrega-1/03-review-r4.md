# Revisión R4 · Guías (M5 + T17 + T18)

**Veredicto: CHANGES REQUESTED**

Un bloqueante de plata en la migración (reproducido en la base local), y tres hallazgos mayores
en el frontend (sumas de plata en TypeScript, duplicación de las primitivas de T9, pagos de un
guía desactivado que quedan sin pantalla). El resto del backend está bien.

## Qué se revisó

- `supabase/migrations/20261201212808_guides.sql` (257 líneas)
- `src/models/guides.model.ts`, `guides.schema.ts`, `src/controllers/guides.controller.ts`, `guides.actions.ts`
- `src/views/guides/**` (11 archivos), `src/app/(panel)/guias/**`, `src/app/(panel)/ajustes/guias/**`
- Partes de guías de `src/models/types.ts` y `src/lib/errors.ts`

El repo no es git: no hay `git diff`; se leyeron los archivos enteros. `npm run typecheck` y
`npm run lint` pasan limpios (todo el árbol, al momento de la revisión).

Verificado contra la base local (`supabase_db_base`), con un guía descartable que se borró al
terminar:

- `anon`: sin `execute` sobre las seis RPC (`permission denied`), sin grants de tabla.
- `guide_lead` autenticado: 0 filas en `guides`, `guide_counts`, `guide_payments`;
  `guide_settlement` y `pay_guide` responden `not_authorized`.
- Admin autenticado directo por PostgREST: `delete` sobre `guides` y `update` sobre
  `guide_counts` dan `permission denied`. Las seis funciones son `SECURITY DEFINER` con
  `search_path = ''` e `is_admin()` en la primera línea.

## Hallazgos

### 1. BLOQUEANTE · `pay_guide` puede cerrar conteos que no sumó

`supabase/migrations/20261201212808_guides.sql:201-217` (y `:95-126`, `:228-246`)

El candado sobre la fila del guía solo frena a `add_guide_count` (por la FK). No frena a
`update_guide_count`, `delete_guide_count` ni `void_guide_payment`, que bloquean la fila del
conteo o del pago, no la del guía. `pay_guide` suma en una sentencia y cierra en otra, con el
mismo `where` re-evaluado: lo que cambie entre las dos queda cerrado con un monto que no lo
incluye.

**Reproducido**: conteo de 3 bajadas a $15.000 (pendiente $45.000). Sesión B abre transacción y
corrige a 5 bajadas; sesión A paga con `expected = 4500000`; B confirma. Resultado:

```
guide_payments.amount_cents = 4500000
suma de los conteos cerrados por ese pago = 7500000
```

El pago quedó registrado por $45.000 y cerró $75.000 de bajadas: al guía se le deben $30.000 que
el sistema ya no muestra, y el conteo quedó inmutable. Lo mismo, al revés, con
`delete_guide_count` (pago que incluye un renglón borrado) y con `void_guide_payment` de un pago
anterior del mismo guía que confirma entre la suma y el `update` (sus conteos reabiertos se
cierran bajo el pago nuevo sin estar en el monto). Dos personas en la oficina, una corrigiendo
el cuaderno y otra pagando, alcanza.

**Arreglo sugerido** (solo en `pay_guide`, migración nueva del hilo principal): tomar los
conteos pendientes con `for update` en una sola lectura que devuelva los ids y la suma, y cerrar
**por esos ids**, no repitiendo el `where`. Así un `update`/`delete` concurrente espera y recibe
`count_closed`, y lo que se reabra después queda pendiente. Alternativa equivalente: que
`update_guide_count`, `delete_guide_count` y `void_guide_payment` tomen primero el candado del
guía. Corregir también el comentario de la línea 201, que promete más de lo que el candado hace.

### 2. MAYOR · Plata sumada y multiplicada en TypeScript

- `src/views/guides/count-view.tsx:96-97` — total de bajadas y subtotal por guía con `reduce`
  sobre una lectura PostgREST (`listCountsByDate`, tope 500).
- `src/views/guides/count-row.tsx:56` y `:126` — `count.runs * count.unitRateCents`.
- `src/views/guides/settlement-view.tsx:131` — ídem en el detalle por día.

El contrato lo prohíbe dos veces (`CLAUDE.md`: "Sumas y totales en RPC, no en TypeScript";
arquitectura 7.11: "nada se suma en TypeScript"). Hoy los números dan bien (enteros, pocos
renglones), pero es una segunda definición de la fórmula fuera de SQL y un total que se trunca
sin error si la lectura llega al tope.

**Arreglo sugerido**: que el subtotal de cada conteo venga de la base (una columna generada
`runs * unit_rate_cents`, o `subtotalCents` en el jsonb de `guide_settlement` y en la lectura del
día) y que el total por guía del día salga de una RPC chica o del mismo agregado. `GuideCount`
suma `subtotalCents` y las vistas solo lo muestran.

### 3. MAYOR · T18 duplica las primitivas de ajustes de T9

- `src/views/guides/guide-dialog.tsx:28-50` y `:77-133` — reimplementa `FormDialog` + `DialogForm`
  de `src/views/settings/form-dialog.tsx` (mismas clases, mismo pie, mismo `FormAlert`).
- `src/views/guides/pay-guide-dialog.tsx:31-47` y `:70-120` — lo mismo otra vez.
- `src/views/guides/guide-row.tsx:15-27` y `:45-66` — reimplementa `ActiveToggle`
  (`src/views/settings/active-toggle.tsx`) línea por línea, y la fila es `SettingsRow`.
- `src/views/guides/guides-view.tsx:25` — el `<ul>` es `SettingsList` copiado clase por clase.
- `src/views/guides/guide-row.tsx:31` — atenúa lo inactivo con `opacity-80`, justo lo que
  `SettingsRow` evita a propósito para no bajar el contraste.

La tarea pedía "misma gramática que los ajustes de T9" y `CLAUDE.md` dice "nunca una segunda
versión de lo mismo". Cuando el restyle en curso cambie `FormDialog`, estas tres copias quedan
distintas.

**Arreglo sugerido**: `GuidesView` con `SettingsList`/`SettingsRow`/`ActiveToggle`;
`GuideDialog` y `PayGuideButton` con `FormDialog` + `DialogForm` (`submitLabel`, `pendingLabel`
ya son props). Importar desde `src/views/settings/**` no es tocarlo. Si a `ActiveToggle` le
falta mostrar el error en la fila en vez de un toast, se extiende ahí, una vez.

### 4. MAYOR · Los pagos de un guía desactivado y al día no se ven ni se pueden anular

`src/app/(panel)/guias/liquidacion/page.tsx:15-17`, `guides.sql:170-174`

El historial solo se arma para los guías que devuelve `guide_settlement` (activos, o inactivos
con pendiente). Caso: se le paga todo a un guía, se lo desactiva, y al otro día se descubre que
el pago estaba mal. El guía ya no figura en la liquidación, así que su historial y el botón
"Anular pago" no existen en ninguna pantalla. La arquitectura 7.11 dice que un guía desactivado
"conserva su historial: sus conteos y pagos siguen visibles". Hoy la única salida es reactivarlo,
y nada en la pantalla lo sugiere.

**Arreglo sugerido**: el más chico es que la liquidación liste también a los inactivos que
tienen algún pago no anulado reciente, o un enlace "Ver pagos" en la fila del guía en
`/ajustes/guias`. Decisión del hilo principal.

### 5. MENOR · Orquestación y N+1 en la página de liquidación

`src/app/(panel)/guias/liquidacion/page.tsx:15-17` — la página hace una consulta de pagos por
guía (N consultas, cada una con su `requireRole`) y arma el mapa. Es orquestación: va en el
controller, y con una sola lectura. Con diez guías no duele; es la forma la que está mal.

### 6. MENOR · Una vista importa de un modelo

`src/views/guides/settlement-view.tsx:5` importa `GuidePaymentRow` de `@/models/guides.model`
(archivo `server-only`). Es `import type`, no rompe nada, pero es la única vista del repo que
importa un `.model`. Mover el tipo a `src/models/types.ts`.

### 7. MENOR · Campos armados a mano en vez de `FormField`

`src/views/guides/count-row.tsx:79-116`, `void-payment-dialog.tsx:62-79`,
`settlement-view.tsx:38-43` — etiqueta, input, `aria-invalid`, `aria-describedby` y error
escritos a mano. `FormField` (`src/views/shared/form-field.tsx`) ya hace eso con render prop y
no depende de react-hook-form.

### 8. MENOR · `runs` sin máximo

`src/models/guides.schema.ts:26` — escribir 99999999999 bajadas pasa Zod y revienta en Postgres
(`integer out of range`) con el mensaje genérico. Un máximo razonable con su mensaje, y de paso
frena el error de tipeo (100 por 10).

### 9. Detalles

- `src/views/guides/settlement-view.tsx:123-124` — vuelve a ordenar `counts`, que la RPC ya
  devuelve ordenados por día e id.
- `src/views/guides/pay-guide-dialog.tsx:59` — "Se cargaron bajadas nuevas" también sale cuando
  alguien corrigió o quitó un renglón. Es el texto que pide la tarea; avisar si se quiere "Cambió
  lo pendiente".
- `src/views/guides/count-view.tsx:67` — `aria-disabled` en un `<span>` sin rol no se anuncia.
- `src/models/guides.schema.ts:35` — `expectedCents` sin mensaje; no es un campo de la persona,
  pero si fallara el envío se frena sin decir nada.

## Bloqueantes

1. `supabase/migrations/20261201212808_guides.sql:201-217` — `pay_guide` cierra conteos que no
   sumó (hallazgo 1).

Antes del commit también: hallazgos 2, 3 y 4.

## Fuera de R4 (se anota, no cuenta)

`service_role` tiene todos los privilegios de tabla y `execute` sobre las RPC de guías por los
privilegios por defecto de Supabase; la arquitectura 7.7 dice "nada más" que `app_users`. Pasa
igual en las migraciones anteriores: es un tema del conjunto, no de M5.

## Lo que está bien

- RLS, grants por columna y `revoke` de `public, anon` correctos y comprobados con tres roles.
- `add_guide_count` contra `pay_guide` sí queda serializado por la FK, y el doble pago da
  `nothing_to_pay`.
- Tarifa congelada, monto del pago escrito una vez por la base, anulación con motivo que reabre.
- Actions: `'use server'` en la primera línea, solo funciones async, Zod + `requireRole` antes
  de actuar, logs solo con ids, errores de RPC puestos debajo del campo.
- Sin nombres ni teléfonos en rutas, `<title>` ni logs. Fechas en hora argentina en SQL y en TS.
- Textos claros, confirmación en quitar, desactivar y anular, estados vacíos con el paso siguiente.
