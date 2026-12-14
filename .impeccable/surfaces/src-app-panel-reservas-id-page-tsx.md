---
version: 1
slug: "src-app-panel-reservas-id-page-tsx"
primary_target: "src/app/(panel)/reservas/[id]/page.tsx"
related_targets: ["src/app/(panel)/reservas/nueva/page.tsx"]
---

# Reserva: carga y detalle

**Modo**: Operate.

- Carga: actividad, día y hora llegan precargados desde la vista del día; titular (nombre, teléfono, mail opcional), pasajeros, adicionales. Total en vivo. Aviso de cupo excedido con confirmación explícita.
- Detalle: datos, total, seña (30%), cubierto, saldo; pagos con medio, cuenta, descuento y comprobante; anular con motivo. Lo anulado y cancelado se ve tachado o atenuado, nunca desaparece.
- Formulario de pago: "Descuento: $ X" y "A cobrar: $ Y" en vivo.
- Formulario de pago, descuento en tres modos (Porcentaje, Monto fijo, Valor final): en vivo "Descuento $ X (15,2 %) · A cobrar $ Y". Comisión: casilla "Esta reserva vino por un folletero" + quién la trajo, solo si la reserva todavía no tiene; si tiene, una línea de solo lectura.
- Detalle: línea "Comisión" junto a los pagos (folletero, monto, pendiente o ya pagada); Agregar, Cambiar y Quitar mientras no se le pagó al folletero. Se ve también en reservas canceladas.
- Promos (2026-12-14): la carga suma arriba el grupo "¿Es una promo?" (chips `aria-pressed`: "Sin promo" por defecto y una por promo con su precio corto; sin promos cargadas no aparece). Con promo, las actividades se muestran en solo lectura, hay **un bloque de horario por actividad** (los mismos botones de horario, con "quedan N") y un solo "Día"; el contador de personas tiene tope N en la promo de grupo; los adicionales de la promo van como "Incluido en la promo". El pie dice "Promo X · N personas", total, seña y, chico, "Sin promo saldría $ X" (en tono de aviso si la promo sale más cara). No se muestra el reparto por actividad: lo decide la base y se ve en el detalle.
- Detalle con promo: "Promo X" junto al estado; "N personas · $ X por la promo" (nunca "N × precio"); adicionales de la promo "incluido en la promo". Si el pack tiene más de una reserva: bloque "Promo X" con cada actividad (día, hora, estado, saldo, enlace; "Esta reserva" marcada); total, falta cobrar y seña son los de la promo y se rotulan "de la promo"; el botón cobra el saldo del pack; cada pago dice de qué actividad es. Cancelar ofrece, tildada, "Cancelar también las otras actividades de la promo" con la lista.
