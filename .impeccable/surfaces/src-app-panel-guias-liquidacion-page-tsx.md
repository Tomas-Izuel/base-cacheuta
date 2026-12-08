---
version: 1
slug: "src-app-panel-guias-liquidacion-page-tsx"
primary_target: "src/app/(panel)/guias/liquidacion/page.tsx"
related_targets: ["src/app/(panel)/guias/conteo/[fecha]/page.tsx"]
---

# Guías: conteo y liquidación

**Modo**: Operate. Parte del cuaderno de hoy: "tal guía hizo tantas bajadas", cargado al cierre del día, y un día de pago por semana (sábado, o miércoles/jueves en temporada alta).

- Conteo del día: lista de guías activos; por guía, actividad y cantidad de bajadas; se suman renglones.
- Liquidación: hasta una fecha, cuánto le toca a cada guía (bajadas × tarifa congelada); botón Pagar con fecha y medio; historial con anular y motivo.
- Gestión de guías en Ajustes: alta, edición, desactivar y reactivar, y vínculo opcional con un usuario.
- Guías con alias o CBU obligatorio: al pagar por transferencia se ve "Transferir a" con el alias en grande y "Copiar"; sin alias, aviso con link a Ajustes. El historial dice "Transferencia a <alias>".
- Folleteros (comisionistas): Ajustes → Folleteros (nombre, teléfono, alias, monto fijo por reserva o porcentaje de la actividad). En Liquidación, un bloque "Folleteros" debajo de los guías (solo si hay alguno) con la misma tabla, el mismo pago y la misma anulación; el detalle es la lista de comisiones pendientes (reserva, actividad, monto), sin el titular.
