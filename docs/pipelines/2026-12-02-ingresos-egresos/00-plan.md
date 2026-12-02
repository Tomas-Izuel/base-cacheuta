# 00 · Plan: balance (ingresos, egresos y rentabilidad)

Fecha: 2026-12-02. **Entrega 2** (fines de diciembre). Estado: **propuesta, falta aprobación**.

## 1. Problema y contexto

Pedido: "empecemos a construir el módulo de ingresos y egresos, siento que eso es lo que le falta", con
`impeccable` para el diseño. Respuestas del relevamiento:

- **Para qué se abre**: los dueños entran a **mirar resultados**: rentabilidad y gráficos de ingresos
  contra egresos. Cargar un egreso es una acción secundaria desde el mismo lugar.
- **Rentabilidad**: total del período y **por actividad** (ingresos atribuidos a la actividad menos los
  egresos cargados a ella); los egresos sin actividad se muestran como "General".

- **Referencia visual** (sumada el 2026-12-02, `docs/ui inspo/gastos-por-categoria.png`): una tarjeta
  "Spending · November" con una dona de gastos por categoría: cada categoría es un segmento grueso y
  redondeado, de su color, con su ícono y su monto; el total en el centro; al pasar por un segmento los
  demás se apagan a gris y el centro muestra esa categoría. Al lado, una lista. Ver 5.9.

Lo que `CLAUDE.md` ya fija: egreso = fecha, categoría (sueldos, termas, comida, alquiler, transporte,
nafta, servicios, otros), monto, detalle libre, actividad o campamento opcional. Tabla de ingresos y de
egresos filtrables con CSV que Excel abra bien. Dos gráficos (ingresos contra egresos; rentabilidad) con
el chart de shadcn. El pago a un guía cuenta como egreso de sueldos. Nada de plata se borra. Sumas en
RPC. Toda lista se pagina. Solo admin.

Restricciones: MVC, centavos enteros, hora argentina, Zod con un mensaje por regla, sin tests, pnpm,
ponytail. Usuarios de más de 50 años en PC, iPad y celular.

## 2. Alcance

**Entra** (parte de la entrega 2):

- Tabla `expenses` y carga / anulación de egresos.
- Pantalla de resultados: resultado del período, margen, la dona de egresos por categoría (referencia
  de Tomás) y la de ingresos por actividad, ingresos contra egresos en el tiempo, rentabilidad por
  actividad.
- Tabla de ingresos y tabla de egresos, filtrables, paginadas, con descarga CSV.
- Los pagos a guías aparecen como egresos de sueldos, repartidos por actividad.
- Cuarta entrada del menú.

**Fuera, a propósito** (cada una es de otro pipeline o nadie la pidió):

- **Cancelar una salida y devoluciones.** Es otro ítem de la entrega 2 con su propia lógica (estado en
  `departures`, egreso enlazado al pago original, WhatsApp, mail). Acá no se construye y **tampoco se
  agrega la columna** `refund_of_payment_id`: sumar una columna nula después no es destructivo, y una
  columna sin quien la escriba es código "para después". Ver 9.
- **Campamentos** (entrega 3): ni `camp_id` ni ingresos por alumno. Ver 9.
- Pendientes y notificaciones, botón de WhatsApp, recomendaciones.
- Editar un egreso (se anula y se carga de nuevo, igual que un pago).
- Comprobante, medio de pago o cuenta de origen del egreso: `CLAUDE.md` no los lista.
- Comparar contra el período anterior, presupuesto, metas, proyecciones.
- A quién se le pagó cada egreso (la lista de "payees" de la referencia) y el porcentaje de cada
  categoría sobre el total. Si se quiere el porcentaje, lo calcula la RPC, no la pantalla.
- Repartir los gastos generales entre actividades (ver 5.4).
- Filtro por cuenta destino en ingresos; búsqueda por texto.
- Ingresos que no vienen de una reserva (ver pregunta 10.2-a).

## 3. Lo que hay (hallazgos)

Esquema (`supabase/migrations/`, 8 migraciones commiteadas + `settlement_by_day` sin commitear):

- `payments`: `paid_on`, `method`, `account_id`, `covered_cents`, `discount_percent`, `collected_cents`
  (columna generada), anulación con motivo. **Ya es el libro de ingresos**: no hace falta tabla nueva.
  Camino a la actividad: `payments.booking_id → bookings.departure_id → departures.activity_id`.
- Los adicionales viven en `booking_extras` y entran en el total de la reserva; un pago no dice qué parte
  cubre de la actividad y qué parte de los adicionales.
- `guide_payments`: `paid_on`, `amount_cents` fijo, anulación con motivo. `guide_counts.guide_payment_id`
  une cada renglón (con su `activity_id` y `subtotal_cents`) al pago que lo cerró. `pay_guide` garantiza
  que el monto del pago es la suma de esos renglones, y un renglón pagado no se puede tocar. Al anular,
  los renglones se sueltan (`guide_payment_id = null`).
- No existe `expenses`, ni ningún índice por `paid_on`.
- Patrón de la casa: lectura por RLS `is_admin()`; toda escritura de plata por RPC `security definer` con
  `is_admin()` adentro; lecturas agregadas como RPC que devuelve **un documento `jsonb`** con la forma del
  tipo de TypeScript (`day_schedule`, `guide_settlement`), que `max_rows` (1000 en `config.jsonc`) no trunca.
- El esquema `private` existe, no está expuesto por la Data API y ya guarda ayudantes.

Código que se reusa tal cual: `requireRole`, `failure` / `invalidInput`, `toDomainError`, `formatMoney`,
`todayInArgentina`, `isCalendarDate`, `pastOrTodayDate`, `positiveMoney`, `optionalText`, `reason`,
`selectedId`, `PageHeader`, `PageContainer`, `EmptyState`, `Money`, `MoneyField`, `DateField`,
`FormDialog` + `DialogForm`, `useActionForm`, `ConfirmDialog`, `FormAlert`, `FormField`, `ActivityPill`,
`src/components/ui/table.tsx`, y el formulario GET de `until-form.tsx` (el filtro queda en la dirección).

Lo que casi sirve y se extiende en vez de copiar:

- `GuidesNav` es el control de segmentos que hace falta para Resultados / Ingresos / Egresos, pero tiene
  los ítems fijos. Se extrae a `src/views/shared/` y Guías pasa a usarlo.
- Ya hay **dos** diálogos de "anular con motivo" (`views/guides/void-payment-dialog.tsx` y uno en línea en
  `views/payments/payment-list.tsx`). Un tercero no: se extrae el de guías a `shared` y lo usan guías y
  egresos. El de pagos queda como está (tiene estado propio de la lista) y se anota como deuda.

Lo que falta instalar: el chart de shadcn (`src/components/ui/chart.tsx` + `recharts`). Es la única
dependencia nueva y está en el stack de `CLAUDE.md`.

Plan anterior que este documento cambia: `2026-12-01-entrega-1/00-architecture.md` 7.9 preveía
`expenses.guide_payment_id` con una **copia** del pago a guía como fila de egreso. Ver 5.3.

Herramientas: skill `supabase:supabase-postgres-best-practices` cargada; documentación de Route Handlers
leída en `node_modules/next/dist/docs/`; búsqueda web para CSV en Excel, chart de shadcn y margen contra
ROI. **Context7 no estaba disponible** (pide autenticación): la API del chart no quedó verificada y T4
tiene que leer la documentación antes de usarla. No hay base local levantada (`psql` no está instalado):
no conté filas reales.

## 4. Objeciones y riesgos del pedido

### 4.1 La fecha: esto es entrega 2 y la entrega 1 vence en 8 días

Lo digo sin vueltas: **no recomiendo codear esto antes del 2026-12-10**. Razones:

- Hay trabajo de la entrega 1 abierto ahora mismo (una migración `settlement_by_day` y `types.ts` sin
  commitear). Este pipeline toca `types.ts`, `errors.ts`, el menú y `package.json`: choca con eso.
- La clienta todavía no pasó la lista real de actividades y precios; la demo del 10 se juega en reservas,
  cobros y guías, no en gráficos.
- Los gráficos sin datos reales muestran barras inventadas. No suman a la demo y pueden restar.

Lo que sí conviene hacer ya: aprobar este plan y hacer el diseño con `impeccable` (T2), que no toca código.
Si la entrega 1 queda cerrada antes del 10 y sobra tiempo, el orden seguro es T1 + T3 (migración y
backend, todo aditivo) y dejar T4 para después de la demo.

A favor: la migración es **solo aditiva** (una tabla, dos vistas privadas, cinco funciones, tres índices).
No modifica ninguna RPC ni tabla existente, así que no puede romper la entrega 1.

### 4.2 "ROI" no aplica; lo honesto es resultado y margen

ROI = ganancia ÷ capital invertido. El sistema no conoce el capital invertido (gomones, caballos,
vehículos), así que cualquier "ROI" sería un número inventado. Lo que se puede calcular de verdad:

- **Resultado** = ingresos − egresos, en pesos.
- **Margen** = resultado ÷ ingresos, en porcentaje entero. En palabras: "de cada $ 100 que entraron,
  quedaron $ 34". Sin ingresos en el período, el margen no se muestra.

La pantalla usa "Resultado" y "Margen"; la palabra "rentabilidad" queda de título de la sección.

### 4.3 Sin egresos cargados, el número engaña

La rentabilidad vale lo que valga la carga de egresos. Si la oficina carga los cobros pero no el alquiler
ni la nafta, la pantalla muestra una ganancia que no existe. No se resuelve con código; se mitiga con dos
cosas baratas: el desglose de egresos por categoría (se ve de un vistazo que "alquiler" está en cero) y
el renglón de bajadas de guías sin pagar (5.3).

### 4.4 El margen por actividad no es el margen del negocio

Por actividad se resta solo lo cargado a esa actividad. El alquiler y los servicios quedan en "General".
Sumar los márgenes por actividad da más que el margen total, y eso es correcto: es lo que cada actividad
aporta **antes** de los gastos generales. La pantalla lo tiene que decir con una línea, no esconderlo.

### 4.5 Devoluciones mientras no exista su módulo

Hasta que se construya "cancelar una salida y devoluciones", una devolución no tiene camino propio. El
riesgo es que la oficina **anule el pago** para "arreglar" el número: eso es falso (la plata entró y
salió). Indicación interina: cargarla como egreso "Otros" con detalle "Devolución reserva N" y la
actividad. Cuando llegue el módulo de devoluciones, esas quedan como están.

## 5. Decisiones

### 5.1 Qué es un ingreso

Criterio de **caja** (percibido), que es como lleva la plata un negocio chico: un ingreso es un **pago no
anulado**, en la fecha `paid_on`, por lo **cobrado** (`collected_cents`, después del descuento). No
importa el estado de la reserva: una reserva cancelada cuya seña quedó sigue siendo plata que entró.
Lo que falta cobrar no es ingreso.

### 5.2 A qué actividad se atribuye un pago (y los adicionales)

| | A · Todo a la actividad de la reserva (**recomendada**) | B · Prorratear cada pago entre actividad y adicionales | C · Adicionales como renglón aparte por tipo |
|---|---|---|---|
| Cómo | pago → reserva → salida → actividad | Cada pago se parte según el peso de cada concepto en el total | Igual que B, con una fila por adicional |
| Cuadra con la tabla | Siempre, al centavo | Hay que redondear cada parte; pagos parciales y descuentos se reparten por convención | Igual que B, más filas |
| Lectura | "Rafting trajo $ X" incluye el transporte y el almuerzo que se vendieron con rafting | Precisión que el dato no tiene | Compite con las actividades por atención |
| Costo | Un join | Fórmula nueva de plata, en SQL y con su espejo | Lo mismo y más pantalla |

Con A, un adicional es parte de lo que vendió esa actividad. Consecuencia que hay que saber: el egreso de
termas o de comida conviene cargarlo a la actividad cuando se sabe cuál fue; si no, cae en "General".

### 5.3 Sueldos de guías: derivados, no copiados (cambia el plan de la entrega 1)

| | A · Derivar al leer (**recomendada**) | B · Copiar una fila en `expenses` por cada pago (plan 7.9 de la entrega 1) |
|---|---|---|
| Fuente de verdad | Una: `guide_payments` | Dos, sincronizadas a mano |
| Anular un pago a guía | Se refleja solo | `void_guide_payment` tiene que anular también el egreso |
| RPC de plata ya revisadas | No se tocan | Se reescriben `pay_guide` y `void_guide_payment` |
| Datos existentes | Nada que migrar | Migración que crea el egreso de cada pago viejo |
| Por actividad | Sale de `guide_counts` (cada renglón tiene actividad) | La copia es un monto solo: habría que partirla igual |
| Costo | La lista de egresos es una unión de dos fuentes | Una sola tabla al leer |

Con A:

- Un pago a guía vigente aparece en egresos como categoría **sueldos**, en la fecha `paid_on`, **una
  línea por actividad** (la suma de los renglones de esa actividad que cerró ese pago). Un pago de
  $ 50.000 que cubre rafting y cabalgata se ve como dos líneas, $ 30.000 y $ 20.000. Es más raro que una
  sola línea, pero es lo que hace que la tabla filtrada por actividad dé exactamente el número de la
  pantalla de resultados.
- Un pago anulado aparece una sola vez, tachado, con su motivo y sin actividad (sus renglones ya se
  soltaron), y no suma.
- Estas líneas no se anulan desde Egresos: llevan a Liquidación, que es donde vive esa acción.
- La categoría "sueldos" se sigue pudiendo cargar a mano para sueldos que no son de guías. El formulario
  avisa, al elegirla, que los pagos a guías ya se cuentan solos, para que no se carguen dos veces.

**Criterio de caja también acá**: el sueldo es egreso el día que se paga, no el día de la bajada. Una
semana sin liquidar se ve más rentable de lo que es. Por eso el resumen trae un dato más:
`pendingGuideCents`, las bajadas del período todavía sin pagar, que la pantalla muestra como aviso
("Hay $ X de bajadas de guías sin pagar; todavía no cuentan como egreso"). Es una suma más en la misma RPC.

### 5.4 Una sola definición de "qué cuenta"

Dos vistas en el esquema `private` (no expuestas por la API):

- `private.income_entries`: un renglón por pago, con su actividad, titular, medio, cuenta y si está anulado.
- `private.expense_entries`: los egresos cargados + los pagos a guías como se describe en 5.3.

Las tres lecturas (`finance_summary`, `income_list`, `expense_list`) leen **solo** de esas vistas. Así un
número de la pantalla de resultados y la tabla que lo explica no pueden discrepar: es la propiedad que
más confianza le da a quien mira la plata.

No se reparten los gastos generales entre actividades: cualquier prorrateo (por ingresos, por pasajeros)
es una convención que cambia qué actividad "parece" rentable.

### 5.5 Período

- El período es `desde` / `hasta` en la dirección (fechas, sin datos de nadie), igual que `?hasta=` en
  Liquidación. Se conserva al pasar entre Resultados, Ingresos y Egresos.
- Por defecto: **el mes en curso** (del 1 a hoy, hora argentina).
- Atajos, que son solo enlaces con esas dos fechas: "Este mes", "Mes pasado", la temporada en curso (o la
  última terminada, de la tabla `seasons` que ya existe) y "Este año". Más el rango a mano con dos
  `DateField`.
- Un rango inválido (fecha mal escrita, `hasta` antes de `desde`, más de 731 días) no da error: se
  muestra el mes en curso, como hace Liquidación con una fecha mala.
- El gráfico agrupa solo, según el largo: hasta 31 días por **día**, hasta 183 por **semana** (lunes a
  domingo), más por **mes**. Lo decide la RPC y rellena con cero los tramos sin movimientos.

### 5.6 Listas: una RPC por tabla, que sirve la página, el total y el CSV

`income_list` y `expense_list` devuelven un `jsonb` con la cantidad de renglones del filtro, el total en
plata (solo vigentes) y la página pedida. Con `p_limit = null` devuelven todo: eso es el CSV. Una función
resuelve tres cosas y `max_rows` no puede truncar nada en silencio.

Paginación por número de página (`?pagina=2`, 50 por página) y no por cursor: son unos miles de
renglones por temporada, y "Página 2 de 7" es lo que entiende quien usa la pantalla.

Los anulados **se ven** en la lista, tachados y con motivo, y **no suman**. En el CSV **no van**: así la
suma de la columna en Excel da lo mismo que la pantalla.

### 5.7 CSV que Excel en español abre bien

Generado en el servidor por un Route Handler GET (es una lectura; se descarga con un enlace común):

- UTF-8 **con BOM**, separador **`;`**, fin de línea CRLF, todos los campos entre comillas.
- Fechas `dd/mm/aaaa`. Plata como número con **coma decimal, sin `$` ni puntos de miles** (`12500,50`),
  para que Excel la tome como número y se pueda sumar.
- **Sin** línea `sep=;`: hace que Excel ignore el BOM y rompe los acentos.
- Los textos libres (detalle, titular) que empiecen con `=`, `+`, `-`, `@`, tabulación o retorno llevan
  un `'` adelante: evita que Excel los ejecute como fórmula. Importa más en la entrega 4, cuando el
  nombre del titular lo escriba el público.
- Nombre del archivo con el período y nada más (`ingresos-2026-12-01-a-2026-12-31.csv`), `no-store`.
- Límite conocido: el `;` es lo que espera Excel con Windows en español. En una PC con región en inglés
  las columnas no se separan. Hay que probarlo en la PC de la oficina (pregunta 10.1-e).

Datos personales: el CSV de ingresos lleva el **nombre del titular** (es lo que hoy tienen en Excel) y
nunca teléfono ni mail. El de egresos lleva el nombre del guía en los sueldos. Es un archivo que sale del
sistema: solo admin, y la decisión de incluir el nombre la confirma Tomás (10.1-f).

### 5.8 Egresos: reglas

- Fecha no futura (hora argentina). Monto mayor a cero. Categoría de la lista fija.
- Detalle opcional, hasta 300 caracteres; **obligatorio si la categoría es "otros"** ("Otros $ 50.000"
  sin detalle no le sirve a nadie). Va como CHECK.
- Actividad opcional; sin actividad es "General".
- Escritura solo por RPC (`add_expense`, `void_expense`), como los pagos. Anular exige motivo, guarda
  quién y cuándo, y es definitivo.

### 5.9 La dona de egresos por categoría (la referencia de Tomás)

Pasa a ser **el visual principal** de Resultados. Lo que se toma y lo que no:

| De la referencia | Acá |
|---|---|
| Dona de segmentos gruesos, redondeados y separados, uno por categoría | Sí |
| Ícono y monto sobre el segmento | Ícono siempre; el monto solo si el segmento es lo bastante largo para que entre a 16 px. Todos los montos están siempre en la lista |
| Total en el centro; al elegir un segmento, su nombre y su monto | Sí |
| Los demás se apagan a gris al elegir uno | Sí, y además el elegido se marca en la lista (no depende solo del color) |
| Fondo negro, perspectiva inclinada | No: `DESIGN.md` es solo modo claro y plano. Segmentos de color sobre la superficie blanca |
| Lista de "payees" al costado | Su lugar lo ocupa la **lista de categorías**: no tenemos a quién se le pagó, y no se agrega |

**Datos**: no cambia el SQL. `byCategory` de `finance_summary` ya trae cada categoría con su monto del
período, y `expenseCents` es el centro. Los sueldos de guías ya están adentro de "sueldos". Nada se suma
en TypeScript: el centro y cada monto son valores que llegan de la RPC; lo único que calcula el
navegador es la geometría del dibujo.

**El hover no alcanza** (iPad, celular, teclado, gente de más de 50):

- Elegir una categoría = pasar el mouse, **tocar** el segmento o **enfocar / tocar su renglón de la
  lista**. Tocar de nuevo, o afuera, vuelve al total.
- La lista es el control de verdad: un renglón por categoría con ícono, nombre y monto, cada uno un
  botón enfocable (`aria-pressed`), más el enlace a la tabla de egresos filtrada. Están **las ocho
  categorías**, de mayor a menor, las que no tienen gastos al final en gris con "$ 0": así se ve de un
  vistazo que falta cargar el alquiler (4.3).
- La dona es decorativa para un lector de pantalla (`role="img"` con una frase resumen); los números
  accesibles son los de la lista.
- Con "reducir movimiento", el cambio es instantáneo.

**Ocho colores y ocho íconos** (los valores exactos los fija T2 con `impeccable`; esto es lo que hace
falta y con qué no puede chocar):

| Categoría | Ícono (`lucide-react`, ya instalado) | Tono propuesto |
|---|---|---|
| Sueldos | `HandCoins` | violeta |
| Termas | `Waves` | turquesa |
| Comida | `Utensils` | amarillo |
| Alquiler | `House` | azul |
| Transporte | `Bus` | fucsia |
| Nafta | `Fuel` | lima |
| Servicios | `Zap` | celeste |
| Otros | `Ellipsis` | gris |

Restricciones para elegirlos:

- **No naranja**: es de la acción principal (The Orange Means Go Rule). **No rojo ni verde**: son la
  plata (debe / cobrado), y esta pantalla los usa para ganancia y pérdida.
- **No los pasteles de actividad.** Los pasteles son claros y apagados; los de categoría son colores
  llenos. Además la forma los separa: una actividad lleva punto o pictograma en pastilla; una categoría,
  su ícono en un círculo de su color. La misma pareja ícono + color se usa en la lista, en la tabla de
  egresos y en el selector del formulario.
- El ícono y el monto van en tinta sobre el color: cada tono necesita 4,5:1 contra la tinta. Segmentos
  vecinos se distinguen por el ícono y la separación, no solo por el tono (daltonismo).
- Esto agrega una **tercera familia de color** a `DESIGN.md`, que hoy dice que hay dos (The Two Families
  Rule). Hay que reescribir esa regla, no saltearla. Ocho tokens `--category-*` en `globals.css`.

**¿Lo puede hacer el chart de shadcn?** En principio sí, sin otra librería. El `Pie` de Recharts tiene
`innerRadius` / `outerRadius` (grosor), `cornerRadius` (puntas redondas), `paddingAngle` (separación) y
`minAngle` (que una categoría chica no quede como una raya). El centro se escribe con `Label` (shadcn
tiene el ejemplo "donut with text"), el ícono y el monto con un `label` propio, y el apagado con el
color de cada `Cell` según la categoría elegida. Dos salvedades:

- **No está verificado**: Context7 no respondió. T4 lo prueba contra la versión de Recharts que instale
  antes de construir el resto.
- En la referencia los segmentos chicos son **círculos** ("blobs"). Recharts recorta el `cornerRadius`
  cuando el arco es corto, así que pueden salir como pastillas angostas. Si no se logra, la alternativa
  son unas 40 líneas de SVG a mano: un `<circle>` por categoría con `stroke-dasharray` y
  `stroke-linecap="round"`, que da exactamente esa forma y sin dependencia. Es apartarse de "gráficos con
  el chart de shadcn" de `CLAUDE.md` para este gráfico puntual: lo decide Tomás (10.1-h).

**¿Ingresos por actividad en la misma forma?** Se puede y es barato: `byActivity` ya trae `incomeCents`,
y el componente es el mismo con otros segmentos (color `-dot` e ícono de cada actividad, que ya existen).
Lo recomiendo **al lado** de la de egresos ("En qué se fue" / "De dónde entró"), con una objeción: con
dos donas, el gráfico de barras de resultado por actividad sobra. Propuesta: la rentabilidad por
actividad queda como **tabla** (ahí hacen falta los números exactos), y el "gráfico de rentabilidad" que
pide `CLAUDE.md` es la línea de resultado dentro del gráfico de ingresos contra egresos en el tiempo.
Quedan tres gráficos y no cuatro (10.1-i).

## 6. SQL de la migración (la escribe el hilo principal)

`supabase migration new expenses_and_balance`. Solo aditiva. Va **después** de `settlement_by_day`.

```sql
-- Balance (entrega 2): egresos, y las lecturas de ingresos, egresos y rentabilidad.
-- Criterio de caja: ingreso = pago no anulado por lo cobrado, en paid_on. Sueldo de guía = pago a guía
-- no anulado, en paid_on, derivado (no se copia). Nada se borra: un egreso se anula con motivo.

create table public.expenses (
  id bigint generated always as identity primary key,
  spent_on date not null,
  category text not null check (
    category in ('sueldos', 'termas', 'comida', 'alquiler', 'transporte', 'nafta', 'servicios', 'otros')
  ),
  amount_cents bigint not null check (amount_cents > 0),
  detail text check (length(detail) <= 300),
  -- null = gasto general, no se carga a ninguna actividad.
  activity_id bigint references public.activities (id),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.app_users (id),
  voided_at timestamptz,
  voided_by uuid references public.app_users (id),
  void_reason text,
  constraint expenses_other_needs_detail check (category <> 'otros' or length(btrim(detail)) >= 1),
  constraint expenses_void_together check (
    (voided_at is null) = (voided_by is null)
    and (voided_at is null) = (void_reason is null)
    and (void_reason is null or length(btrim(void_reason)) between 1 and 300)
  )
);
create index expenses_spent_on_idx on public.expenses (spent_on);
create index expenses_activity_id_idx on public.expenses (activity_id);
-- Los períodos se leen por fecha de pago.
create index payments_paid_on_idx on public.payments (paid_on);
create index guide_payments_paid_on_idx on public.guide_payments (paid_on);

alter table public.expenses enable row level security;
create policy expenses_admin_read on public.expenses for select to authenticated using ((select private.is_admin()));
grant select on public.expenses to authenticated;

-- Única definición de "ingreso": un renglón por pago, con la actividad de su reserva.
create view private.income_entries with (security_invoker = true) as
select
  p.id as payment_id,
  p.paid_on as entry_date,
  d.activity_id,
  a.name as activity_name,
  p.booking_id,
  b.holder_name,
  p.method,
  ac.label as account_label,
  p.discount_percent,
  p.collected_cents,
  p.voided_at is not null as voided,
  p.void_reason
from public.payments p
join public.bookings b on b.id = p.booking_id
join public.departures d on d.id = b.departure_id
join public.activities a on a.id = d.activity_id
left join public.accounts ac on ac.id = p.account_id;

-- Única definición de "egreso": lo cargado a mano + los pagos a guías.
-- Un pago a guía vigente da un renglón por actividad (la suma de los conteos que cerró); uno anulado da
-- un solo renglón sin actividad, porque sus conteos ya se soltaron.
create view private.expense_entries with (security_invoker = true) as
select
  'expense'::text as source,
  e.id as source_id,
  e.spent_on as entry_date,
  e.category,
  e.detail,
  null::text as guide_name,
  e.activity_id,
  a.name as activity_name,
  e.amount_cents,
  e.voided_at is not null as voided,
  e.void_reason,
  u.full_name as created_by_name
from public.expenses e
left join public.activities a on a.id = e.activity_id
left join public.app_users u on u.id = e.created_by
union all
select
  'guide_payment', gp.id, gp.paid_on, 'sueldos', null, g.full_name,
  c.activity_id, a.name, c.amount_cents, false, null, u.full_name
from public.guide_payments gp
join public.guides g on g.id = gp.guide_id
join lateral (
  select gc.activity_id, sum(gc.subtotal_cents)::bigint as amount_cents
  from public.guide_counts gc
  where gc.guide_payment_id = gp.id
  group by gc.activity_id
) c on true
join public.activities a on a.id = c.activity_id
left join public.app_users u on u.id = gp.created_by
where gp.voided_at is null
union all
select
  'guide_payment', gp.id, gp.paid_on, 'sueldos', null, g.full_name,
  null, null, gp.amount_cents, true, gp.void_reason, u.full_name
from public.guide_payments gp
join public.guides g on g.id = gp.guide_id
left join public.app_users u on u.id = gp.created_by
where gp.voided_at is not null;

create function public.add_expense(
  p_spent_on date,
  p_category text,
  p_amount_cents bigint,
  p_detail text,
  p_activity_id bigint
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id bigint;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if p_spent_on > (now() at time zone 'America/Argentina/Buenos_Aires')::date then raise exception 'future_date'; end if;

  insert into public.expenses (spent_on, category, amount_cents, detail, activity_id)
  values (p_spent_on, p_category, p_amount_cents, nullif(btrim(p_detail), ''), p_activity_id)
  returning id into v_id;
  return v_id;
end;
$$;

create function public.void_expense(p_expense_id bigint, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_voided_at timestamptz;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;

  select voided_at into v_voided_at from public.expenses where id = p_expense_id for update;
  if not found or v_voided_at is not null then raise exception 'expense_already_voided'; end if;

  update public.expenses
  set voided_at = now(), voided_by = auth.uid(), void_reason = btrim(p_reason)
  where id = p_expense_id;
end;
$$;

-- Resultado de un período. Tipo FinanceSummary. Solo vigentes. El tramo del gráfico lo decide el largo.
create function public.finance_summary(p_from date, p_to date)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_unit text;
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 731 then raise exception 'invalid_range'; end if;

  v_unit := case when p_to - p_from <= 31 then 'day' when p_to - p_from <= 183 then 'week' else 'month' end;

  return (
    with m as (
      select entry_date, activity_id, null::text as category, collected_cents as income, 0::bigint as expense
      from private.income_entries
      where not voided and entry_date between p_from and p_to
      union all
      select entry_date, activity_id, category, 0::bigint, amount_cents
      from private.expense_entries
      where not voided and entry_date between p_from and p_to
    ),
    t as (
      select coalesce(sum(income), 0)::bigint as income, coalesce(sum(expense), 0)::bigint as expense from m
    )
    select jsonb_build_object(
      'from', p_from,
      'to', p_to,
      'bucket', v_unit,
      'incomeCents', t.income,
      'expenseCents', t.expense,
      'resultCents', t.income - t.expense,
      'marginPercent', case when t.income > 0 then round((t.income - t.expense) * 100.0 / t.income)::integer end,
      -- Bajadas del período todavía sin pagar: no son egreso hasta que se liquidan.
      'pendingGuideCents', coalesce((
        select sum(gc.subtotal_cents) from public.guide_counts gc
        where gc.guide_payment_id is null and gc.work_date between p_from and p_to
      ), 0),
      'byActivity', coalesce((
        select jsonb_agg(jsonb_build_object(
          'activityId', x.activity_id, 'activityName', x.name,
          'incomeCents', x.income, 'expenseCents', x.expense, 'resultCents', x.income - x.expense,
          'marginPercent', case when x.income > 0 then round((x.income - x.expense) * 100.0 / x.income)::integer end
        ) order by x.activity_id is null, x.name)
        from (
          select m.activity_id, a.name, sum(m.income)::bigint as income, sum(m.expense)::bigint as expense
          from m left join public.activities a on a.id = m.activity_id
          group by m.activity_id, a.name
        ) x
      ), '[]'::jsonb),
      'byCategory', coalesce((
        select jsonb_agg(jsonb_build_object('category', x.category, 'amountCents', x.amount) order by x.amount desc, x.category)
        from (select m.category, sum(m.expense)::bigint as amount from m where m.category is not null group by m.category) x
      ), '[]'::jsonb),
      'series', coalesce((
        select jsonb_agg(jsonb_build_object(
          'start', g.start::date,
          'incomeCents', coalesce(s.income, 0),
          'expenseCents', coalesce(s.expense, 0),
          'resultCents', coalesce(s.income, 0) - coalesce(s.expense, 0)
        ) order by g.start)
        from generate_series(
          date_trunc(v_unit, p_from::timestamp), date_trunc(v_unit, p_to::timestamp), ('1 ' || v_unit)::interval
        ) as g (start)
        left join (
          select date_trunc(v_unit, m.entry_date::timestamp) as start, sum(m.income)::bigint as income, sum(m.expense)::bigint as expense
          from m group by 1
        ) s on s.start = g.start
      ), '[]'::jsonb)
    )
    from t
  );
end;
$$;

-- Tabla de ingresos: cantidad de renglones del filtro, total cobrado (vigentes) y la página.
-- p_limit null = todo (CSV). Tipo IncomeList.
create function public.income_list(
  p_from date,
  p_to date,
  p_activity_id bigint,
  p_method text,
  p_limit integer,
  p_offset integer
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 731 then raise exception 'invalid_range'; end if;

  return (
    with f as (
      select * from private.income_entries e
      where e.entry_date between p_from and p_to
        and (p_activity_id is null or e.activity_id = p_activity_id)
        and (p_method is null or e.method = p_method)
    )
    select jsonb_build_object(
      'rows', (select count(*) from f),
      'collectedCents', (select coalesce(sum(collected_cents), 0) from f where not voided),
      'items', coalesce((
        select jsonb_agg(jsonb_build_object(
          'paymentId', p.payment_id, 'date', p.entry_date, 'activityId', p.activity_id,
          'activityName', p.activity_name, 'bookingId', p.booking_id, 'holderName', p.holder_name,
          'method', p.method, 'accountLabel', p.account_label, 'discountPercent', p.discount_percent,
          'collectedCents', p.collected_cents, 'voided', p.voided, 'voidReason', p.void_reason
        ) order by p.entry_date desc, p.payment_id desc)
        from (
          select * from f order by entry_date desc, payment_id desc
          limit p_limit offset coalesce(p_offset, 0)
        ) p
      ), '[]'::jsonb)
    )
  );
end;
$$;

-- Tabla de egresos. p_activity_id: null = todas, 0 = generales (sin actividad). Tipo ExpenseList.
create function public.expense_list(
  p_from date,
  p_to date,
  p_category text,
  p_activity_id bigint,
  p_limit integer,
  p_offset integer
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then raise exception 'not_authorized'; end if;
  if p_from is null or p_to is null or p_to < p_from or p_to - p_from > 731 then raise exception 'invalid_range'; end if;

  return (
    with f as (
      select * from private.expense_entries e
      where e.entry_date between p_from and p_to
        and (p_category is null or e.category = p_category)
        and (
          p_activity_id is null
          or (p_activity_id = 0 and e.activity_id is null)
          or e.activity_id = p_activity_id
        )
    )
    select jsonb_build_object(
      'rows', (select count(*) from f),
      'amountCents', (select coalesce(sum(amount_cents), 0) from f where not voided),
      'items', coalesce((
        select jsonb_agg(jsonb_build_object(
          'source', p.source, 'sourceId', p.source_id, 'date', p.entry_date, 'category', p.category,
          'detail', p.detail, 'guideName', p.guide_name, 'activityId', p.activity_id,
          'activityName', p.activity_name, 'amountCents', p.amount_cents, 'voided', p.voided,
          'voidReason', p.void_reason, 'createdByName', p.created_by_name
        ) order by p.entry_date desc, p.source, p.source_id desc, p.activity_id)
        from (
          select * from f order by entry_date desc, source, source_id desc, activity_id
          limit p_limit offset coalesce(p_offset, 0)
        ) p
      ), '[]'::jsonb)
    )
  );
end;
$$;

revoke execute on function public.add_expense(date, text, bigint, text, bigint) from public, anon;
revoke execute on function public.void_expense(bigint, text) from public, anon;
revoke execute on function public.finance_summary(date, date) from public, anon;
revoke execute on function public.income_list(date, date, bigint, text, integer, integer) from public, anon;
revoke execute on function public.expense_list(date, date, text, bigint, integer, integer) from public, anon;
grant execute on function public.add_expense(date, text, bigint, text, bigint) to authenticated;
grant execute on function public.void_expense(bigint, text) to authenticated;
grant execute on function public.finance_summary(date, date) to authenticated;
grant execute on function public.income_list(date, date, bigint, text, integer, integer) to authenticated;
grant execute on function public.expense_list(date, date, text, bigint, integer, integer) to authenticated;
```

Notas para quien la escriba:

- **Es especificación sin ejecutar.** Probarla en local con los casos de T1 antes de commitear; después
  `supabase db advisors` y `pnpm db:types`.
- Las vistas van en `private` y **sin grants**: solo las leen las funciones `security definer`. Si el
  advisor se queja de alguna, no moverlas a `public`.
- Dentro de una función `security definer` las vistas se leen como el dueño; la puerta es `is_admin()`
  al principio de cada función, como en `day_schedule`.
- `date_trunc('week', …)` sobre `timestamp` sin zona da el lunes y no depende del huso: `entry_date` ya
  es una fecha de calendario argentina.
- `invalid_range` no se agrega a `MESSAGES`: el controller normaliza el período antes; si llega, cae en
  el mensaje genérico (igual que `invalid_counts`).
- Las sumas en `jsonb` viajan como número: muy por debajo de 2^53 en centavos.

## 7. Arquitectura

| Capa | Qué se agrega |
|---|---|
| Postgres | `expenses`; `private.income_entries`, `private.expense_entries`; `add_expense`, `void_expense`, `finance_summary`, `income_list`, `expense_list`; tres índices |
| `src/models` | `finance.schema.ts` (formulario de egreso, anular, etiquetas de categoría), `finance.model.ts` (cinco llamadas a RPC), tipos en `types.ts` |
| `src/controllers` | `finance.controller.ts` (resultados, ingresos, egresos, los dos CSV), `finance.actions.ts` (`addExpense`, `voidExpense`) |
| `src/lib` | `period.ts` (período por defecto, validación y atajos), `csv.ts` (armado del archivo), un código nuevo en `errors.ts` |
| `src/app` | `(panel)/balance/` (tres páginas finas), `api/balance/ingresos` y `api/balance/egresos` (CSV) |
| `src/views` | `balance/` (resultados, gráficos, tablas, filtros, formulario, anular); `shared/segmented-nav.tsx` y `shared/void-dialog.tsx` extraídos de guías; cuarta entrada en `nav-links.tsx` |
| `src/components/ui` | `chart.tsx` (shadcn) + `recharts` |

Nombres: en la interfaz y en la dirección es **Balance** (la palabra que ya usa `CLAUDE.md`); en el código,
`finance`. Rutas: `/balance`, `/balance/ingresos`, `/balance/egresos`.

Las páginas le pasan `searchParams` crudo al controller, que normaliza período, filtros y página en un
solo lugar; el Route Handler del CSV llama al mismo controller con los mismos parámetros. La dirección de
la tabla y la del CSV son la misma, cambiando el camino.

### 7.1 Pantallas (estructura y estados; el diseño visual lo hace `impeccable` después)

Las tres comparten: título "Balance", el control de segmentos **Resultados · Ingresos · Egresos** (el de
Guías, generalizado) y el control de período (atajos + desde / hasta + "Ver"). Contenedor de pantalla de
lista (hasta 1024 px). Ojo con `DESIGN.md`: la "banda con cifras sueltas" y el "tablero" fueron
rechazados; el resultado se presenta como una frase con jerarquía, no como cuatro mosaicos de KPI.

**Resultados (`/balance`)**. Acción principal (la única naranja): "Cargar egreso".

1. **El resultado del período**: lo primero y lo más grande. Resultado en pesos con su palabra
   ("Ganancia" o "Pérdida", nunca solo el color), y al lado ingresos y egresos. Debajo, el margen en
   palabras ("De cada $ 100 que entraron, quedaron $ 34").
2. **Aviso de guías sin pagar**, solo si `pendingGuideCents > 0`, con enlace a Liquidación.
3. **El visual principal: egresos por categoría**, la dona de 5.9 con su lista de las ocho categorías al
   lado (debajo en celular). Junto a ella, la dona de **ingresos por actividad** con su lista.
4. **Ingresos contra egresos en el tiempo** (`series`), con el resultado de cada tramo: es también el
   gráfico de rentabilidad. Con alternativa en texto (la capa de accesibilidad del chart o una tabla
   oculta a la vista).
5. **Rentabilidad por actividad**, tabla: Actividad · Ingresos · Egresos · Resultado · Margen, con
   "General" al final (sin ingresos ni margen) y la fila del total. Una línea aclara que "General" son
   los gastos que no se cargaron a ninguna actividad.

Cada renglón de las listas de 3 y cada cifra de 5 tiene su enlace a la tabla ya filtrada (ingresos de rafting → `/balance/ingresos` con
esa actividad y el mismo período).

Estados: cargando (esqueleto, `loading.tsx`); sin movimientos en el período (`EmptyState` que explica que
los ingresos salen de los cobros de las reservas y ofrece cargar un egreso; sin gráficos vacíos); sin
ingresos (el margen no se muestra); resultado negativo; error (`error.tsx`, como Guías).

**Ingresos (`/balance/ingresos`)**. Solo lectura; sin acción principal. Una línea dice que los ingresos
se cargan al cobrar una reserva.

- Filtros (formulario GET): período, actividad, medio de pago.
- Resumen del filtro, del servidor: "N cobros · $ X cobrado". Botón de contorno "Descargar CSV".
- Columnas: Fecha · Actividad · Titular (enlace a la reserva) · Medio y cuenta · Descuento · Cobrado (a
  la derecha, `Money`). Anulados tachados, con motivo, sin sumar.
- En celular, cada renglón apilado (fecha y monto arriba, el resto debajo); sin scroll horizontal.
- Paginador: "Anterior · Página 2 de 7 · Siguiente", enlaces.
- Vacío: "No hay cobros en este período" + cómo ampliar el filtro.

**Egresos (`/balance/egresos`)**. Acción principal: "Cargar egreso".

- Filtros: período, categoría, actividad (Todas / General / cada una).
- Resumen: "N egresos · $ X". "Descargar CSV".
- Columnas: Fecha · Categoría · Detalle · Actividad o "General" · Monto · acción.
- Renglón cargado a mano: botón "Anular" (destructivo). Renglón de pago a guía: "Pago a guía: Nombre",
  enlace "Ver en Liquidación", sin botón de anular. Anulados tachados con su motivo.
- La categoría se muestra con su ícono y su color propios (5.9): ni pastel de actividad ni tono de estado.

**Cargar egreso** (diálogo, `FormDialog` + `DialogForm` + `useActionForm`): fecha (`DateField`, hoy por
defecto, máximo hoy), categoría, monto (`MoneyField`), detalle (obligatorio con "Otros"), actividad
("General (sin actividad)" por defecto + las activas). Al elegir "Sueldos", una ayuda: los pagos a guías
ya se cuentan solos desde Liquidación. Botón "Guardar egreso". Se abre igual desde Resultados y desde
Egresos.

**Anular egreso**: el diálogo de motivo compartido. Dice qué pasa: queda en la lista, tachado, con el
motivo, y deja de contar.

### 7.2 Errores

- Zod, bajo cada campo: fecha vacía o futura, categoría sin elegir, monto vacío / mal escrito / cero,
  detalle largo o faltante con "Otros", motivo vacío.
- `future_date` de la RPC (reloj del navegador corrido): bajo la fecha.
- `expense_already_voided`: en el diálogo de anular. `not_authorized`: arriba del formulario.
- Parámetros malos en la dirección (período, filtro, página): nunca error; se normalizan.

## 8. Transversal

- **Rol**: solo admin. `requireRole("admin")` en cada página, cada función del controller, cada action y
  cada Route Handler; `is_admin()` dentro de cada RPC; `execute` revocado a `public` y `anon`; las vistas
  sin grants. Jefe de guías y guías no ven nada de esto.
- **Plata**: centavos enteros. Ninguna suma en TypeScript: totales, resultado, margen y series salen de
  las RPC. En TypeScript solo se formatea (y se cuenta la cantidad de páginas, que no es plata).
- **Nada se borra**: `expenses` no tiene `delete` ni `update` concedidos; anular es definitivo.
- **Fechas**: `spent_on` y `paid_on` son fechas de calendario argentinas; "hoy" sale de
  `todayInArgentina()` y, en la base, de `now() at time zone …`.
- **Datos personales**: en la dirección solo fechas, ids y categorías. Titular y guía aparecen en pantalla
  y en el CSV, nunca en el nombre del archivo, el título ni los logs. El contexto de `failure` lleva ids.
- **Revalidación**: `refresh()` después de cargar o anular. Las páginas son dinámicas (dependen de la
  sesión); el CSV va con `Cache-Control: no-store`.
- **Fallas**: una RPC que falla en la página cae en `error.tsx`; en el CSV, respuesta 500 sin detalle.
  Sin sesión, el CSV redirige a ingresar (lo hace `requireRole`).
- **Migración**: aditiva, sin datos que mover, sin tocar funciones existentes.

## 9. Lo que no se puede construir todavía, y por qué no queda trabado

| Qué | Por qué espera | Cómo entra después |
|---|---|---|
| Devoluciones | Nacen de cancelar una salida o una reserva; es otro pipeline de la entrega 2 | Columna `expenses.refund_of_payment_id` (FK única a `payments`) + categoría nueva en el CHECK; la RPC de devolución completa la actividad desde el pago. Las vistas y las tres lecturas no cambian |
| Egresos e ingresos de campamentos | Entrega 3, con su grill | `expenses.camp_id` (con "a lo sumo uno entre actividad y campamento"), `payments.student_id`; las vistas suman `camp_id` y la rentabilidad por campamento es otro agrupado sobre lo mismo |
| Mails | Sin acceso al dominio | No toca este módulo |
| Datos reales | La clienta no pasó actividades ni precios | La demo usa datos ficticios marcados como tales |

## 10. Preguntas abiertas

### 10.1 Para Tomás

a. **¿Cuándo se codea?** Recomiendo: aprobar y diseñar ahora, codear después del 10 (4.1).
b. **Adicionales**: ¿va que todo lo cobrado de una reserva se atribuya a su actividad (5.2, opción A)?
c. **Sueldos derivados**: ¿aprobás cambiar lo previsto en la arquitectura de la entrega 1 (copia en
   `expenses`) por derivarlos de `guide_payments` (5.3)? Incluye que un pago a guía se vea como una
   línea por actividad en la tabla de egresos.
d. **Menú**: cuarta entrada "Balance" (en celular, cuatro columnas en la barra de abajo). ¿El nombre va?
e. **Excel de la oficina**: ¿está en español (región Argentina)? Hay que abrir un CSV de prueba ahí.
f. **CSV con nombre del titular** (y del guía en sueldos): ¿se incluye? Sin teléfono ni mail en ningún caso.
g. **Sin editar egresos**: un error se corrige anulando y cargando de nuevo. ¿Alcanza?
h. **La dona**: si Recharts no logra los segmentos chicos como círculos, ¿aceptás un SVG a mano para ese
   gráfico (sin dependencia, fuera del chart de shadcn), o preferís la versión que dé Recharts?
i. **Dos donas y sin barras por actividad**: ¿va la de ingresos por actividad al lado de la de egresos,
   dejando la rentabilidad por actividad como tabla (5.9)?
j. **Tercera familia de color** en `DESIGN.md` para las ocho categorías: ¿la aprobás?

### 10.2 Para la clienta

a. ¿Entra plata que no viene de una reserva (fotos, kiosco, alquiler de equipo)? Hoy el sistema no tiene
   dónde cargarla y el balance no la vería.
b. Cuando pagan termas, comida o transporte, ¿saben a qué actividad corresponde, o es una cuenta general
   del mes?
c. Además de los guías, ¿hay sueldos fijos (oficina, choferes) que se cargarían a mano?
d. ¿Las categorías alcanzan (sueldos, termas, comida, alquiler, transporte, nafta, servicios, otros)?
e. ¿Miran los números por mes, por temporada, o las dos?
