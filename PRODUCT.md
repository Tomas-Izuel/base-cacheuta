# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Administración de Base Cacheuta**: la familia dueña y la oficina. No técnicos, varios de
  más de 50 años. Trabajan en la PC de la oficina y a veces en iPad o celular. Cargan
  reservas que llegan en persona, por WhatsApp o por teléfono, registran pagos, miran el día,
  cargan al cierre las bajadas de cada guía y una vez por semana les pagan.
- **Jefe de guías y guías**: tienen rol desde el día uno, sin pantallas hasta el módulo del
  jefe de guías.
- **El público**: reserva desde el celular por el formulario público (entrega 4).

## Product Purpose

Sistema de gestión de reservas, cobros, gastos, campamentos y liquidación de guías de una
empresa familiar de turismo aventura en Cacheuta, Mendoza. Reemplaza las planillas de Excel,
el cuaderno de bajadas y la carga a mano de comprobantes. Éxito: **que nadie tenga que llamar
por teléfono para entender una pantalla**, y que a primera hora se sepa cuánta gente sale en
cada horario y quién debe plata.

## Operating Context

- Temporada de verano con salidas a horario fijo (por ejemplo 12:00, 14:30 y 17:00) por
  actividad: rafting, cabalgata, trekking, rappel; adicionales como transporte, almuerzo y
  termas.
- El día se mira por horario y por actividad: titular, contacto, pasajeros, medio de pago y
  si está pago el total.
- Seña del 30% no reembolsable; pagos parciales; transferencias a distintas cuentas según el
  monto.
- WhatsApp es el canal real con clientes y guías; el sistema solo abre `wa.me` con el mensaje
  armado.
- El día de pago a guías varía: sábados, o miércoles y jueves en temporada alta.

## Capabilities and Constraints

Las reglas del dominio, el alcance por entrega y la arquitectura viven en `CLAUDE.md`, que
manda. Puntos que condicionan el diseño:

- Solo pesos, en centavos enteros; los saldos se derivan.
- Nada de plata se borra: un pago se anula con motivo y una reserva se cancela.
- Fechas y horas en hora argentina.
- Datos personales (Ley 25.326): nombres y teléfonos de clientes y guías nunca en URLs ni
  títulos.
- Next.js + shadcn/ui (registro `base-nova`, sobre `@base-ui/react`) + Tailwind v4.
- Sin modo oscuro, ilustraciones ni landing en la entrega 1.

## Brand Commitments

- Nombre: **Base Cacheuta**, turismo aventura.
- Logo: una mancha redondeada con degradé de naranja `#EA6524` a bordó `#76164E` y las letras
  BASE en blanco; versión con "CACHEUTA" debajo. Archivos de origen en el sitio
  `basecacheuta.com.ar`.
- El sitio usa Fugaz One para títulos y Work Sans para texto.
- Referencias de interfaz elegidas por Tomás en `docs/ui inspo/`. Manda la estructura de
  "Luma Clinic": menú lateral claro, banda superior con el degradé de marca y los números del
  día, y tarjetas blancas debajo.

## Evidence on Hand

- Logo y paleta del sitio actual de la clienta.
- Tres capturas de inspiración en `docs/ui inspo/`.
- No hay todavía datos reales de actividades, precios ni cupos; toda pantalla de muestra usa
  datos ficticios marcados como tales.

## Product Principles

1. **Se entiende sin ayuda.** Etiquetas con palabras, no solo íconos; un solo botón principal
   por pantalla; los errores dicen qué hacer.
2. **El día primero.** La pantalla de todos los días es la vista del día; todo lo demás se
   alcanza desde ahí en un paso.
3. **La plata se ve clara.** Montos con `$` y separador de miles, alineados a la derecha;
   qué está pago y qué falta se ve sin abrir nada.
4. **Nada se pierde.** Anular y cancelar dejan rastro visible; no hay botones de borrar plata.

## Accessibility & Inclusion

- Usuarios de más de 50 años: texto de cuerpo de al menos 16 px, contraste WCAG AA como
  mínimo, sin texto gris claro sobre blanco.
- Zonas de toque de al menos 44 px; funciona en PC, iPad y celular.
- Errores de formulario debajo del campo, ligados con `aria-describedby` y `aria-invalid`.
