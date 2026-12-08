import { z } from "zod";
import {
  calendarDate,
  clockTime,
  optionalEmail,
  optionalText,
  phone,
  requiredText,
  selectedId,
  wholeNumber,
} from "./fields.schema";

export const bookingSchema = z
  .object({
    activityId: selectedId("Elegí la actividad."),
    date: calendarDate("Elegí el día de la salida."),
    startTime: clockTime,
    holderName: requiredText("Ingresá el nombre de quien reserva."),
    holderPhone: phone,
    holderEmail: optionalEmail,
    passengers: wholeNumber("Ingresá cuántas personas van, de 1 en adelante.").max(999, "Revisá la cantidad: no pueden ser más de 999 personas."),
    extras: z.array(
      z.object({
        extraId: selectedId("Elegí el adicional."),
        quantity: wholeNumber("Ingresá para cuántas personas es el adicional, de 1 en adelante."),
      }),
    ),
    notes: optionalText(),
  })
  .superRefine((v, ctx) => {
    v.extras.forEach((extra, i) => {
      if (extra.quantity > v.passengers) {
        ctx.addIssue({
          code: "custom",
          path: ["extras", i, "quantity"],
          message: `No puede ser para más personas que las que van (${v.passengers}).`,
        });
      }
    });
  });

/** Con `null` en la action se quita la comisión: este esquema es solo para poner o cambiar. */
export const bookingCommissionSchema = z.object({ promoterId: selectedId("Elegí el folletero de la lista.") });

/** El motivo de cancelar es opcional (T12). */
export const cancelBookingSchema = z.object({ reason: optionalText(300) });

export type BookingInput = z.input<typeof bookingSchema>;
export type BookingCommissionInput = z.input<typeof bookingCommissionSchema>;
export type CancelBookingInput = z.input<typeof cancelBookingSchema>;
