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
