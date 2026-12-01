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
