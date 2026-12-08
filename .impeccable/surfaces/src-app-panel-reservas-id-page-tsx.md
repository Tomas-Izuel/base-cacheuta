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
