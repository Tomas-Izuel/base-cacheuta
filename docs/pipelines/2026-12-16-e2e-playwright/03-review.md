# 03 · Revisión — e2e con Playwright y los dos arreglos

**Veredicto: APPROVED**

## Resumen

Revisado `git diff main` (9 archivos, +172 −18, casi todo `pnpm-lock.yaml`) más lo no trackeado: `e2e/`,
`lefthook.yml`, `playwright.config.ts` y `00-plan.md`. `pnpm typecheck` y `pnpm lint` pasan (lint: 0 errores; los 3
avisos son de `.impeccable/comps/`, ajenos a la rama). La suite no la corrí: resetea la base local.

La regla "sin tests" del repo y el punto 14 del revisor no aplican acá: la suite la pidió Tomás hoy y `CLAUDE.md`
quedó actualizado con la excepción acotada a `e2e/`.

## Lo que se verificó

- **Ruta interceptada.** Todos los enlaces a `/reservas/nueva` (`new-booking-link`, `day-view`, `departure-card`,
  `new-booking-form`) siguen resolviendo: desde `/dia/[fecha]` los atiende `(...)reservas/[id]` con `id === "nueva"`,
  y `newBookingProps` vuelve a pedir rol admin. `calendario/[mes]/@drawer` conserva su `(...)reservas/nueva` y no
  tiene `[id]` hermano, así que ahí no existe el choque. Nada más importaba la página borrada.
- **`save_promo`.** Revisé las 31 llamadas `.rpc(` con argumentos casteados (`as number` / `as string`): en todas las
  demás el valor es `null` y nunca `undefined` (`optionalText` y `optionalEmail` transforman a `null`, los esquemas de
  pagos, egresos y promos también, y los parámetros de modelo están tipados `| null`). `savePromoRow` era el único con
  un `id?: number` que llegaba a la RPC. Los otros `id?` de `settings`, `guides` y `promoters` van por `upsertRow`, no
  por RPC.
- **El reset no puede tocar una base remota.** `supabase db reset` es local por defecto en la CLI 3.5 y solo va a
  remoto con `--remote`, que `lefthook.yml` no pasa; da igual que el proyecto esté enlazado. La guarda de `.env.local`
  protege otra cosa: que la app bajo prueba no escriba en una base remota.
- **Datos personales.** Solo ficticios: `Prueba …`, `261 555 0101`, `admin@base.local`, `Guía Ejemplo Uno`, un PNG
  de 1×1. `e2e/.auth/`, `test-results/` y `playwright-report/` están ignorados.
- **Fechas.** `HOY` sale de `America/Argentina/Buenos_Aires`; ni la base ni el esquema rechazan fechas pasadas, así
  que las fechas fijas de 2027 no rompen la suite cuando queden atrás.

## Hallazgos

Ninguno bloquea.

1. **minor — `lefthook.yml:7`, la guarda mira solo `.env.local`.** Next le da prioridad a las variables del shell y a
   `.env.production.local` (el server corre con `next start`). Escenario: `NEXT_PUBLIC_SUPABASE_URL` exportada en la
   terminal apuntando al proyecto remoto → la guarda pasa, se resetea la local y la app habla con la remota. Hoy lo
   frena `auth.setup.ts` (el admin del seed no existe afuera, el login falla y no se escribe nada), pero es una
   defensa accidental. Arreglo sugerido: fijar la URL en el `webServer.env` de `playwright.config.ts`, o que la guarda
   también falle si la variable está en el entorno con otro valor.
2. **nit — `e2e/panel.spec.ts:103` y `:126`, el flujo 5 está antes que el 4.** No dependen entre sí (días distintos);
   reordenar o renumerar para que la salida del reporter se lea en orden.
3. **nit — `e2e/panel.spec.ts:7`, `HOY` se calcula al cargar el archivo.** Una corrida que cruza la medianoche
   argentina falla en los flujos 2, 6 y 8. No vale código: alcanza con saberlo.
4. **nit — `playwright.config.ts:7`, `fullyParallel: false` es el valor por defecto** y con `workers: 1` no agrega
   nada. El `viewport` repetido en el proyecto `chromium` sí hace falta (lo pisa `devices["Desktop Chrome"]`).
5. **nit — `e2e/panel.spec.ts:136`, `getByText("Promo E2E")` en modo estricto.** Si mañana el nombre aparece dos veces
   (lista más aviso), falla por ambigüedad y no por un bug. Acotarlo al listado si llega a molestar.

## Bloqueantes

Ninguno.

## Lo que está bien

- El arreglo de la ruta es el más chico posible (una línea y un archivo menos) y el comentario explica el porqué.
- La suite corre contra `next build && next start`, que es donde aparecía el 404, y el flujo 5 cubre que el cajón de
  `[id]` siga andando al lado de `nueva`.
- Aserciones sobre plata con importes exactos derivados del seed, un solo worker en serie, sin esperas fijas.
- lefthook sin hooks de git (`allowBuilds: lefthook: false`): `pnpm e2e` es manual, como se pidió.
