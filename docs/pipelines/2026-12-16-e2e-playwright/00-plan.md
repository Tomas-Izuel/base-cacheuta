# E2E local con Playwright — plan

Pedido de Tomás (2026-12-16): una suite e2e local que se corre **a mano antes de cada PR**. Es la única excepción a
"sin tests": solo Playwright e2e, sin unit tests, sin fixtures en disco. Nace del 404 de `/reservas/nueva` interceptado
desde `/dia/[fecha]`, que solo aparecía en un build.

## Qué se verificó (y cómo)

Context7 no estuvo disponible en esta corrida (el servidor pide autenticación). Lo que sigue se verificó contra lo
instalado, no de memoria:

- **Playwright 1.66.0** (ya en `devDependencies` de la rama): tipos en `node_modules/.pnpm/playwright@1.66.0/.../types/test.d.ts`
  — `webServer { command, url, reuseExistingServer, timeout, stdout }`, `use.timezoneId`, `use.locale`, `projects[].dependencies`,
  `test.describe.configure({ mode: 'serial' })`, `locator.setInputFiles({ name, mimeType, buffer })`.
  Chromium revisión 1259 (la que pide 1.66) **ya está** en `~/Library/Caches/ms-playwright`.
- **lefthook 2.3.3** (ya instalado): probado en un repo de descarte que un grupo propio (`e2e:` con `piped: true` y
  `commands`) corre con `lefthook run e2e`, en orden alfabético de nombre, y **corta en el primer fallo** (los siguientes
  quedan "skipped", exit 1). No crea ningún hook de git: solo deja `.git/info/lefthook.checksum`.
- **Supabase CLI 3.5.0**: `supabase db reset` es **local por defecto** (remoto solo con `--remote`). El proyecto está
  linkeado, así que igual va una guarda. `config.jsonc` solo carga `./seed.sql`.
- **Next 16.4** (`node_modules/next/dist/docs/.../version-16.md`): `next dev` escribe en `.next/dev` y `next build` en
  `.next`; pueden convivir. La suite no rompe un `pnpm dev` abierto.
- **Seed**: `admin@base.local` / `cacheuta-local`, `must_change_password = false` → el login va directo a `/dia/<hoy>`,
  no hay pantalla de cambio que saltear. Actividades: Rafting $28.000 (cupo 24, tarifa guía $15.000), Cabalgata $24.500
  (12, $12.000), Trekking $15.000 (15, **sin tarifa**), Rappel $18.000 (8, $9.000). Adicionales: Transporte $8.000,
  Almuerzo $12.000, Termas $15.000. Temporada 2026-12-01 a 2027-03-31 con 12:00 / 14:30 / 17:00 **solo para Rafting y
  Cabalgata**. Una cuenta ("Banco de ejemplo"). Guías: "Guía Ejemplo Uno" y "Dos". Sin promos, sin folleteros.
- **Comprobante**: es opcional en todos los medios (`paymentSchema.receipt` nullable) y el servidor no mira el contenido,
  solo tipo y tamaño. No hace falta archivo: alcanza un buffer en memoria.
- `.env.local` apunta a `http://127.0.0.1:54321`; las `NEXT_PUBLIC_*` quedan fijas en el build.

## Decisiones

| Tema | Decisión | Por qué |
|---|---|---|
| Dónde va el reset | En lefthook, antes de Playwright (no en `globalSetup`) | Le da a lefthook algo real que orquestar y deja `playwright test` usable solo para depurar |
| Promo | Se crea **por la interfaz** dentro del test de promo | El seed no cambia; además cubre Ajustes → Promos |
| Paralelismo | `workers: 1`, un solo spec en modo `serial` | Una sola base; los flujos 6 y 8 dependen de los anteriores. Si uno falla, los que siguen se saltean |
| Servidor | `pnpm build && pnpm start -p 3100`, `reuseExistingServer: false` | El bug solo salía en build; puerto propio para no chocar con `pnpm dev` (3000); nunca reusar un build viejo |
| Sesión | Proyecto `setup` que ingresa una vez y guarda `storageState` | Patrón oficial; el login queda cubierto de paso |
| Fechas | Fijas dentro/fuera de la temporada del seed; "hoy" se usa con una actividad sin horarios | Ver abajo: el flujo de hoy no depende de la temporada ni de la hora |
| Navegador | Solo Chromium, viewport de escritorio (1280×800) | Lo que usa la oficina. El lateral y la barra de abajo duplican enlaces; con un solo ancho hay uno visible |

## Archivos

| Archivo | Contenido |
|---|---|
| `lefthook.yml` (nuevo) | Grupo `e2e`, `piped: true`, tres comandos: `1-guard`, `2-reset`, `3-test` (abajo) |
| `playwright.config.ts` (nuevo) | Ver "Configuración" |
| `e2e/auth.setup.ts` (nuevo) | Ingresa y guarda `e2e/.auth/admin.json` |
| `e2e/panel.spec.ts` (nuevo) | Los 8 tests, en serie, con 2 o 3 helpers locales al archivo (abrir el cajón, llenar el titular, regex de plata) |
| `package.json` | `"e2e": "lefthook run e2e"`. Las dos devDependencies ya están en la rama |
| `.gitignore` | `/e2e/.auth/`, `/test-results/`, `/playwright-report/` |
| `CLAUDE.md` | Las dos ediciones de abajo |
| `.env.example` | Una línea de comentario: `pnpm e2e` exige que `NEXT_PUBLIC_SUPABASE_URL` sea la local |

`pnpm-workspace.yaml` ya tiene `allowBuilds: lefthook: false` (no instala hooks): no se toca. `tsconfig` y ESLint ya
alcanzan a `e2e/` y a `playwright.config.ts`: quedan bajo `pnpm typecheck` y `pnpm lint` sin configurar nada.

### `lefthook.yml`

- `1-guard`: `grep -q '^NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321' .env.local` — si el `.env.local` apunta a otra
  base, corta antes de borrar o escribir nada. (Sin `.env.local`, también corta.)
- `2-reset`: `pnpm exec supabase db reset` — migraciones + `seed.sql`. **Borra todo lo cargado a mano en la base local**
  (decisión ya tomada).
- `3-test`: `pnpm exec playwright test`.

### Configuración de Playwright

- `testDir: 'e2e'`, `workers: 1`, `fullyParallel: false`, `retries: 0`, `reporter: 'list'`, `timeout` 60 s por test.
- `use`: `baseURL: 'http://localhost:3100'`, `timezoneId: 'America/Argentina/Buenos_Aires'`, `locale: 'es-AR'`,
  `viewport: 1280×800`, `trace: 'retain-on-failure'`.
- `webServer`: `command: 'pnpm build && pnpm start -p 3100'`, `url: 'http://localhost:3100/ingresar'`,
  `reuseExistingServer: false`, `timeout: 180_000`.
- `projects`: `setup` (`testMatch: /auth\.setup\.ts/`) y `chromium` (`dependencies: ['setup']`,
  `storageState: 'e2e/.auth/admin.json'`, Desktop Chrome).
- **Zona horaria**: `timezoneId` cubre el navegador (los componentes cliente llaman a `todayInArgentina()`, que ya fija
  la zona con `Intl`, así que es cinturón y tirantes). El "hoy" que calcula el spec usa el mismo
  `Intl.DateTimeFormat('en-CA', { timeZone })`: una línea en el spec, sin importar `src/lib/dates` (evita depender del
  alias `@/` en el runner).

### `auth.setup.ts`

`/ingresar` → `getByLabel('Mail')` = `admin@base.local` → `getByLabel('Contraseña', { exact: true })` = `cacheuta-local`
→ botón `Ingresar` → esperar URL `/dia/<hoy>` → guardar `storageState`.
`exact` es obligatorio: el botón del ojo se llama "Mostrar contraseña" y coincide por subcadena.

## Datos de la corrida

- `HOY`: hoy en Argentina. `FUERA = '2027-04-10'` (después del 31/3). `TEMPORADA = '2027-01-15'`. `PROMO_DIA = '2027-01-16'`.
- Titulares ficticios, uno por test (`Prueba Fuera`, `Prueba Hoy`, `Prueba Temporada`, `Prueba Promo`, `Prueba Extras`),
  teléfono `261 555 0101`. Nada de datos reales.
- **Plata**: `formatMoney` escribe `$` + espacio duro (U+00A0) + cifra. Para no depender de cómo normaliza cada
  localizador, un helper `plata(n)` que devuelve un `RegExp` con `\s` (`/\$\s30\.000/`).
- Todo lo del formulario de reserva se busca **dentro** de `page.getByRole('dialog', { name: 'Nueva reserva' })`: afuera
  quedan el filtro de actividades del lateral (casillas "Rafting", …) y el enlace "Nueva reserva".

Pasos comunes del formulario (helper `titular(dialog, nombre, personas)`): `Nombre y apellido de quien reserva`,
`Teléfono`, `Cantidad de personas` (spinbutton; `fill`), y al final botón `Guardar reserva` → aviso `Reserva guardada`
y el cajón cerrado (`dialog` oculto, URL de vuelta en `/dia/<fecha>`).

## Los 8 flujos

Orden del spec: 1, 2, 3, 5, 4, 6, 7, 8.

**1 · Reserva en un día puntual fuera de temporada** — inicio `/dia/2027-04-10`
- Ver `No hay salidas este día`. Click en el enlace `Cargar una reserva` (va a `/reservas/nueva?fecha=…`, interceptado).
- Afirmar: diálogo `Nueva reserva` visible y URL `/reservas/nueva` (**esta es la regresión del 404**).
- Grupo `Actividad` → botón `Rappel`. Sin horarios de plantilla aparece directo `Hora de salida`: combobox `Hora` → opción
  `10`; combobox `Minutos` → opción `30`. Titular, 2 personas. Afirmar en el resumen `Total` `$ 36.000` y `Seña (30%)` `$ 10.800`. Guardar.
- Afirmar: región `10:30` con un enlace cuyo nombre contiene `Rappel` y `2 de 8`.
- Depende de: Rappel en el seed, fecha fuera de la temporada.

**2 · Reserva para hoy** — inicio `/` (redirige a `/dia/<hoy>`)
- Click en el enlace `Nueva reserva` del lateral. Afirmar diálogo y que `Día` muestra hoy (el botón se llama `Día: <día en palabras>`).
- `Trekking` (no tiene horarios en el seed → siempre `Hora de salida`, esté o no en temporada, sea la hora que sea):
  `Hora` `18`, `Minutos` `30`. Titular `Prueba Hoy`, 2 personas → total `$ 30.000`. Guardar.
- Afirmar: región `18:30` con enlace `Trekking … 2 de 15` y `Debe $ 30.000`.

**3 · Reserva desde un horario de la temporada** — inicio `/dia/2027-01-15`
- Click en el enlace `Agregar reserva a Rafting de las 12:00` (el "+").
- Afirmar que el cajón llega precargado: botón `Rafting` con `pressed: true` y botón `12:00 quedan 24` con `pressed: true`.
- Titular, 3 personas → `$ 84.000`. Guardar.
- Afirmar: región `12:00` con enlace `Rafting … 3 de 24`; el enlace `Agregar reserva a Rafting de las 12:00` ya no está.

**5 · Reserva con adicionales** — sigue en `/dia/2027-01-15`
- Click en `Agregar reserva a Cabalgata de las 14:30`. Titular, 2 personas (**antes** de tildar: la cantidad del adicional
  se precarga con las personas).
- Casilla `Transporte` (`getByRole('checkbox', { name: /Transporte/ })`; el nombre incluye el precio) → aparece
  `Para cuántas personas` en 2. Afirmar total `$ 65.000` (49.000 + 16.000). Guardar.
- Click en la tarjeta `Cabalgata … 2 de 12` → en el panel, enlace `Prueba Extras` → diálogo de la reserva (interceptado,
  rama `[id]` del mismo archivo del arreglo). Afirmar `Transporte:` con `2 ×` y `Total` `$ 65.000`.

**4 · Reserva con promo** — inicio `/dia/<hoy>`, navegando `Ajustes` → `Promos`
- Botón `Agregar promo`. En el diálogo: `Nombre` = `Promo E2E`; queda `Precio fijo para un grupo`;
  `¿Para hasta cuántas personas?` = 4; `Precio de la promo, para todo el grupo` = `100.000`; casillas `Rafting`,
  `Cabalgata` y `Almuerzo`. Enviar con el botón `Agregar promo` **dentro del diálogo** (el disparador se llama igual).
- Afirmar la fila `Promo E2E` con `Rafting + Cabalgata + Almuerzo`.
- `page.goto('/dia/2027-01-16')` (segunda página de inicio del test). `Nueva reserva` → grupo `¿Es una promo?` → botón
  `Promo E2E`. Grupo `Horario de Rafting` → `12:00`; grupo `Horario de Cabalgata` → `14:30`. Titular `Prueba Promo`, 2 personas.
- Afirmar: `Almuerzo` `Incluido en la promo`; total `$ 100.000`; `Sin promo saldría` `$ 129.000`. Guardar.
- Afirmar: dos tarjetas (12:00 Rafting, 14:30 Cabalgata) con `2 de …` y la etiqueta `Promo`.
- Abrir la de Rafting → `Prueba Promo` → `Total de la promo` `$ 100.000`, sección `Promo Promo E2E` con dos filas.
  Botón `Cobrar $ 100.000` → `Efectivo` → `Registrar pago de $ 100.000` → `El pago quedó cargado.` y `Todo cobrado`.
  (Cobro por pack: un monto, repartido en un pago por reserva.)

**6 · Pagar la seña y después el resto** — inicio `/` (hoy)
- Tarjeta `Trekking … 2 de 15` → `Prueba Hoy`. Afirmar `Falta cobrar` `$ 30.000` y `Faltan $ 9.000 para la seña`.
- `Cobrar $ 30.000` → `¿Cuánto paga?` = `9.000` → `Transferencia` (con una sola cuenta se elige sola: afirmar que
  `Cuenta a la que llegó` muestra `Banco de ejemplo`) → `getByLabel('Comprobante (opcional)').setInputFiles({ name:
  'comprobante.png', mimeType: 'image/png', buffer })` → afirmar el nombre del archivo a la vista →
  `Registrar pago de $ 9.000`.
- Afirmar: `El pago quedó cargado.`, `Seña cubierta`, `Falta cobrar` `$ 21.000`, pago `Transferencia a Banco de ejemplo`
  con botón `Ver comprobante`.
- `Cobrar $ 21.000` (ya viene con el saldo) → `Efectivo` → `Registrar pago de $ 21.000`.
- Afirmar: `Todo cobrado`, `Pagado` `$ 30.000`, `Está paga completa.`, y el botón `Cobrar` ya no existe (**saldo derivado en cero**).
- Cerrar el cajón; la tarjeta de la salida dice `Todo cobrado`.

**7 · Anotar bajadas** — desde hoy: `Guías` (menú) → `Anotar bajadas` (enlace de la navegación `Guías`)
- Botón `Anotar bajadas de Guía Ejemplo Uno` → diálogo `Bajadas de Guía Ejemplo Uno`.
- Spinbutton `Bajadas del día de Rafting` = 3. Afirmar la vista previa `3 bajadas · $ 45.000`. `Guardar bajadas`.
- Afirmar: `Bajadas guardadas.`; en `article` `Guía Ejemplo Uno`: `3 bajadas` y `$ 45.000`; el botón pasa a
  `Corregir bajadas de Guía Ejemplo Uno`; el filtro dice `Faltan anotar (1)`.

**8 · Ver el balance** — `Balance` (menú)
- Región `Resultado del período`: `Ganancia`, `Entraron $ 130.000 y salieron $ 0` (30.000 del flujo 6 + 100.000 del 4;
  período por defecto: del 1 del mes a hoy, por día de pago).
- Aviso `Sin pagar en este período: $ 45.000 de bajadas de guías` (lo del flujo 7).
- Pestaña `Ingresos` (navegación `Balance`): enlaces `Prueba Hoy` y `Prueba Promo`.

## Selectores: lo que es ambiguo o falta

No se propone ningún `data-testid`: todo tiene un nombre accesible. Las trampas, para no descubrirlas al implementar:

1. **Tarjeta de salida** (`DepartureCard` con reservas): es un enlace sin `aria-label`; su nombre es todo el texto junto
   ("Rafting 3 de 24 personas Debe $ 84.000 1 reserva …"). Se busca con regex dentro de la región del horario
   (`getByRole('region', { name: /12:00/ })`). Funciona, pero es el punto más frágil; si molesta, el arreglo correcto es
   un `aria-label` en la tarjeta (mejora de accesibilidad, **fuera de este pipeline**).
2. `Agregar promo`: disparador, título y botón de envío se llaman igual → acotar al `dialog`.
3. `Anotar bajadas`: enlace de navegación y botones `Anotar bajadas de <guía>` → distinguir por rol.
4. `Bajadas del día`: la etiqueta visible se repite por actividad; el spinbutton tiene `aria-label` propio
   (`Bajadas del día de Rafting`) y ese es el que se usa.
5. `Comprobante (opcional)`: el `input` oculto tiene dos etiquetas (la del campo y "Adjuntar comprobante");
   `getByLabel` lo encuentra igual y `setInputFiles` funciona sobre un input `sr-only`.
6. Casillas de adicionales: el nombre incluye el precio (`Transporte $ 8.000 por persona`) → regex, no texto exacto.
7. `Contraseña`: `exact: true` (ver arriba).
8. `Nueva reserva` y el menú existen dos veces en el DOM (lateral y barra de celular); con el viewport de escritorio
   solo uno es visible. No bajar el viewport de 1024 px.
9. Los `Select` (hora, minutos, cuenta) son de Base UI: disparador `combobox`, opciones `option` en un portal → buscar
   la opción en `page`, no dentro del diálogo.

## Ediciones exactas de `CLAUDE.md`

Reemplazar (sección Stack):

> - **Sin tests**: ni archivos, ni fixtures, ni fase de testing. La verificación es
>   `pnpm typecheck` y `pnpm lint`; el gestor de paquetes es pnpm, nunca npm.

por:

> - **Sin tests**, con una sola excepción: la suite e2e de Playwright en `e2e/` (pedida por Tomás el 2026-12-16).
>   Fuera de eso, ni archivos, ni fixtures, ni fase de testing, ni tests unitarios. La verificación es
>   `pnpm typecheck`, `pnpm lint` y, antes de un PR, `pnpm e2e`; el gestor de paquetes es pnpm, nunca npm.

Agregar al final de "Cómo se trabaja":

> **Antes de crear un PR se corre `pnpm e2e`** y tiene que pasar entera. Es manual (lefthook, grupo `e2e`; no es un hook
> de git): resetea la base **local** (`supabase db reset`: borra lo cargado a mano), hace el build y recorre en Chromium
> los flujos que no pueden faltar (reservar fuera de temporada, hoy, desde un horario, con promo y con adicionales; cobrar
> seña y saldo; anotar bajadas; balance). Necesita la base local levantada y `.env.local` apuntando a `127.0.0.1:54321`.
> Un flujo nuevo se suma a `e2e/panel.spec.ts` solo si Tomás lo pide; los agentes no agregan tests por su cuenta.

## Fuera de alcance

CI, hook de git, otros navegadores, viewport de celular, tests de roles, cancelaciones, anular pagos, liquidación,
egresos, y cualquier cambio en `src/**` o en el seed.

## Riesgos y límites conocidos

- **Fechas fijas**: `TEMPORADA` y `FUERA` dependen del seed (temporada hasta 2027-03-31). Después del 2027-01-15 siguen
  sirviendo (se puede reservar en el pasado: no hay regla que lo impida), pero si el seed cambia de temporada hay que
  moverlas. Dejarlo dicho en un comentario `shortcut:` junto a las constantes.
- **Medianoche**: una corrida que cruza las 00:00 argentinas rompe los flujos 6 a 8 ("hoy" cambia). No se resuelve.
- **Después del reset** los contenedores de Supabase pueden tardar unos segundos en responder; el build (≈1 min) da
  margen de sobra antes del primer login. Si igual falla el `setup`, es eso.
- **Duración**: reset + build + 8 tests ≈ 2 a 3 minutos. Aceptable para algo que se corre antes de un PR.
- El flujo 8 afirma una suma exacta que depende de los flujos 4 y 6: es deliberado (modo serie); si uno falla, el 8 se saltea.
- `router.back()` después de guardar: si el día no se refresca solo, los flujos 1 a 5 fallan en la afirmación de la
  tarjeta. Sería un bug real del panel, no del test.

## Preguntas

- **Para Tomás**: el pedido dice "una instrucción en el .env". Se interpretó como la instrucción en `CLAUDE.md` más una
  línea de comentario en `.env.example`. Si era otra cosa, avisar.
- **Para la clienta**: ninguna.
