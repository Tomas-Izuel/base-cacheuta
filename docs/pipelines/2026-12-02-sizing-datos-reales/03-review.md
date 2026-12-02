# 03 — Revisión: sizing con datos reales (carriles A y B)

**Veredicto: CHANGES REQUESTED** (un solo bloqueante, de contrato; el resto no frena).

## Alcance

Árbol sin commitear, 2026-12-02. 20 archivos de `src/views/**` modificados y 3 nuevos (`guide-search.tsx`,
`count-list.tsx`, `settlement-table.tsx`), más `DESIGN.md` y dos briefs de `.impeccable/surfaces/`. Sin tocar modelos,
controllers, actions ni migraciones desde estos carriles. `pnpm typecheck` y `pnpm lint` corridos de nuevo: limpios
(los 3 avisos viejos de `.impeccable/comps`). Sin archivos de test. No se revisó `supabase/seeds/` (fuera de alcance).

No abrí la app en el navegador: las medidas de los logs (choques de insignias, desbordes, alto del tooltip) las tomo
de los carriles, no las repetí.

## Bloqueante

### 1. [blocker] La fila de totales de Liquidación suma plata en la vista
`src/views/guides/settlement-table.tsx:42-46` (y se muestra en `:86-96` y `:126-134`)

`totalCents = guides.reduce((n, g) => n + g.pendingCents, 0)` es el total a pagar de la semana, calculado en un
componente de cliente. CLAUDE.md: "Sumas y totales en RPC, no en TypeScript". El comentario `shortcut:` no cambia el
contrato.

**Qué riesgo real tiene hoy: ninguno de número mal.** `guide_settlement` devuelve un solo `jsonb` con todos los guías
(no pasa por `max_rows`, no se pagina) y cada `pendingCents` ya viene sumado de la base, así que el total coincide.
Bloquea por regla, no por un caso que falle. Las únicas cuentas de plata que el repo acepta en el cliente son vistas
previas que el servidor recalcula (`new-booking-form.tsx:124`, `day-counts-dialog.tsx:79`); esta es la cifra final con
la que se decide cuánta plata llevar el día de pago.

Miré si ya existía el total: **no**. `getSettlement` (`src/controllers/guides.controller.ts:57-70`) devuelve
`{ settlement, payments }`, `guide_settlement` es un arreglo sin totales, y `finance_summary.pendingGuideCents` es por
rango (hasta 731 días), no "hasta la fecha".

**Arreglo más chico que cumple** (la migración la escribe el hilo principal):
- Una RPC de lectura `guide_settlement_totals(p_until date) returns jsonb`: `is_admin()`, `stable`,
  `security definer`, `search_path = ''`, `revoke … from public, anon` y `grant … to authenticated`. Un solo recorrido
  de `guide_counts` con `guide_payment_id is null and work_date <= p_until`: suma de `subtotal_cents`, suma de `runs`
  y cantidad de guías con saldo. Cubre los mismos conteos que la lista (todo guía con pendiente entra en
  `guide_settlement`).
- `guides.model.ts` una función, `getSettlement` la llama en paralelo y devuelve `totals`, la tabla lo recibe por prop
  y se borran las líneas 43-46.
- No cambiar la forma de `guide_settlement` (arreglo): tocaría modelo, tipos y vista por nada.

Salida alternativa, que solo puede dar Tomás: aceptar la excepción por escrito en CLAUDE.md. Sacar la fila de totales
también cumple, pero pierde lo que la auditoría pidió ("el total que se debe pagar no está en ningún lado").

`runsOf` por guía (`:27`) y `totalRuns` (`:45`) son sumas de cantidades, no de plata: el total entra en la misma RPC;
el de cada fila no lo pido.

## Hallazgos que no bloquean

### 2. [minor] Tercera copia de "sin tildes ni mayúsculas"
`src/views/guides/guide-search.tsx:11`

`fold` repite `normalize` de `src/views/users/user-guide-field.tsx:15` (que además compara nombres de guías) y la línea
de `src/views/shared/activity-pill.tsx:26`. CLAUDE.md: "Nunca una segunda versión de lo mismo". Escenario: alguien
corrige una (por ejemplo, espacios dobles) y el vínculo usuario-guía y la búsqueda dejan de coincidir para el mismo
nombre. Arreglo: una función en `src/lib/` usada por las tres.

### 3. [minor] El umbral de "compacto" está dos veces
`src/views/shared/money.tsx:5` y `src/views/finance/donut.tsx:30`

`COMPACT_FROM` y `COMPACT_FROM_CENTS`, los dos nuevos en este diff, los dos 10 millones. Si se cambia uno, la tarjeta
de Hoy y la dona abrevian a partir de montos distintos. Arreglo: una constante exportada desde `src/lib/money.ts`
(la dona es SVG y no puede usar `Money`, pero sí el mismo número).

### 4. [minor] "Faltan anotar" + búsqueda: el vacío dice algo falso
`src/views/guides/count-list.tsx:34-35`

Con "Faltan anotar" activo, buscar "Juan" (que ya tiene bajadas anotadas) muestra «Ningún guía coincide con "Juan"».
Juan existe; lo esconde el filtro. La oficina puede creer que no está cargado. Arreglo: cuando `onlyMissing` está
activo, decirlo en la frase ("entre los que faltan anotar") o ofrecer sacar el filtro.

### 5. [minor] La búsqueda no avisa el resultado al lector de pantalla
`src/views/guides/guide-search.tsx:18-45`, usada en `settlement-table.tsx:66` y `count-list.tsx:22`

Al escribir, la lista cambia sin ningún anuncio; `EmptyState` tampoco es `role="status"`. Arreglo: una línea
`sr-only` con `aria-live="polite"` ("3 guías") junto al campo.

### 6. [nit] Varios, todos en `src/views/guides/settlement-table.tsx` salvo indicación
- `:145` compara contra el texto `"Todavía no se le pagó"` para decidir el formato; ramificar por `g.lastPaidOn`.
- `:177` un `Owed` local con el mismo nombre que la primitiva `src/views/shared/owed.tsx` y otro significado
  (lo que se le debe al guía, no "Debe $ X" en rojo). No es duplicado, pero confunde: otro nombre.
- `:88`, `:128`, `:132`, `:146` plurales a mano cuatro veces; `count-view.tsx:29` ya tiene `plural`.
- `src/views/finance/flow-card.tsx:145-197` quedó con un nivel de sangría de más tras sacar el contenedor.
- `DESIGN.md` (sección Guías) apunta al brief `src-app-panel-guias-liquidacion-page-tsx.md`, que no se actualizó
  a tabla + búsqueda.

## Verificado sin hallazgos

- **Accesibilidad**: "Ver detalle" con `aria-expanded`, `aria-controls` solo cuando el panel existe, nombre del guía
  en `sr-only` y 44 px (`Button` por defecto es `h-11`). "Buscar guía" con `label` visible ligado por `useId`,
  "Borrar" de 44 px con texto. "Faltan anotar" con `aria-pressed`. Filas de "Falta cobrar hoy" y casillas del filtro
  con `min-h-11`; celda del mini calendario a 44 px. `Money compact` deja el monto exacto en `title` y `sr-only`.
- **Datos personales**: la búsqueda es `useState` en las dos pantallas; nada escribe en la dirección ni en el título.
  Los enlaces nuevos solo llevan fecha e id de salida (`today-cards.tsx:61`). El `title` de cada día lleva fecha,
  cantidad, temporada y feriado, sin nombres.
- **Capas**: las vistas nuevas no importan modelos (solo tipos) ni hacen fetch. El detalle de cada guía se arma en el
  servidor y pasa como `ReactNode`; `'use client'` quedó en la tabla, la lista y el campo.
- **DRY de las piezas nuevas**: usan `Input`, `Button`, `Table`, `Badge`, `EmptyState`, `HolderAvatar`, `Money`,
  `PayGuideButton`; no había un campo de búsqueda previo (`FormField` es para formularios con error). `Money` ganó
  una prop en vez de un componente nuevo.
- **`AvatarStack`**: revisé los casos 1, 2, 3 y más de 3 titulares, ancho y angosto: nunca más de 3 círculos (2 en
  angosto) y el "+N" cuenta bien. El único que lo usa es `departure-card.tsx`.
- **Plata en el resto**: gráfico, tooltip, "Falta cobrar" y Margen leen cifras de la base; solo ordenan o niegan para
  dibujar.
- **Piso de 16 px**: la insignia de 12 px y las iniciales de 14 px quedan por debajo. Son decorativas
  (`aria-hidden`), la cantidad exacta va en el nombre accesible, y es decisión explícita del usuario sobre la
  auditoría, asentada en DESIGN.md. No lo cuento como hallazgo.
- **Fuera de carril declarado**: `income-view.tsx` y `expenses-view.tsx`, una línea cada uno (`formatCount`). Aceptable.

## Lo bueno

Liquidación pasó de 13.833 px a una tabla que se recorre; el detalle se reutiliza sin cambios de contenido. El
gráfico de Hoy quedó en tres capas con leyenda cierta. Los desvíos respecto de la auditoría están dichos en los logs,
incluido el atajo que acá bloquea.

## Resolución (hilo principal, 2026-12-02)

- **Bloqueante resuelto**: migración `20261202224800_guide_settlement_totals.sql` (`is_admin()`, `stable`, `security definer`, `search_path=''`, sin `anon`). `getSettlement` la llama en paralelo y la tabla recibe `totals`; la vista ya no suma centavos. Verificado contra `guide_settlement` en local: mismas cifras (48 bajadas, 9 guías, $ 536.600); `anon` → permission denied.
- `foldText` en `src/lib/utils.ts`, usado por `guide-search`, `user-guide-field` y `activity-pill`.
- `COMPACT_FROM_CENTS` exportado de `src/lib/money.ts`, usado por `Money` y la dona.
- `count-list`: con "Faltan anotar" activo y un guía que sí existe, lo dice y ofrece "Mostrar todos los guías".
- `GuideSearchField` anuncia la cantidad con `aria-live="polite"`.
- Nits: rama por `g.lastPaidOn`, `Owed` local renombrado a `PendingAmount`, `finance.model` manda `activityId ?? undefined`.
- Quedan sin hacer (nits): plurales a mano en la tabla, sangría de `flow-card`, brief de liquidación.
