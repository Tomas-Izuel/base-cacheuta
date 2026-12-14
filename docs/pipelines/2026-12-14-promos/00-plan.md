# 00 · Plan: promos (packs de actividades y adicionales) y su desempeño

Fecha: 2026-12-14. Estado: **propuesta revisada con las respuestas de Tomás (sección 8); falta la
aprobación final**. Nadie escribe código hasta aprobarla.

## 1. Problema y contexto

La oficina vende packs que salen más baratos contratados juntos ("cabalgata + asado para 4"). Hoy una
reserva es una actividad a precio de lista más adicionales a precio de lista: una promo no se puede cargar
sin falsear precios. Se pide:

1. **Armar promos** en Ajustes: una o más actividades, adicionales, y **un solo precio**: **fijo para
   hasta N personas** o **por persona**. Se activan y desactivan; una promo que nunca se usó se puede
   borrar (y lo mismo pasa a valer para las actividades).
2. **Elegir la promo al cargar una reserva**, con los horarios de cada actividad del pack (plantilla de la
   temporada o salida suelta), su cupo, y el contador de personas con tope N o libre.
3. **Ver cómo le fue a cada promo** (pedido sumado durante el plan): tracción, cuánto se dejó de cobrar
   frente a la lista, qué quedó después de comisiones, y una comparación simple para la pregunta "¿trajo
   más ventas?".

Decisiones ya tomadas con Tomás (no se rediscuten): varias actividades → **una reserva por actividad**,
enlazadas; precio fijo para N **o** por persona; la promo se carga con **un precio total** y el reparto
entre actividades y adicionales lo deriva la base; la comisión en % se calcula **solo sobre la parte de
actividades**; vigencia = activar/desactivar, y borrar solo lo que nunca se usó; la reserva **congela**
el precio de la promo; **se cobra por pack**; el desempeño entra en este pipeline.

Restricciones: MVC, invariantes en Postgres, escrituras por Server Action con Zod y rol verificado, un
mensaje por regla, plata en centavos enteros, nada de plata se borra, saldos derivados, sumas en RPC, sin
tests, ponytail. Solo rol administración. Usuarios de más de 50 años.

## 2. Alcance

- **Las promos no están en ninguna entrega de `CLAUDE.md`.** Tomás decidió que **se hacen ahora, antes de
  la entrega 2**. Consecuencia a la vista: la entrega 2 (fines de diciembre) arranca después de esto.
- Un pipeline, **una migración**, T1 → (T2 backend ∥ T3 frontend) → review.
- La vista de desempeño (parte B de T2 y T3) **entra en este pipeline**.
- **`CLAUDE.md` hay que actualizarlo al aprobar** (Tomás o el hilo principal):
  - Reservas: "No existe el concepto de grupo" sigue valiendo; se suma el **pack**: las reservas que
    nacieron juntas de una promo, enlazadas.
  - Sección nueva **Promos**: un precio total (fijo para hasta N o por persona); al reservar, la base lo
    reparte entre actividades y adicionales en proporción a la lista de ese día y lo congela; una reserva
    por actividad; los adicionales de la promo van en la primera; **se cobra por pack** y la base reparte
    (seña de cada reserva primero); la reserva congela también el precio de lista; la comisión del pack
    es una sola y vive en la reserva principal.
  - **Borrar**: promos y actividades se borran solo si nunca se usaron; si no, se desactivan. Cambia el
    "nunca se borra" de actividades. Adicionales, cuentas, guías y folleteros siguen sin borrarse.
  - Planillas: pestaña Promos en Balance.
  - Entregas: sumar esta tanda.

## 3. Objeciones y riesgos

1. **Fechas.** Esto toca el alta de reservas y el cobro, las dos pantallas que más se usan en plena
   temporada, y va antes de la entrega 2 (decidido). El diseño deja intactos `create_booking`,
   `set_booking_status`, `void_payment`, `finance_summary`, `income_list` y el calendario; lo riesgoso es
   **reemplazar `register_payment`**: su tabla de aceptación en T1 es la que más importa.
2. **"¿Aumentó las ventas?" no se puede contestar con estos datos.** El sistema arrancó en diciembre de
   2026: no hay año anterior, y una promo se activa junto con la temporada, los feriados y el clima. Lo
   que se puede mostrar es una comparación honesta, no una causa. Ver 5.7.
3. **"Rentabilidad de la promo" tampoco es rentabilidad completa.** Los egresos se cargan por actividad,
   no por reserva: repartirlos entre "con promo" y "sin promo" sería inventar un número. Se muestra lo
   cobrado menos comisiones, con ese nombre. Ver 5.7.
4. **Una promo de precio fijo puede salir más cara que la lista** (promo para 4 usada por 2 personas). El
   sistema no lo impide: lo muestra en el formulario ("Sin promo saldría $ X") y en el desempeño.
5. **Pagos parciales de un pack sesgan un poco la rentabilidad por actividad** hasta que el pack se
   termina de pagar (el reparto completa primero la primera actividad). Con el pack pago, es exacta.
6. **El reparto automático del precio depende de la lista del día en que se reserva.** Dos reservas de la
   misma promo hechas antes y después de un cambio de lista reparten distinto entre actividades (el total
   es el mismo). Cada reserva congela su reparto, así que nada se mueve después; pero "cuánto de la promo
   es actividad" deja de ser un dato de la promo y pasa a ser un dato de cada reserva. La pantalla de la
   promo no puede mostrar la comisión exacta por adelantado.
7. **Borrar actividades** abre una puerta que hasta hoy estaba cerrada. Queda cerrada por la base (FK con
   `restrict`), no por la pantalla: una actividad con cualquier historia no se puede borrar por ningún
   camino.

## 4. Lo que hay (hallazgos)

Leído: todas las migraciones, `src/models/{bookings,payments,settings,finance,fields}.*`, los controllers
de reservas, pagos, ajustes y balance, el formulario de nueva reserva, el detalle de la reserva, el cobro,
las vistas de Ajustes y de Balance, y el pipeline `2026-12-08-folleteros-descuentos`.

- **Una reserva = una salida.** `bookings` congela `passengers` y `unit_price_cents` (por persona);
  `booking_extras` (`quantity`, `unit_price_cents`), PK `(booking_id, extra_id)`. Ninguna RPC edita una
  reserva después de creada: solo cambia el estado. `booking_summaries` deriva total, cubierto, saldo, seña
  y estado de pago; **el total se calcula ahí** (`passengers * unit_price_cents + adicionales`).
- `create_booking` crea la salida si no existe, la bloquea, chequea cupo (`capacity_exceeded` con
  `detail`, salvo `p_force`) y crea la reserva confirmada con precios de lista.
- `register_payment` bloquea salida → reserva, valida contra el saldo de **esa** reserva e inserta **un**
  pago. `payments.receipt_path` no es único: varios pagos pueden compartir comprobante.
- **Comisión**: `private.set_commission` congela en `bookings` (`fixed` → el valor; `percent` →
  `passengers * unit_price_cents * %`). La marcan `register_payment` y `set_booking_commission`.
  Liquidación, `expense_entries` y `finance_summary` leen `bookings` directo (no la vista).
- **Balance**: `income_entries` atribuye cada pago a la actividad de su reserva; no hay nada por reserva
  en los egresos. `/balance` tiene Resultados, Ingresos y Egresos, con el período en la dirección
  (`src/lib/period.ts`) y gráficos con `src/components/ui/chart.tsx`.
- **Formulario de nueva reserva** (`new-booking-form.tsx`): actividad (chips), día, horario (chips con
  "quedan N" + "Otro horario"), titular, personas (`QuantityStepper`, ya acepta `max`), adicionales con
  cantidad, pie fijo con total y seña. Los horarios llegan de `day_schedule` para **un** día.
- **Ajustes**: `SettingsList` / `SettingsRow` / `FormDialog` / `ActiveSwitch`; escritura directa por RLS
  con grants por columna; `setRowActive` genérico por tabla.
- **Precio de lista congelado**: hoy solo existe en reservas sin promo (es `unit_price_cents`). Para una
  reserva con promo **no hay dónde quede**: hay que guardarlo (5.5).
- **FK hacia `activities`** (todas, sin `on delete`, o sea que hoy ya impiden borrar): `schedule_slots`
  (plantilla de horarios), `departures` (y por ellas las reservas), `guide_counts` (bajadas de guías),
  `expenses.activity_id` (egresos). **Hoy nada cuelga en cascade de una actividad.** El precio, el cupo y
  la tarifa del guía son columnas de la propia actividad, no tablas. Lo único con cascade en el esquema es
  `schedule_slots.season_id` (borrar una temporada borra su plantilla). `authenticated` no tiene `delete`
  sobre `activities`.

**Herramientas**: Context7 y el MCP de Supabase no están conectados en esta sesión (piden autenticación) y
no se usó búsqueda web: el plan no introduce librerías ni APIs nuevas (mismas RPC `security definer`,
mismas primitivas, el chart de shadcn que ya está). Se cargó `supabase:supabase-postgres-best-practices`
(FK indexadas, RLS con `(select …)`, `search_path` fijo, orden fijo de candados). No se corrió el skill
`grilling`; las objeciones de la sección 3 son la revisión propia.

## 5. Decisiones

### 5.1 Precio de la promo y su reparto

**La promo se carga con un solo precio** (decisión de Tomás): "cabalgata + asado para 3 a $ 50.000".
`promos.price_cents` es el total del grupo (`group`) o el precio por persona (`person`). Los renglones de
la promo (`promo_activities`, `promo_extras`) solo dicen **qué incluye**, sin precio.

**El reparto lo hace la base al crear la reserva** (`create_promo_booking`), nunca TypeScript:
- Monto a repartir `P`: `price_cents` (`group`) o `price_cents × personas` (`person`).
- Renglones, en orden fijo: las actividades por hora de salida (empate: id), después los adicionales de la
  promo por id.
- Peso de cada renglón, con la **lista vigente en ese momento**: `personas × precio de lista` (los
  adicionales de la promo cuentan para todas las personas).
- Método acumulado: `parte_i = ⌊P·acum_i/W⌋ − ⌊P·acum_{i−1}/W⌋`, con `W` la suma de pesos. La suma de las
  partes es exactamente `P`: no se pierde ni sobra un centavo.
- **Caso borde, todos los precios de lista en 0** (`W = 0`): `P` se reparte en partes iguales entre las
  **actividades** (mismo método, peso 1 cada una) y los adicionales quedan en $ 0.
- Un renglón con lista 0 dentro de una promo con otros renglones con precio recibe $ 0 (es lo que dice la
  proporción).

De ese reparto salen, congelados en la reserva: el precio de cada reserva del pack, el precio de cada
adicional de la promo y, sumando las actividades, **la parte sobre la que se calcula la comisión en %**.
Nadie la carga: sale sola.

| Opción | A favor | En contra |
|---|---|---|
| Precio por renglón, cargado a mano | Reparto estable y a la vista en la promo | La oficina carga varios números para decir uno. Descartada por Tomás |
| **Un precio y reparto proporcional a la lista** (decidida) | Un solo número, como lo piensa la oficina | El reparto depende de la lista del día (3.6); hay una cuenta con división en la base |
### 5.2 Cómo se enlazan las reservas del pack

| Opción | A favor | En contra |
|---|---|---|
| Tabla `booking_packs` | FK prolija, lugar para datos del pack | Una tabla, su RLS y sus joins para guardar solo "qué promo" |
| **`bookings.pack_id` apuntando a la reserva principal** (recomendada) | Una columna. `coalesce(pack_id, id)` es "la clave del pack" para **toda** reserva: una reserva común es un pack de una, y el cobro y la comisión tienen un solo camino | La principal se referencia a sí misma (se crea y enseguida se marca) |

- **Reserva principal**: la de la actividad que sale primero (empate: menor id de actividad). Lleva los
  adicionales de la promo, los adicionales sueltos y la comisión del pack.
- `promo_id` en la reserva es además lo que marca una promo como **usada** (5.8).
- Una promo de una sola actividad también es un pack (de una reserva): mismo camino.

### 5.3 Pagos, saldo y seña del pack (opción C, aprobada)

| Opción | A favor | En contra |
|---|---|---|
| A. Se cobra reserva por reserva | Cero cambios en pagos | Una transferencia por el pack obliga a partir el monto a mano y subir el comprobante dos veces: es la llamada por teléfono |
| B. Los pagos cuelgan del pack | "Natural" | Rompe `booking_summaries`, el "falta cobrar" del día, ingresos por actividad y la comisión. Reescribir todo |
| **C. Se guarda por reserva, se cobra por pack** (aprobada) | La oficina carga **un** monto y **un** comprobante; la base lo reparte en un pago por reserva. Saldos, seña, día, calendario e ingresos por actividad siguen derivándose igual, sin tocarlos | `register_payment` pasa a repartir; anular un cobro repartido es anular cada parte |

**Regla de reparto** (en la base, sin divisiones):
1. Sobre las reservas **no canceladas** del pack, ordenadas por día, hora e id.
2. Primera pasada: a cada una, lo que le falta para **su seña** (30% de su total).
3. Segunda pasada: lo que sobra completa los saldos, en el mismo orden.
4. Se inserta un pago por cada reserva que recibe algo, con la misma fecha, medio, cuenta, comprobante y
   nota. El **descuento** se reparte en proporción a lo que cubre cada parte, con método acumulado
   (`d_i = ⌊D·acum_i/C⌋ − ⌊D·acum_{i−1}/C⌋`): suma exacto y nunca supera lo cubierto de esa parte.
5. No puede cubrir más que el saldo del pack (`exceeds_balance` con el saldo del pack).

Consecuencias: pagar el 30% del pack deja **cada** reserva con la seña cubierta. La seña del pack es la
suma de las señas (puede diferir en centavos del 30% del total). Para una reserva común nada cambia: es un
pack de una y recibe un solo pago, como hoy.

### 5.4 Tipo de promo y personas

- `group` (precio fijo para hasta N): mismo precio con 1 a N personas. Con más de N **no aplica**: la base
  rechaza (`promo_passengers_exceeded`) y el contador tiene tope N.
- `person`: precio por persona × contador, sin tope propio.
- El cupo de cada salida se chequea con la cantidad real de personas, como siempre; administración puede
  pasarse con aviso (un solo "Cargar igual" para todo el pack).

### 5.5 Qué congela la reserva

En `bookings`:
- `promo_id` y `pack_id` (los dos o ninguno).
- `unit_price_cents`: en una reserva con promo es **la parte del precio de la promo que le tocó a esa
  actividad, para todo el grupo** (no por persona: la parte no siempre es divisible por las personas). En
  una reserva común sigue siendo el precio por persona.
- `activity_cents` (**generada**): `promo_id is not null ? unit_price_cents : passengers * unit_price_cents`.
  Única definición del "subtotal de la actividad": la usan el total de `booking_summaries` y la comisión.
  No hace falta una columna aparte para decir "es precio de grupo": lo dice `promo_id`.
- `list_cents`: **lo que esa reserva habría costado a precio de lista ese día** (personas × precio de
  lista de la actividad + sus adicionales a lista). Solo en reservas con promo. Es el dato que pide el
  desempeño: "cuánto se dejó de cobrar" = `list_cents − total`.

En `booking_extras`: los adicionales de la promo van a la reserva principal con `from_promo = true`,
**cantidad 1 y su parte del reparto como precio** (en los dos tipos de promo). Los sueltos, a precio de
lista y con cantidad, como hoy. **Supuesto**: a una reserva con promo se le pueden sumar adicionales que
no están en la promo (el transporte); si no, no habría forma de cargarlos.

Editar una promo después (nombre, precio, composición) o cambiar la lista no toca las reservas ya creadas.
### 5.6 Comisión, cancelación y lo que ve la oficina

**Comisión de folletero: una por pack, en la reserva principal.**
- `fixed`: el monto, una vez (no una por actividad). *Supuesto a confirmar con la clienta.*
- `percent`: % de la **suma de `activity_cents` de todas las reservas del pack**: la parte de actividades
  que dejó el reparto de 5.1, sin adicionales y antes de descuentos. Es la regla de hoy aplicada al pack.
- Marcarla al cobrar o corregirla desde el detalle funciona desde cualquier reserva del pack: la base la
  escribe en la principal. El detalle de cualquiera muestra la misma.
- En el balance, el egreso de esa comisión se imputa a la actividad de la reserva principal (límite
  asumido: una comisión, una actividad).

**Cancelar.**
- **Una reserva del pack**: como hoy (`set_booking_status`, sin cambios). Las otras siguen con su precio
  de promo congelado: no se recalculan a lista. Su seña queda, como siempre. Si es la principal, sus
  adicionales se van con ella.
- **El pack entero**: RPC chica `cancel_pack` que cancela, en una transacción, las reservas del pack que
  estén por verificar o confirmadas (las realizadas o "no se presentó" no se tocan). En el diálogo de
  cancelar de un pack de varias: "Cancelar también las otras actividades de la promo", tildado por defecto.
- Realizada, no se presentó y volver a confirmar: por reserva, sin cambios.

**Detalle de la reserva** (pack de más de una):
- Bloque "Promo <nombre>" con las reservas del pack: actividad, día y hora, estado, su saldo, y link a
  cada una ("esta" marcada).
- Los números grandes (total, falta cobrar, seña) son **del pack**; el botón cobra el saldo del pack.
- La lista de pagos muestra los pagos de **todo el pack**, cada uno con su actividad: un cobro repartido
  se ve como dos renglones con el mismo día y comprobante.
- Vista del día: cada reserva de promo lleva la etiqueta "Promo".

### 5.7 Desempeño de cada promo

**Dónde**: pestaña **Promos** en Balance (`/balance/promos`), con el mismo selector de período. No en
Ajustes: ahí se configura; la plata se mira en Balance, y el período ya está resuelto ahí.

| Opción | A favor | En contra |
|---|---|---|
| Detalle de la promo en Ajustes | Cerca de donde se arma | Duplicar el selector de período; Ajustes no muestra plata hoy |
| **Pestaña en Balance, una tarjeta por promo** (recomendada) | Reusa período, chart y la gramática de Resultados; son pocas promos | Una pestaña más |
| Filtro "promo" en Resultados | Cero pantalla nueva | `finance_summary` es por fecha de cobro y por actividad: no responde lista vs. promo ni con/sin promo |

**Qué cuenta** (`promo_performance(desde, hasta)`): las reservas con promo **no canceladas** cuya salida
cae en el período. Todo lo de una tarjeta sale del mismo conjunto de reservas:

| Dato | Cómo |
|---|---|
| Packs vendidos | Packs distintos |
| Personas | Por pack, las personas (una vez, no por actividad) |
| Vendido | Suma de totales |
| A precio de lista | Suma de `list_cents` |
| Diferencia con la lista | Lista − vendido (y su %). Puede ser negativa: promo fija usada por pocos |
| Cobrado | Pagos no anulados de esas reservas, a la fecha |
| Comisiones | Comisión de esos packs (pagada o no) |
| Quedó | Cobrado − comisiones |
| Con promo / sin promo | Personas en las actividades de la promo, en el período, con esta promo y sin ella |
| Período anterior | Personas en esas actividades en el período inmediato anterior, del mismo largo |

Un solo gráfico por tarjeta (chart de shadcn, barras): "Período anterior" contra "Este período" partido en
sin promo y con promo.

**Qué se puede afirmar y qué no** (la pantalla lo dice en una línea fija al pie):
- Sí: cuántos packs y personas, cuánto se resignó frente a la lista, cuánto entró y cuánto quedó después
  de comisiones.
- Sí, como dato: si en esas actividades hubo más o menos personas que en el período anterior, y qué parte
  vino con promo.
- **No**: que la promo *causó* la diferencia (temporada, feriados y clima cambian a la vez; quien usó la
  promo quizá venía igual). Si "sin promo" baja lo mismo que sube "con promo", la promo solo movió gente
  y el descuento fue costo puro: esa lectura sí queda a la vista.
- **No**: rentabilidad completa. **Los egresos no se imputan**: están cargados por actividad, no por
  reserva, y el pago a guías es por bajada, no por pasajero. Por eso el rótulo es "Quedó (cobrado menos
  comisiones)", no "rentabilidad".
- Límites: las canceladas quedan afuera (con su seña); "actividades de la promo" es la composición actual.

### 5.8 Borrar promos y actividades

**Regla**: se borra solo lo que nunca se usó; lo usado se desactiva. **La invariante es de la base**: FK
con `on delete restrict`, sin ningún chequeo previo en TypeScript. La action intenta borrar y traduce la
violación de FK (23503, por nombre de restricción) al mensaje; la pantalla ofrece desactivar.

| Qué | Cuenta como usada si… | Mensaje |
|---|---|---|
| Promo | alguna reserva tiene su `promo_id` | "Esta promo ya tiene reservas: desactivala para que no aparezca más." |
| Actividad | tiene salidas (y por lo tanto reservas) | "Esta actividad ya tiene reservas: desactivala para que no aparezca más." |
| | tiene bajadas de guías cargadas | "Esta actividad tiene bajadas de guías cargadas: desactivala para que no aparezca más." |
| | tiene egresos cargados a ella | "Esta actividad tiene egresos cargados: desactivala para que no aparezca más." |
| | está en alguna promo | "Esta actividad está en una promo. Sacala de la promo o borrá la promo, y volvé a intentar." |

**Qué se va en cascade, decidido:**
- Con una **promo**: sus renglones (`promo_activities`, `promo_extras`). Nada más.
- Con una **actividad**: **sus horarios en las plantillas de temporada** (`schedule_slots`). Son
  configuración sin historia, igual que cuando se borra una temporada; sin esto habría que quitarlos
  temporada por temporada antes de poder borrar. El diálogo lo avisa.
- El precio, el cupo y la tarifa del guía son columnas de la actividad: se van con ella, no hay tabla
  aparte. La tarifa congelada vive en `guide_counts`, que es justamente lo que impide borrar.
- **Nada con historia se va en cascade**: salidas, bajadas, egresos y promos frenan el borrado.

| Opción para los horarios de plantilla | A favor | En contra |
|---|---|---|
| `restrict` también | Nada se borra sin que lo pidan | Una actividad cargada por error con horarios no se puede borrar sin limpiar cada temporada |
| **`cascade`** (recomendada) | Borrar una actividad sin historia es un solo paso | Se van sus horarios de plantilla (avisado en el diálogo) |

No se agrega borrado de adicionales, cuentas, guías ni folleteros: no se pidió.

### 5.9 Lo que deliberadamente NO se hace

- Actividades de un pack en **días distintos** (un día para todo el pack; el esquema no lo impide).
- Editar una reserva o cambiarle la promo después de creada (hoy tampoco se edita ninguna).
- Recalcular a precio de lista las reservas que quedan cuando se cancela una del pack.
- Vigencia por fechas, cupo de promos, códigos de descuento, promos combinables entre sí.
- Cargar a mano cuánto de la promo es de cada actividad, o mostrar la comisión exacta antes de reservar.
- Borrar una promo o una actividad usada, por ningún camino; borrar adicionales.
- Anular de una vez todas las partes de un cobro repartido (se anula cada parte; si molesta, se agrega un
  identificador de cobro).
- Imputar egresos a promos, punto de equilibrio, CSV del desempeño, historial de activaciones.
- Promos en el formulario público (entrega 4, se decide ahí).
- Tocar `create_booking`, `set_booking_status`, `void_payment`, `finance_summary`, `income_list`,
  `expense_entries`, `calendar_range`.

## 6. Arquitectura

### 6.1 Migración única — `promos` (hilo principal)

**A. Catálogo**
1. `promos`: `id`, `name` (1–60, único por `lower(btrim(name))`: `promos_name_key`), `pricing text not null
   check (pricing in ('group','person'))`, `price_cents bigint not null check (price_cents >= 0)` (total
   del grupo o por persona, según `pricing`), `max_passengers integer check (max_passengers > 0)`,
   `check ((pricing = 'group') = (max_passengers is not null))`, `active boolean not null default true`,
   `created_at`, `created_by`. RLS: política `for all to authenticated` con `(select private.is_admin())`.
   `grant select`; `grant update (active)`; `grant delete`. El resto se escribe solo por `save_promo`.
2. `promo_activities`: `promo_id references promos on delete cascade`, `activity_id references activities
   on delete restrict`, PK `(promo_id, activity_id)`, índice en `activity_id`. `promo_extras`: igual con
   `extra_id references extras on delete restrict`. **Sin precio.** RLS solo lectura admin; `grant select`.
3. `save_promo(p_id bigint, p_name text, p_pricing text, p_price_cents bigint, p_max_passengers integer,
   p_activity_ids bigint[], p_extra_ids bigint[]) returns bigint`: admin; `p_id` null crea, si no actualiza
   (inexistente → `invalid_promo`); valida al menos una actividad, ids existentes y sin repetir, precio
   ≥ 0 (`invalid_promo`); reemplaza los renglones en la misma transacción. No toca `active`.

**B. Borrado** (5.8)
4. FK hacia `activities`, recreadas con `on delete` explícito y **el mismo nombre de restricción**:
   - `schedule_slots_activity_id_fkey` → `on delete cascade`;
   - `departures_activity_id_fkey`, `guide_counts_activity_id_fkey`, `expenses_activity_id_fkey` →
     `on delete restrict`;
   - `promo_activities_activity_id_fkey` nace con `restrict` (punto 2).
   Confirmar los nombres reales con `\d` antes de escribir: la action los busca por nombre.
5. `bookings.promo_id references promos on delete restrict` (`bookings_promo_id_fkey`, punto 7).
6. `grant delete on public.activities to authenticated` (la política `activities_admin` ya es `for all`).
   Ninguna RPC de borrado: es un `delete` por RLS y la FK decide.

**C. Reservas**
7. `bookings`:
   - `promo_id bigint references promos on delete restrict`, `pack_id bigint references bookings (id)`,
     `list_cents bigint check (list_cents >= 0)`;
   - `check ((promo_id is null) = (pack_id is null) and (promo_id is null) = (list_cents is null))`;
   - `activity_cents bigint generated always as (case when promo_id is not null then unit_price_cents
     else passengers * unit_price_cents end) stored` (reescribe la tabla: chica, bloqueo breve);
   - comentario en `unit_price_cents`: con promo es la parte del grupo, no por persona;
   - índices parciales `(pack_id) where pack_id is not null` y `(promo_id) where promo_id is not null`.
8. `booking_extras`: `from_promo boolean not null default false`.
9. `booking_summaries` (`create or replace`, mismas columnas en el mismo orden):
   - el total pasa a `b.activity_cents + adicionales` (mismo número para todas las reservas existentes);
   - las columnas de comisión (`promoter_id`, `promoter_name`, `commission_cents`, `commission_on`,
     `commission_settled`) salen de la **reserva principal** (`join bookings m on m.id = coalesce(b.pack_id, b.id)`);
     nadie suma comisiones desde la vista (liquidación y balance leen `bookings`): verificarlo al escribir;
   - al final: `promo_id`, `promo_name`, `pack_id`, `activity_cents`, `list_cents`.
10. `create_promo_booking(p_promo_id bigint, p_date date, p_times jsonb, p_holder_name text, p_holder_phone
    text, p_holder_email text, p_passengers integer, p_extras jsonb, p_notes text, p_force boolean default
    false) returns bigint` (id de la reserva principal). `p_times`: `[{activity_id, start_time}]`.
    - admin; promo activa (`promo_inactive`); `p_times` tiene exactamente las actividades de la promo, una
      vez cada una (`promo_mismatch`: la promo cambió con el formulario abierto); todas las actividades y
      los adicionales de la promo activos (`activity_inactive` / `invalid_extra`);
    - `group`: `p_passengers <= max_passengers`, si no `promo_passengers_exceeded` con `detail {max}`;
    - `p_extras` (sueltos): misma validación que `create_booking` y además ninguno puede ser de la promo
      (`invalid_extra`);
    - crea las salidas que falten; **bloquea todas las salidas del pack en orden de id**; chequea cupo de
      cada una; la primera que no entra y sin `p_force` → `capacity_exceeded` con `detail {capacity,
      occupied, requested, activityId, startTime}`; nada queda escrito;
    - **reparto de 5.1**: `P` = `price_cents` (`group`) o `price_cents * p_passengers` (`person`);
      renglones = actividades por hora (empate: id) y después adicionales de la promo por id; peso =
      `p_passengers * precio de lista` leído en esta transacción; partes por método acumulado sobre
      `sum(peso) over (order by …)`; con `W = 0`, peso 1 por actividad y 0 por adicional. Todo en `bigint`;
    - inserta una reserva confirmada por actividad (mismos titular, personas y notas), con
      `unit_price_cents` = su parte del reparto, `promo_id`, `pack_id` = id de la principal (la que sale
      primero; se inserta primero y se marca a sí misma) y `list_cents`;
    - `list_cents`: personas × precio de lista de la actividad; en la principal, además, los adicionales de
      la promo a lista × personas y los sueltos (cantidad × lista);
    - `booking_extras` en la principal: los de la promo (`from_promo`, cantidad 1, precio = su parte) y
      los sueltos (cantidad y precio de lista).
    `create_booking` **no se toca**.
11. `cancel_pack(p_booking_id bigint, p_reason text) returns void`: admin; por cada reserva del pack en
    `pending` o `confirmed`, en orden de id, llama a `public.set_booking_status(id, 'cancelled', p_reason)`.
12. `booking_pack(p_booking_id bigint) returns jsonb` (tipo `BookingPack`, null si la reserva no es de
    promo): `promoId`, `promoName`, y sumado sobre las reservas **no canceladas**: `totalCents`,
    `coveredCents`, `collectedCents`, `balanceCents`, `depositCents` (suma de señas), `listCents`; y
    `bookings`: `id, activityId, activityName, date, startTime, effectiveStatus, totalCents, balanceCents`
    (todas, canceladas incluidas, por día y hora).
13. `day_schedule` (`create or replace`, misma firma): cada reserva suma `'promoName'` (null sin promo).

**D. Cobro y comisión**
14. `register_payment` (`create or replace`, **misma firma**, conserva los grants): paga el pack de la
    reserva (5.3).
    - La reserva pedida inexistente o cancelada → `booking_cancelled`, como hoy.
    - Candados: las salidas de las reservas del pack **en orden de id**, después las reservas en orden de
      id (todas, incluida la principal).
    - Validaciones de fecha, cuenta y descuento: iguales. `exceeds_balance` contra el saldo del pack
      (reservas no canceladas), con ese saldo en `detail`.
    - Reparto en dos pasadas e inserción de un pago por reserva que recibe algo; el descuento, acumulado.
    - Devuelve el id del primer pago insertado.
    - Con `p_promoter_id`: si la **principal** ya tiene folletero → `commission_already_set`; si no,
      `private.set_commission(principal, folletero, p_paid_on)`.
15. `private.set_commission`: `percent` pasa a usar la suma de `activity_cents` de las reservas con
    `coalesce(pack_id, id)` = la reserva recibida (todas, sin mirar el estado: "nada la toca"). Para una
    reserva común da lo mismo que hoy.
16. `set_booking_commission` (`create or replace`, misma firma): al entrar, cambia el id por el de la
    principal; "tiene algún pago vigente" mira los pagos de todo el pack. Lo demás, igual.

**E. Desempeño**
17. `promo_performance(p_from date, p_to date) returns jsonb` (tipo `PromoPerformance[]`): admin; mismo
    tope de rango que `finance_summary` (`invalid_range`). Una entrada por promo activa o con reservas en
    el período o en el anterior, por nombre: `promoId, promoName, active, pricing, priceCents,
    maxPassengers, activityNames, packs, passengers, soldCents, listCents, discountCents, discountPercent, collectedCents,
    commissionCents, resultCents, withPromo, withoutPromo, previousPassengers`, con las definiciones de
    5.7 (reservas de la promo con `status <> 'cancelled'` y salida en el período; "personas" en la
    comparación = suma de `passengers` de las reservas que ocupan cupo en las actividades de
    `promo_activities`; período anterior = `[p_from − largo, p_from − 1]`).
18. Revoke de `public, anon` y grant a `authenticated` de `save_promo`, `create_promo_booking`,
    `cancel_pack`, `booking_pack`, `promo_performance`.

Orden de candados (único para todo lo que toma más de una salida): **salidas por id, después reservas por
id**. `create_booking` y `set_booking_status` toman una sola salida y su reserva: no generan ciclos.

### 6.2 TypeScript

| Capa | Qué |
|---|---|
| `src/lib` | `errors.ts`: `promo_inactive`, `promo_mismatch`, `promo_passengers_exceeded`, `invalid_promo`, `in_use` |
| `src/models` | `types.ts` (Promo, BookingPack, PromoPerformance, campos nuevos). `settings.schema.ts` / `settings.model.ts`: promos. `bookings.schema.ts` / `bookings.model.ts`: promo en el alta, pack en el detalle, cancelar pack. `finance.model.ts`: desempeño |
| `src/controllers` | `settings.controller.ts` / `settings.actions.ts` (promos, borrar promo y actividad), `bookings.controller.ts` / `bookings.actions.ts`, `finance.controller.ts` (`getPromoPerformance`) |
| `src/views` | `settings/promos-view.tsx` + `promo-dialog.tsx`; botón de borrar compartido en Ajustes; formulario de nueva reserva; detalle y cancelación; lista de pagos; etiqueta en la tarjeta de la salida; `finance/promos-view.tsx` |
| `src/app` | `/ajustes/promos`, `/balance/promos`; `new-booking-props.ts` y `booking-props.ts` pasan lo nuevo |

Sin services nuevos. `payments.*` (modelo, esquema, action) **no cambia**: misma RPC, misma firma.

## 7. Transversales

- **Autorización**: todo admin. RLS en las tres tablas nuevas, `private.is_admin()` en cada RPC pública,
  `requireRole("admin")` en cada página, lectura y action.
- **Plata**: centavos enteros. Reparto del precio de la promo, reparto del cobro, comisión, sumas del
  pack y del desempeño: en la base. La única aritmética del cliente es la vista previa del total y la seña
  en el formulario (`depositCents()` sobre el total: puede diferir en centavos de la suma de señas); el
  servidor recalcula y congela. El reparto por actividad no se previsualiza.
- **Invariantes en Postgres**: tipo y tope de la promo, promo ↔ pack ↔ lista congelada, tope de personas,
  composición del pack, cupo con candado, reparto del precio que suma exacto, reparto del cobro que no
  supera saldos, y **no borrar nada usado** (FK `restrict`).
- **Nada de plata se borra**: reservas se cancelan; pagos se anulan. Promos y actividades **sin uso** se
  pueden borrar (5.8); con uso, se desactivan. Los renglones de una promo se reemplazan al editarla.
- **Datos personales**: nada nuevo. El desempeño no muestra titulares. Logs solo con ids.
- **Fechas**: día de la salida y "hoy" en `America/Argentina/Buenos_Aires`, como hoy.
- **Fallas previstas**: promo desactivada o editada con el formulario abierto; más personas que el tope;
  una actividad del pack sin cupo; una actividad o adicional de la promo desactivado; cobro mayor que el
  saldo del pack; comisión ya puesta. Cada una con su código y su mensaje.
- **Migración**: recrea cuatro FK hacia `activities` (valida contra datos existentes: todos cumplen),
  agrega columnas (una generada: reescribe `bookings`), reemplaza `register_payment`,
  `set_commission`, `set_booking_commission`, `booking_summaries` y `day_schedule` con las mismas firmas.
  El código viejo sigue andando contra la base nueva; migración y código van igual en el mismo deploy.
- **Refresco**: `refresh()` en cada action, como hoy.

## 8. Decisiones de Tomás y supuestos

**Decidido por Tomás (2026-12-14)**
1. La promo se carga con **un precio total**; el reparto es automático, proporcional a la lista (5.1).
2. Se pueden **borrar** promos y actividades que nunca se usaron (5.8).
3. **Cobro por pack** con reparto automático: aprobado (5.3 C).
4. El **desempeño** entra en este pipeline (parte B).
5. Se hace **ahora, antes de la entrega 2**.

**Supuestos, a confirmar con la clienta cuando se pueda** (el plan avanza con ellos)
1. Las actividades de una promo se hacen **el mismo día**.
2. Un folletero de monto fijo que trae una promo de varias actividades cobra **una** comisión.
3. A una reserva con promo se le pueden sumar adicionales fuera de la promo, a precio de lista.

**Queda para Tomás**: confirmar que borrar una actividad se lleve sus horarios de plantilla (5.8).
