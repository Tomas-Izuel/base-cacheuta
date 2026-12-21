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

const bookingFields = z.object({
  date: calendarDate("Elegí el día de la salida."),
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
});

const NO_PROMOTER = "Elegí el folletero de la lista.";

// Lo que se exige según haya promo o no. Se valida aparte (y no con una unión) para que cada error salga bajo su campo.
const plainBooking = z.object({
  promoId: z.unknown().transform(() => null),
  activityId: selectedId("Elegí la actividad."),
  startTime: clockTime,
});
const promoBooking = z.object({
  promoId: selectedId("Elegí la promo."),
  times: z
    .array(z.object({ activityId: selectedId("Elegí la actividad."), startTime: clockTime }))
    .min(1, "Elegí el horario de cada actividad de la promo."),
});

const hasPromo = (v: { promoId?: unknown }) => v.promoId !== "" && v.promoId != null;

/**
 * El único esquema del formulario de reserva. Con `promoId` ("" = sin promo) se exige `times` (un horario por
 * actividad de la promo) y se ignoran `activityId` y `startTime`; sin promo, al revés. El tope de personas y
 * que `times` sea justo el de la promo los valida la base.
 */
export const bookingSchema = bookingFields
  .extend({
    promoId: z.unknown(),
    activityId: z.unknown(),
    startTime: z.string(),
    times: z.array(z.object({ activityId: z.unknown(), startTime: z.string() })).default([]),
    hasCommission: z.boolean().default(false),
    /** Se valida solo si hay comisión: un valor viejo en el campo oculto no traba el guardado. */
    promoterId: z.union([z.string(), z.number()]).default(""),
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
  })
  // Los errores de la rama, aparte y con `when`: así salen junto con los del titular aunque esos fallen.
  .superRefine(
    (v, ctx) => {
      const branch = hasPromo(v) ? promoBooking.safeParse(v) : plainBooking.safeParse(v);
      if (!branch.success) {
        for (const issue of branch.error.issues) ctx.addIssue({ code: "custom", path: issue.path, message: issue.message });
      }
      if (v.hasCommission && !selectedId("").safeParse(v.promoterId).success) {
        ctx.addIssue({ code: "custom", path: ["promoterId"], message: NO_PROMOTER });
      }
    },
    { when: (payload) => typeof payload.value === "object" && payload.value !== null },
  )
  // Lo de la rama pisa lo que el formulario mandó de más; el modelo lee solo los campos de su variante.
  .transform((v) => ({
    ...v,
    ...(hasPromo(v) ? promoBooking.parse(v) : plainBooking.parse(v)),
    promoterId: v.hasCommission ? Number(v.promoterId) : null,
  }));

/** Con `null` en la action se quita la comisión: este esquema es solo para poner o cambiar. */
export const bookingCommissionSchema = z.object({ promoterId: selectedId(NO_PROMOTER) });

/** El motivo de cancelar es opcional (T12). */
export const cancelBookingSchema = z.object({
  reason: optionalText(300),
  /** Una reserva de promo: cancelar todas las del pack juntas. */
  wholePack: z.boolean().default(false),
});

export type BookingInput = z.input<typeof bookingSchema>;
type BookingOutput = z.output<typeof bookingSchema>;
/** Lo que llega a la base: sin promo (una actividad y hora) o con promo (una hora por actividad del pack). */
export type PlainBookingData = Extract<BookingOutput, { promoId: null }>;
export type PromoBookingData = Extract<BookingOutput, { promoId: number }>;
export type BookingCommissionInput = z.input<typeof bookingCommissionSchema>;
export type CancelBookingInput = z.input<typeof cancelBookingSchema>;
