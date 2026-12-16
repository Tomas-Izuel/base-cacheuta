# Base Cacheuta

Sistema de gestión de **Base Cacheuta**, empresa familiar de turismo aventura. Dos ramas:
**actividades particulares** (rafting, cabalgata, trekking, rappel, con adicionales como
transporte, almuerzo y termas) y **campamentos de colegios**. Reemplaza las planillas de Excel
y la carga a mano de comprobantes.

Este archivo es el contrato: lo que dice acá manda sobre los agentes de `.claude/agents/`.
Las decisiones salen de la reunión del 2026-11-25 (`transcript.md`, `notas.md`) y del grill
posterior con Tomás. `transcript.md` y `notas.md` tienen nombres de personas y colegios:
**no se commitean** y nunca se copian datos personales a otros documentos.

## Quién lo usa

- **Administración**: la familia y la oficina. No técnicos, varios de más de 50 años. Trabajan
  en la PC de la oficina; tiene que funcionar también en celular. La vara: que nadie tenga
  que llamar por teléfono para entender una pantalla.
- **Jefe de guías** y **guías**: los roles existen desde el día uno pero no tienen pantallas
  hasta el módulo de guías.
- **El público**: reserva desde el celular por el formulario público (última entrega).

## Stack

| Qué | Con qué |
|---|---|
| App | Next.js (App Router) + React + TypeScript, una sola app |
| UI | Tailwind v4 + shadcn/ui; gráficos con el componente chart de shadcn |
| Formularios | react-hook-form + Zod, el mismo esquema en cliente y servidor |
| Datos | Supabase: Postgres, Auth (mail y contraseña), Storage privado para comprobantes |
| Hosting | Vercel |
| Mails | Resend, **recién cuando haya acceso al dominio de Base** |

- Desarrollo en los planes gratis. **Al salir a producción con datos reales: Supabase Pro y
  Vercel Pro** (Vercel gratis no admite uso comercial; Supabase gratis no tiene backups).
- Base local con la CLI de Supabase; las migraciones viven en `supabase/migrations/` y las
  escribe solo el hilo principal.
- **Sin tests**, con una sola excepción: la suite e2e de Playwright en `e2e/` (pedida por Tomás el 2026-12-16).
  Fuera de eso, ni archivos, ni fixtures, ni fase de testing, ni tests unitarios. La verificación es
  `pnpm typecheck`, `pnpm lint` y, antes de un PR, `pnpm e2e`; el gestor de paquetes es pnpm, nunca npm.
- Antes de usar la API de una librería: Context7 o `node_modules/next/dist/docs/`. No de memoria.
- Skills de Supabase: `supabase:supabase` y `supabase:supabase-postgres-best-practices`
  (plugin instalado a nivel usuario). Se cargan antes de tocar esquema, RLS, Auth o Storage.

## Directivas de código

- **DRY, y verificar antes de escribir.** Antes de crear un componente, helper, esquema o
  consulta, buscar si ya existe: componente de shadcn, helper de `src/lib/`, primitiva de
  `src/views/shared/`, esquema en `src/models/`. Si existe, se usa; si casi sirve, se
  extiende. Nunca una segunda versión de lo mismo.
- **Ponytail siempre**: el cambio completo más chico. Sin abstracciones, opciones ni
  configuración que nadie pidió, sin dependencias por unas pocas líneas.
- **Zod con un mensaje por cada regla.** Toda validación de un esquema lleva su mensaje en
  español, que dice qué está mal y cómo arreglarlo ("Ingresá un teléfono con código de
  área", no "Inválido"). Un esquema por formulario, definido una vez en `src/models/` y
  usado en el cliente y en el servidor.
- **Feedback en el input.** Cada campo muestra su error debajo, con el mensaje del esquema,
  ligado al input (`aria-describedby`, `aria-invalid`). Los errores que devuelve el servidor
  para un campo se muestran en ese mismo lugar, no en un cartel genérico.
- **Server Actions para toda acción sensible**: cualquier escritura, y todo lo que toque
  plata, estados, usuarios, ajustes o archivos. Cada action valida con Zod, verifica el rol
  y recién después actúa. El cliente nunca escribe directo en Supabase.

## Arquitectura

```
src/models/       M — lo único que habla con Postgres. Esquemas Zod + consultas.
src/controllers/  C — casos de uso. <nombre>.controller.ts (lecturas, server-only)
                      y <nombre>.actions.ts ('use server', solo funciones async).
src/views/        V — presentación. Cero fetch. src/views/shared/ son las primitivas.
src/app/          Ruteo fino: la página llama a un controller y renderiza una vista.
src/services/     Adaptadores externos detrás de una interfaz (storage, mail).
src/lib/          Clientes de Supabase, plata, fechas, errores.
```

- `page.tsx` y `layout.tsx` nunca importan `@supabase/*`. Las vistas nunca importan modelos.
- Un controller existe solo si hay algo que orquestar.
- La autorización real es RLS por rol, y cada página y cada action vuelve a verificar el rol.
- Las invariantes van en Postgres (CHECK, índices únicos, transiciones de estado).
- Sumas y totales en RPC, no en TypeScript. Toda lista se pagina.
- UI y comentarios en español rioplatense; identificadores en inglés.

## Reglas del dominio

**Plata**
- **Solo pesos.** Centavos enteros (`bigint` / `number`), nunca float.
- **Nada de plata se borra**: un pago se anula con motivo, una reserva se cancela. Cada
  registro guarda quién lo cargó y cuándo. Sin auditoría por triggers.
- **Los saldos se derivan** (total − lo cubierto por pagos no anulados), nunca se guardan.
- Medios de pago: transferencia, efectivo, tarjeta. Efectivo y tarjeta solo se registran.
- Cada pago guarda la **cuenta destino**, de una lista de alias/CBU configurable.
- **Descuento por pago**, manual, en tres modos: porcentaje entero (1 a 100), monto fijo, o
  el valor final (el porcentaje se calcula solo). Se carga cuánto cubre el pago y el
  descuento; la pantalla muestra en vivo el descuento en pesos y lo que queda a cobrar. El
  servidor recalcula; se guarda **el descuento en pesos** (lo cobrado = cubierto − descuento)
  y el porcentaje solo se deriva para mostrar. El saldo baja por lo cubierto; el ingreso es
  lo cobrado.
- **Seña**: 30% del total, no reembolsable. Se permite pago parcial.

**Reservas de particulares**
- Una **salida** es actividad + día + horario. Las reservas de una o más personas se agrupan
  en la salida. No existe el concepto de "grupo".
- Horarios por **plantilla de actividad y temporada** (verano: 12:00, 14:30, 17:00), más
  salidas sueltas creadas para un día puntual.
- **Cupo por actividad.** Administración puede pasarse con un aviso; el formulario público no.
- **Lista de precios** por actividad y por adicional, por persona. La reserva congela el
  precio con el que se creó.
- Se carga el **titular** (nombre, teléfono, mail opcional pero recomendado) y la cantidad de
  pasajeros. Sin datos por pasajero.
- Estados: por verificar, confirmada, realizada, cancelada, no se presentó, vencida.
- **Cancela el cliente**: la seña queda. Devolver el resto es una acción manual.
- **Cancela la base** (se cancela la salida): cada reserva muestra el botón de WhatsApp con
  el mensaje precargado, y se manda mail a quien lo haya cargado. La devolución se transfiere
  por fuera; el sistema registra el **egreso enlazado al pago original**, y el par se ve
  junto en el balance.

**Egresos**
- Fecha, categoría (sueldos, comisiones, termas, comida, alquiler, transporte, nafta, servicios, otros),
  monto, detalle libre, y opcionalmente la **actividad o el campamento** al que se cargan.
- Las devoluciones son egresos que solo nacen desde una reserva.

**Planillas**
- Tabla de ingresos y tabla de egresos, filtrables, con descarga CSV que Excel abra bien.
- Dos gráficos: ingresos contra egresos, y rentabilidad.

**Guías y liquidación** (entrega 1)
- **Gestión de guías**: administración da de alta, edita y desactiva guías (nombre, teléfono,
  alias o CBU). El alias es obligatorio en el formulario y para pagarle por transferencia; el
  pago guarda la cuenta a la que se transfirió y el egreso la muestra.
  Un guía desactivado no aparece para cargar conteos pero conserva su historial; nunca se
  borra. No necesitan usuario para ser liquidados.
- **Conteo diario**: al cierre del día la oficina carga guía, actividad y cantidad de bajadas,
  como hoy en el cuaderno. No depende de las salidas cargadas.
- **Tarifa por actividad**, igual para todos los guías, en ajustes. El conteo congela la tarifa
  con la que se cargó.
- **Liquidación desde el último pago**: muestra lo pendiente de cada guía hasta la fecha
  elegida (el día de pago varía: sábados, o miércoles/jueves en temporada alta). Al pagar se
  registra fecha y medio (efectivo o transferencia) y esos conteos quedan cerrados. Un pago a
  un guía se anula con motivo, nunca se borra.
- **Usuario de un guía**: un usuario de rol Guía se crea vinculado a un guía, uno ya cargado o uno nuevo con su
  nombre y teléfono. Al Jefe de guías se le ofrece lo mismo, opcional. El vínculo se edita en Ajustes → Guías.
- El esquema deja lugar para **asignar guías a cada salida** más adelante (módulo del jefe de
  guías); hoy no se construye.
- En la entrega 2, el pago a un guía cuenta como egreso de sueldos.

**Folleteros** (comisionistas, sumado el 2026-12-08)
- Gente de afuera que trae reservas. Personas fijas sin usuario: nombre, teléfono, alias o CBU.
  Se desactivan, nunca se borran.
- **Regla fija por folletero**: monto fijo **por reserva**, o porcentaje entero de la actividad
  (personas × precio congelado), sin adicionales y antes del descuento.
- **La comisión es de la reserva**: se marca al cargar un pago ("tiene comisión" y a quién), nace
  entera con el primer pago que la marca y queda congelada. Nada de lo que pase después (anular
  pagos, cancelar, no se presentó) la toca. Mientras no esté liquidada se puede poner, cambiar o
  quitar desde el detalle de la reserva.
- Se liquida "desde el último pago" en la misma Liquidación que los guías; cuenta como "por
  pagar" y el pago es un egreso de comisiones. Un pago a un folletero se anula con motivo.

**Promos** (sumado el 2026-12-14, pipeline `2026-12-14-promos`)
- Una promo es una o más actividades más adicionales, con **un solo precio**: fijo para un grupo
  de hasta N personas (se usa con 1 a N, mismo precio) o por persona (× el contador). Se
  activan y desactivan; **se borran solo si nunca se usaron** (lo decide la FK).
- Al reservar con promo se crea **una reserva por actividad**, cada una en su salida (mismo
  día, horario de la plantilla o suelto, cupo propio), enlazadas en un **pack** (`pack_id` a
  la reserva principal, la que sale primero). La base reparte el precio en proporción a la
  lista vigente y la reserva congela su parte y lo que habría costado a lista (`list_cents`).
- **Se cobra por pack**: un monto y un comprobante, repartidos en un pago por reserva (primero
  las señas, después los saldos). Los saldos siguen derivándose por reserva.
- **Comisión**: una por pack, en la principal; en % solo sobre la parte de actividades.
- Desempeño en Balance → Promos: packs, personas, vendido contra lista, cobrado, comisiones y
  comparación de personas con y sin promo. Compara, no prueba causa; no imputa egresos.
- Las **actividades** también se pueden borrar si nunca se usaron (sin salidas, bajadas,
  egresos ni promos); se llevan sus horarios de plantilla. Lo usado se desactiva.

**Formulario público** (última entrega)
- Es la única superficie anónima: crea una reserva **por verificar** con su comprobante, y
  nada más. Todo se valida en el servidor.
- Muestra el alias o CBU según reglas configurables **por rango de monto**, con uno por defecto.
- La reserva pendiente **ocupa cupo 48 horas**; después cuenta como vencida y lo libera. Se
  calcula al consultar, sin tarea programada. La vencida no se borra y se puede confirmar si
  queda lugar.

**Feriados** (entrega 1, sumado el 2026-12-02)
- Se guardan en nuestra base; el calendario nunca llama a internet para mostrarlos.
- **No se importan a mano.** Una tarea programada de Vercel (`holidays-import`, función privada sin URL pública,
  el 1 de cada mes a las 06:00 hora argentina) trae de ArgentinaDatos (`api.argentinadatos.com/v1/feriados/<año>`)
  el año en curso y el siguiente, con la clave de servicio: `import_holidays` solo la acepta a ella. Re-importar es
  normal (el año siguiente sale provisorio): saca los importados que la fuente ya no publica y nunca toca los
  editados, ocultos ni cargados a mano. Ajustes → Feriados lista, agrega, renombra, oculta y muestra.
- La oficina agrega a mano (provinciales, puentes tardíos) y renombra. **Ningún feriado se borra: se oculta.** La
  fecha no se edita: para moverlo se oculta y se carga de nuevo.
- Se ven en el mini calendario, la tira de la semana, el encabezado del día y la vista de mes.

**Avisos**
- A la oficina: módulo de pendientes y notificaciones dentro del panel.
- Al cliente: botón `wa.me` con mensaje precargado que incluye las **recomendaciones de la
  actividad**, editables en ajustes. Nunca la API de WhatsApp.

**Transversal**
- Una sola empresa: sin columna de tenant.
- Usuarios creados por un administrador, sin registro abierto, sesión larga.
- **Contraseña temporal**: al dar de alta un usuario, el administrador le asigna una
  contraseña temporal. Lo mismo para recuperar el acceso: no hay "olvidé mi contraseña" por
  mail; el administrador restablece la contraseña a una temporal y se la pasa a la persona.
- **Cambio obligatorio en el primer ingreso**: mientras la contraseña sea temporal, el usuario
  solo puede ver la pantalla de cambio de contraseña. Cualquier otra ruta o acción lo
  redirige ahí, y se verifica en el servidor (página y action), no solo en la interfaz.
  La marca de "temporal" vive en nuestra tabla de usuarios, nunca en `user_metadata`.
- Fechas y horas en `America/Argentina/Buenos_Aires`, nunca UTC.
- Datos personales (Ley 25.326): nombres y teléfonos de clientes, y nombres de menores en
  campamentos. Nunca en logs, URLs ni títulos. Comprobantes en bucket privado con URL firmada
  de corta duración.

## Entregas

| Entrega | Fecha | Qué |
|---|---|---|
| 1 | 2026-12-10 | Login y roles. Alta de usuarios y restablecimiento con contraseña temporal, cambio obligatorio en el primer ingreso. Ajustes: actividades, adicionales, precios, cupos, plantillas de horarios, cuentas. Carga interna de reservas. Vista del día y calendario. Pagos con descuento y comprobante. Anular y cancelar. Guías: gestión de guías, conteo diario de bajadas, tarifa por actividad y liquidación desde el último pago. Feriados en el calendario (sumado el 2026-12-02). Después de la demo (2026-12-08): alias de guías, folleteros y descuentos en tres modos. |
| 1.5 | 2026-12 | Promos: packs con un solo precio, cobro por pack, borrado de promos y actividades sin uso, desempeño en Balance (sumado el 2026-12-14). |
| 2 | fines de diciembre | Cancelar una salida y devoluciones. Egresos. Planillas con CSV y gráficos. Pendientes y notificaciones. Botón de WhatsApp y recomendaciones. |
| 3 | enero 2027 | Campamentos: colegio, campamento, alumnos, pagos por alumno, quién debe, rentabilidad por campamento. **Requiere un grill propio antes.** |
| 4 | fines de enero 2027 | Formulario público. Mails. |
| 5 | febrero 2027 | Módulo del jefe de guías: asignar guías a cada salida, vista de la semana, pantallas para guías. **Requiere un grill propio antes.** |

**Fuera de alcance** hasta que alguien decida lo contrario: módulo fiscal o ARCA, API de
WhatsApp, pasarela o intermediario de pagos, otras monedas, la página web actual.

## Pendientes con la clienta

- Confirmar que alcanza con el titular de la reserva.
- Lista real de actividades, adicionales, precios, cupos y horarios de temporada.
- Acceso al dominio y al hosting de la web.

## Cómo se trabaja

Toda feature no trivial pasa por el pipeline, en `docs/pipelines/<fecha>-<slug>/`:
`feature-planner` (plan, se aprueba antes de codear) → `senior-backend-engineer` y
`frontend-react-craftsman` en paralelo → `code-reviewer` antes de cada commit.
La dirección visual se decide una sola vez, con `impeccable`, en el primer pipeline con UI, y
queda en `PRODUCT.md` y `DESIGN.md`.

**Antes de crear un PR se corre `pnpm e2e`** y tiene que pasar entera. Es manual (lefthook, grupo `e2e`; no es un hook
de git): resetea la base **local** (`supabase db reset`: borra lo cargado a mano), hace el build y recorre en Chromium
los flujos que no pueden faltar (reservar fuera de temporada, hoy, desde un horario, con promo y con adicionales; cobrar
seña y saldo; anotar bajadas; balance). Necesita Docker, la base local levantada (`pnpm exec supabase start`) y
`.env.local` apuntando a `127.0.0.1:54321`. Un flujo nuevo se suma a `e2e/panel.spec.ts` solo si Tomás lo pide; los
agentes no agregan tests por su cuenta.
