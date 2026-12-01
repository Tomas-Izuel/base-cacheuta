# Revisión T1 · Dirección visual

**Veredicto: CHANGES REQUESTED** (pasa con arreglos: dos correcciones chicas antes del commit, hallazgos 1 y 2; el 3 conviene en el mismo cambio).

## Alcance revisado

Diff sin commitear sobre `24600f3`: `CLAUDE.md`, `next.config.ts`, `src/app/{globals.css,layout.tsx,page.tsx,icon.png}`, `src/app/(panel)/**`, `src/components/ui/{button,badge,card,separator,sheet}.tsx`, `src/lib/{dates,money}.ts`, `src/views/**`, `PRODUCT.md`, `DESIGN.md`, `.impeccable/**`, `docs/ui inspo/**`, `public/brand/**`, y los dos documentos del plan (staged).

Verificado: `npm run typecheck` y `npm run lint` pasan; `next build` compila; contraste calculado con la fórmula WCAG sobre los hex del diff; helpers de fecha y plata ejecutados en Node.

## Hallazgos

### 1. Blocker · `src/app/page.tsx:5` — el redirect a "hoy" queda congelado en la fecha del build
Sin `cacheComponents`, `/` no usa ninguna API dinámica y Next la prerenderiza. `next build` la lista como `○ /` (estática) y `.next/server/app/index.html` trae `dia/2026-12-01` fijo.
**Escenario**: se despliega el 10/12; el 15/12 la oficina entra a `/` o toca "Hoy" en el menú (`nav-links.tsx:9` apunta a `/`) y cae en el 10/12.
**Arreglo**: forzar render por pedido en esa página (`await connection()` de `next/server`, o `export const dynamic = "force-dynamic"`). Verificar con `next build` que pase a `ƒ /`.

### 2. Major · `src/lib/dates.ts:16-18` — `isCalendarDate` tira excepción en vez de devolver `false`
Con mes o día fuera de rango, `new Date(...)` es inválida y `toISOString()` lanza `RangeError`. Probado: `2026-13-01`, `2026-00-10`, `2026-12-32` lanzan; `2026-02-30` devuelve `false` bien.
**Escenario**: `/dia/2026-13-01` da error 500 en lugar del 404 de `page.tsx:11`. T4 va a apoyar esquemas Zod sobre este helper.
**Arreglo**: chequear que la fecha sea válida (`Number.isNaN(d.getTime())`) antes de `toISOString()`.

### 3. Major · `src/views/day/day-view.tsx:57-58,78-101` + `globals.css` `:focus-visible` — foco invisible dentro de la banda
El anillo de foco es `#ea6524` y cae sobre el degradé: 1,50:1 contra `#c4470f`, 2,11:1 contra `#a3302f`, 3,20:1 contra `#76164e`. Anterior, Hoy, Siguiente y Nueva reserva están en el tramo naranja.
**Escenario**: en la PC de la oficina, navegando con Tab, no se ve dónde está el foco en los cuatro controles principales de la pantalla.
**Arreglo**: anillo blanco para los enlaces de la banda (`focus-visible:outline-white` en `bandButton` y en el botón blanco).

### 4. Minor · `day-view.tsx:58` — hover de Anterior/Siguiente pierde AA
`hover:bg-white/15` sobre el inicio de la banda da texto blanco a 3,87:1 (hace falta 4,5:1). DESIGN.md prohíbe lo mismo para el primario. **Arreglo**: oscurecer en hover en vez de aclarar.

### 5. Minor · `src/components/ui/card.tsx:14,40,52`, `sheet.tsx:56,123`, `separator.tsx` — agregados sin uso y por debajo del piso
Nada en `src/` los importa, y `card` y `sheet` traen `text-sm` (14 px), contra la regla de 16 px de DESIGN.md. **Arreglo**: sacarlos de este commit y agregarlos cuando una tarea los use, ya con `text-base`.

### 6. Minor · `src/components/ui/button.tsx:25-26,30-32` — quedan tamaños por debajo de 44 px
`xs` (24 px, `text-xs`), `sm` (36 px), `icon-xs`, `icon-sm`. DESIGN.md dice que no se usan, pero siguen disponibles para T6 en adelante. **Arreglo**: borrarlos, o aceptarlo como regla de revisión.

### 7. Minor · `src/views/panel/app-shell.tsx:38-40` — el logo de la barra de celular es un enlace de 34×36 px
Por debajo de los 44 px. **Arreglo**: darle `size-11` al enlace y centrar la imagen.

### 8. Minor · `src/views/panel/nav-links.tsx:9,22` — "Hoy" queda marcado en cualquier día
`match: "/dia"` activa "Hoy" también en `/dia/2026-12-20`, mientras la banda (bien) no marca su "Hoy". Resolverlo en T12: renombrar a "Día" o comparar con la fecha de hoy.

### 9. Minor · `.impeccable/surfaces/*` — nombres distintos a la aceptación de T1
`01-tasks.md` pide `acceso.md`, `panel.md`, `ajustes.md`, `vista-del-dia.md`, `reserva.md`, `calendario.md`, `guias.md`; hay siete briefs con el slug de impeccable. El contenido cubre lo pedido. **Arreglo**: actualizar la aceptación en `01-tasks.md`.

### 10. Nits
- `dates.ts:26`: el comentario dice "martes 15 de diciembre"; `es-AR` devuelve "martes, 15 de diciembre".
- `day-view.tsx:172`: `capacity` 0 da `width: NaN%`. Cubrirlo en T12 o con CHECK `> 0` en el esquema.
- `globals.css`: el anillo `#ea6524` sobre el fondo `#f7f3f2` da 2,98:1, justo debajo de 3:1 (sobre blanco, 3,29:1).
- `docs/ui inspo/*.webp` son capturas de productos de terceros y `.impeccable/review/*.png` pesan 770 KB: decidir si van al repo.
- Los enlaces a `/calendario`, `/guias/liquidacion`, `/ajustes/actividades` y `/reservas/*` dan 404 hasta sus tareas (esperado).

## Bloqueantes

1. Redirect estático de `/` (hallazgo 1).
2. `isCalendarDate` lanza con fechas fuera de rango (hallazgo 2).

## Lo que está bien

- **Datos personales**: `transcript.md` y `notas.md` están ignorados (`.gitignore:44-45`, confirmado con `git check-ignore`) y no aparecen en el diff. Crucé las 186 palabras con mayúscula del relevamiento contra todos los archivos de texto a commitear: ninguna coincidencia es un nombre de persona o colegio. Los nombres de muestra son inventados y los teléfonos son 555. Sin nombres en URLs ni títulos (`/reservas/{id}`, título "Día").
- **Contraste**: todo el texto en reposo cumple AA. Lo más bajo: primario sobre hover de ghost 4,81, info sobre su fondo 4,91, blanco sobre inicio de banda 4,93; gris secundario 5,75 a 6,79; tonos de actividad 5,4 a 6,8.
- **Pisos**: ningún `text-sm`/`text-xs` en `src/views`; botones y navegación a 44 px o más, salvo el hallazgo 7.
- **Helpers**: `todayInArgentina` da el día argentino correcto (02:30 UTC del 2/12 da 2026-12-01); `addDays` cruza año y bisiesto bien; `formatMoney` da `$ 12.500`, `$ 12.500,50`, `-$ 5,50`.
- **MVC y DRY**: páginas finas, vistas sin fetch ni modelos, `'use client'` solo en `nav-links.tsx`; un solo `Money` y una sola tabla de estados; sin tests ni dependencias nuevas.
