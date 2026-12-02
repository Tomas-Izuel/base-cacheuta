# 00 — Plan: Balance por actividad y "Cómo entró"

Entrega 2 (planillas y gráficos). Dos pedidos del usuario, textuales:

- **A)** "no encuentro un lugar para obtener la rentabilidad filtrando por actividad"
- **B)** "en balance me gustaría saber qué fue en efectivo, qué en transferencia y a cuál de las cuentas cargadas"

Los dos se resuelven en **Balance → Resultados** con **una sola migración** sobre `finance_summary`. Sin tablas, sin
pantallas nuevas, sin dependencias.

## Lo que hay hoy

- `public.finance_summary(p_from, p_to)` (última versión: `20261202210556_finance_summary_layers.sql`) arma todo desde
  `private.income_entries` (un renglón por pago, con `method` y `account_label`, **sin `account_id`**),
  `private.expense_entries` y `guide_counts` sin pagar. La llaman `getBalance` (una vez) y `getDay` de Hoy (cuatro).
- Resultados: veredicto, dos donas, "Día por día" y la tabla "Rentabilidad por actividad". El período vive en la
  dirección; el encabezado cuelga del layout y guarda, por pestaña, qué filtros sobreviven al cambio de período
  (`FILTERS` en `balance-chrome.tsx`; hoy Resultados no tiene ninguno).
- Ingresos y Egresos ya filtran por `?actividad=` y `?medio=` / `?categoria=` con `FilterSelect`.
- `payments_account_by_method`: transferencia **siempre** tiene cuenta, efectivo **nunca**, tarjeta **a veces**.
  Las etiquetas de `accounts` no son únicas: se agrupa por id, no por etiqueta.

## Observaciones al pedido

- **A no es un dato que falte: es que no se encuentra.** La rentabilidad por actividad ya está, en la tabla del fondo
  de Resultados, debajo de dos donas y un gráfico. El filtro se justifica igual porque agrega lo que la tabla no da
  (la evolución, las categorías de gasto, lo por pagar a guías y los medios de cobro *de esa actividad*), pero el
  arreglo de fondo es que haya una entrada arriba de todo y otra desde la propia tabla.
- **El margen filtrado no es la ganancia real de la actividad**: no carga alquiler, servicios ni nada de "General".
  Es el mismo número que hoy muestra su fila en la tabla; hay que decirlo en pantalla, no solo calcularlo.
- **B, tal como vino en el encargo (dos listas planas, por medio y por cuenta), se lee mal**: "Sin cuenta" repetiría
  el renglón de Efectivo. Va **una sola lista anidada**: cada medio y, debajo, sus cuentas.

## A) Rentabilidad por actividad

| Opción | A favor | En contra |
|---|---|---|
| 1. Solo subir la tabla o enlazarla | Cero base de datos | No da evolución ni categorías por actividad; pisa el carril de sizing |
| **2. Filtro `?actividad=` en Resultados (recomendada)** | Mismo patrón, parámetro y componente que Ingresos y Egresos; toda la pantalla responde | Cambia la firma de la RPC |
| 3. Pantalla propia por actividad | Dirección dedicada | Una segunda pantalla que repite Resultados |

**Dónde vive**: un `FilterSelect` "Actividad" (opción "Todas") arriba del cuerpo de Resultados, debajo de los atajos de
período: el mismo lugar que en Ingresos y Egresos. No va en `PeriodBar` (es de las tres pestañas y no conoce filtros).
`FILTERS.results` pasa a `["actividad"]` para que el filtro sobreviva al cambio de período. Segunda entrada: en la
tabla de rentabilidad, el nombre de cada actividad enlaza a Resultados con esa actividad.

**Qué muestra cada bloque con una actividad elegida**:

| Bloque | Filtrado |
|---|---|
| Veredicto | Las mismas cifras y frases, solo de la actividad; junto al rango, la pastilla de la actividad. Debajo, en gris: "Solo lo de Rafting. No cuenta los gastos generales (alquiler, servicios…), que no son de ninguna actividad." con enlace "Ver los gastos generales" a Egresos `?actividad=0` |
| Aviso de bajadas sin pagar | Solo las de esa actividad, y lo dice ("bajadas de Rafting") |
| "En qué se fue" | Igual, con las categorías de esa actividad; sus enlaces a Egresos llevan `actividad` |
| "De dónde entró" | **Se oculta** (sería un solo segmento); su lugar en la grilla lo toma "Cómo entró" |
| "Día por día" | Igual, con la serie filtrada |
| "Rentabilidad por actividad" | **Se oculta** (una fila que repite el veredicto). Para comparar, "Todas" |
| Sin movimientos | "No hay movimientos de Rafting en este período." con "Ver todas las actividades" |

**Reglas de la cuenta**: el filtro se aplica a los tres orígenes antes de sumar (ingresos por la actividad de la
reserva, egresos por `activity_id`, bajadas sin pagar por `guide_counts.activity_id`). Los egresos generales
(`activity_id` null) quedan **fuera**. `marginPercent` y `pendingGuidePercent` usan las mismas fórmulas sobre los
totales filtrados, sin caso especial. Todo lo filtrado coincide, cifra por cifra, con la fila de esa actividad en la
tabla sin filtrar. `actividad=0` o un id que no existe no es error: 0 se ignora (no hay "solo General" en Resultados)
y un id sin movimientos da ceros.

## B) "Cómo entró"

Una tarjeta nueva en Resultados, **lista, no gráfico**: un medio por bloque (ícono de `METHOD_ICONS`, nombre, monto,
porcentaje de lo que entró y cantidad de cobros) y, debajo, sus cuentas con monto y cantidad.

- **Sin tercera dona ni barra de colores**: los medios no son actividad, estado ni categoría, y DESIGN.md prohíbe una
  cuarta familia de color (Three Families Rule). Tres renglones con cifra se leen mejor que tres segmentos.
- **Cuentas**: se listan debajo de un medio solo si ese medio tuvo algún cobro con cuenta. Transferencia siempre;
  Efectivo nunca; Tarjeta solo si se usó alguna, y ahí lo que no tiene va como "Sin cuenta".
- **Cantidades sí**: "12 cobros" es lo que se coteja contra el resumen del banco. Con `formatCount`, que ya existe.
- **Lugar**: sin filtro, tarjeta de ancho completo entre las donas y "Día por día", con los medios en columnas
  (`auto-fit`, sin prop de variante); con actividad elegida, en el hueco de "De dónde entró". En celular, apilados.
- **Enlaces**: cada medio lleva a Ingresos con `?medio=` (y `actividad` si hay). Las cuentas **no enlazan** en esta
  pasada: filtrar Ingresos por cuenta pide otra firma nueva en `income_list`, y el CSV ya trae la columna Cuenta
  (pregunta 1).
- Respeta el filtro de actividad y solo cuenta cobros vigentes, por lo cobrado (lo mismo que `incomeCents`).

## La RPC

**Firma**: `public.finance_summary(p_from date, p_to date, p_activity_id bigint default null)`.

**Drop y create, no sobrecarga.** `create or replace` con otra lista de argumentos crea una segunda función; con las
dos vivas, la llamada de Hoy (`p_from`, `p_to`) calza en ambas y PostgREST responde ambigüedad (PGRST203). En la misma
migración: `drop function public.finance_summary(date, date)`, crear la de tres argumentos, y **repetir los permisos**
(una función nueva nace ejecutable por `public`): `revoke execute … from public, anon` y `grant execute … to
authenticated`. Las cuatro llamadas de Hoy siguen iguales: el tercer argumento toma su valor por defecto.

**Vista**: `create or replace view private.income_entries` agrega `account_id` **al final** (lo único que permite el
replace) y repite `with (security_invoker = true)`. `income_list` no se toca.

**Clave nueva**, siempre presente (también para Hoy, que la ignora):

```
incomeByMethod: [{
  method: "transfer" | "cash" | "card",
  cents, count,            -- cobros vigentes del período (y de la actividad, si hay filtro)
  percent,                 -- entero, parte de incomeCents; null si incomeCents = 0
  accounts: [{ accountId | null, label | null, cents, count }]   -- agrupado por account_id
}]
```

Solo medios con algún cobro; orden por `cents` descendente y después por medio; `accounts` igual, con el null al final.
Σ `cents` de los medios = `incomeCents`; Σ `accounts.cents` = `cents` de su medio (por eso Efectivo trae un único
renglón null: la vista decide no mostrarlo). Los porcentajes se redondean por separado y pueden no sumar 100.

Las demás claves no cambian de nombre ni de tipo; con `p_activity_id` null, tampoco de valor.

## Capas

- **Postgres**: lo de arriba. Sin índices nuevos (`payments_paid_on_idx`, `payments_account_id_idx` ya están).
- **Modelo / controller**: `financeSummary` acepta la actividad opcional; `getBalance` normaliza `actividad` con el
  `idParam` que ya existe y devuelve además la actividad elegida y la lista de actividades (todas, como Ingresos).
- **Vistas**: `results-view.tsx` y `balance-chrome.tsx`; "Cómo entró" en un archivo nuevo. Sin Server Actions (solo
  lectura), sin estado de cliente: la dirección es el estado.
- **Datos personales**: en la dirección solo viaja el id de la actividad. Las etiquetas de cuenta van en la respuesta,
  como ya van en Ingresos; no a la URL ni a logs.

## Riesgos

- **Choque de archivos**: el carril B de sizing está editando `results-view.tsx`, `donut.tsx` y `list-summary.tsx`
  (cambios sin commitear en el árbol). T3 arranca recién cuando eso esté commiteado.
- **Tipos generados**: después de T1 hay que correr `pnpm db:types`; sin eso `p_activity_id` no tipa.
- **Hoy**: cuatro llamadas con dos agregados más cada una. Costo menor; se mira a mano que Hoy cargue igual.

## Preguntas para el usuario

1. **¿Filtrar Ingresos por cuenta** (y que cada cuenta de "Cómo entró" enlace ahí)? Por defecto: **no ahora**; es una
   firma nueva en `income_list` más un filtro, y el CSV ya trae la cuenta. Se suma si lo piden al usarlo.
2. **¿Mostrar cuánto suman los gastos generales que quedan fuera** al filtrar? Por defecto: **solo la frase y el
   enlace** a Egresos generales, que muestra el total.
3. **¿Que la actividad elegida viaje al pasar a Ingresos o Egresos por las pestañas?** Por defecto: **no**; las
   pestañas hoy no arrastran filtros y en Egresos `actividad=0` significa otra cosa. Los enlaces de cada cifra sí la llevan.

Nada para la clienta.
