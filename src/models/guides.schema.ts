import { z } from "zod";
import {
  calendarDate,
  optionalText,
  pastOrTodayDate,
  payoutAccount,
  phone,
  reason,
  requiredText,
  selectedId,
  wholeNumber,
} from "./fields.schema";

export const guideSchema = z.object({
  fullName: requiredText("Ingresá el nombre y apellido del guía."),
  phone,
  payoutAccount,
  /** Usuario del sistema de la persona (opcional). "" = sin usuario. */
  userId: z
    .union([z.literal(""), z.uuid("Elegí un usuario de la lista.")])
    .transform((v) => v || null),
});

const RUNS_MESSAGE = "Ingresá cuántas bajadas hizo en el día; 0 si no hizo ninguna.";

/** Los totales del día de un guía: una entrada por actividad, `runs` incluye lo ya pagado. */
export const guideDayCountsSchema = z.object({
  guideId: selectedId("Elegí el guía."),
  workDate: pastOrTodayDate("Elegí el día.", "No se pueden cargar bajadas de un día que todavía no pasó."),
  counts: z
    .array(
      z.object({
        activityId: selectedId("Elegí la actividad."),
        // Vacío no es 0: borrar el número para reescribirlo no puede guardar 0 y quitar lo pendiente.
        runs: z.preprocess(
          (v) => (String(v ?? "").trim() === "" ? undefined : v),
          wholeNumber(RUNS_MESSAGE, 0).max(50, "Revisá la cantidad: no pueden ser más de 50 bajadas de una actividad en un día."),
        ),
      }),
    )
    .min(1, "No hay actividades para anotar. Cargá la tarifa de las actividades en Ajustes."),
});

/** El pago de una liquidación: a un guía o a un folletero (`payeeId`). */
export const payoutSchema = z.object({
  payeeId: selectedId("Elegí a quién se le paga."),
  periodTo: calendarDate("Elegí hasta qué día se paga."),
  paidOn: pastOrTodayDate("Elegí el día del pago.", "La fecha del pago no puede ser posterior a hoy."),
  method: z.enum(["cash", "transfer"], "Elegí si se pagó en efectivo o por transferencia."),
  /** El monto que vio la pantalla; la base lo compara con la suma real (`amount_changed`). */
  expectedCents: z.number("Recargá la página y volvé a pagar.").int("Recargá la página y volvé a pagar.").positive("No hay nada pendiente para pagar."),
  notes: optionalText(),
});

export const voidGuidePaymentSchema = z.object({ reason });

export type GuideInput = z.input<typeof guideSchema>;
export type GuideDayCountsInput = z.input<typeof guideDayCountsSchema>;
export type PayoutInput = z.input<typeof payoutSchema>;
export type VoidGuidePaymentInput = z.input<typeof voidGuidePaymentSchema>;
