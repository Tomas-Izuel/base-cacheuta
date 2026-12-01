import { z } from "zod";
import {
  calendarDate,
  optionalText,
  pastOrTodayDate,
  phone,
  reason,
  requiredText,
  selectedId,
  wholeNumber,
} from "./fields.schema";

export const guideSchema = z.object({
  fullName: requiredText("Ingresá el nombre y apellido del guía."),
  phone,
  /** Usuario del sistema de la persona (opcional). "" = sin usuario. */
  userId: z
    .union([z.literal(""), z.uuid("Elegí un usuario de la lista.")])
    .transform((v) => v || null),
});

export const guideCountSchema = z.object({
  guideId: selectedId("Elegí el guía."),
  workDate: pastOrTodayDate("Elegí el día.", "No se pueden cargar bajadas de un día que todavía no pasó."),
  activityId: selectedId("Elegí la actividad."),
  runs: wholeNumber("Ingresá cuántas bajadas hizo, de 1 en adelante.").max(50, "Revisá la cantidad: no pueden ser más de 50 bajadas en un renglón."),
});

export const payGuideSchema = z.object({
  guideId: selectedId("Elegí el guía."),
  periodTo: calendarDate("Elegí hasta qué día se paga."),
  paidOn: pastOrTodayDate("Elegí el día del pago.", "La fecha del pago no puede ser posterior a hoy."),
  method: z.enum(["cash", "transfer"], "Elegí si se pagó en efectivo o por transferencia."),
  /** El monto que vio la pantalla; la base lo compara con la suma real (`amount_changed`). */
  expectedCents: z.number("Recargá la página y volvé a pagar.").int("Recargá la página y volvé a pagar.").positive("Ese guía no tiene nada pendiente."),
  notes: optionalText(),
});

export const voidGuidePaymentSchema = z.object({ reason });

export type GuideInput = z.input<typeof guideSchema>;
export type GuideCountInput = z.input<typeof guideCountSchema>;
export type PayGuideInput = z.input<typeof payGuideSchema>;
export type VoidGuidePaymentInput = z.input<typeof voidGuidePaymentSchema>;
