import { z } from "zod";
import { optionalText, pastOrTodayDate, positiveMoney, reason } from "./fields.schema";

export const RECEIPT_MAX_BYTES = 3 * 1024 * 1024;
export const RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const;

export const PAYMENT_METHOD_LABELS = { transfer: "Transferencia", cash: "Efectivo", card: "Tarjeta" } as const;

export const paymentSchema = z
  .object({
    paidOn: pastOrTodayDate("Elegí el día del pago.", "La fecha del pago no puede ser posterior a hoy."),
    method: z.enum(["transfer", "cash", "card"], "Elegí cómo pagó."),
    /** "" cuando no se elige ninguna. */
    accountId: z.coerce.number("Elegí la cuenta de la lista.").int("Elegí la cuenta de la lista.").nonnegative("Elegí la cuenta de la lista."),
    covered: positiveMoney("Ingresá cuánto cubre este pago."),
    hasDiscount: z.boolean(),
    discountPercent: z.coerce.number("Escribí el descuento como un número de 1 a 100.").int("El descuento es un número entero, sin coma."),
    receipt: z
      .instanceof(File)
      .refine((f) => f.size <= RECEIPT_MAX_BYTES, "El comprobante pesa más de 3 MB. Mandá una foto más liviana o un PDF.")
      .refine(
        (f) => (RECEIPT_TYPES as readonly string[]).includes(f.type),
        "El comprobante tiene que ser una foto (JPG, PNG o WEBP) o un PDF.",
      )
      .nullable(),
    notes: optionalText(),
  })
  .superRefine((v, ctx) => {
    if (v.method === "transfer" && !v.accountId) {
      ctx.addIssue({ code: "custom", path: ["accountId"], message: "Elegí la cuenta a la que llegó la transferencia." });
    }
    if (v.hasDiscount && (v.discountPercent < 1 || v.discountPercent > 100)) {
      ctx.addIssue({ code: "custom", path: ["discountPercent"], message: "El descuento va de 1 a 100 por ciento." });
    }
  })
  .transform((v) => ({
    ...v,
    accountId: v.method === "transfer" ? v.accountId : null,
    discountPercent: v.hasDiscount ? v.discountPercent : 0,
  }));

export const voidPaymentSchema = z.object({ reason });

export type PaymentInput = z.input<typeof paymentSchema>;
export type VoidPaymentInput = z.input<typeof voidPaymentSchema>;
