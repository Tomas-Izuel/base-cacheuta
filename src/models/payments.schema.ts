import { z } from "zod";
import { discountCents, parseMoneyCents, parseWholePercent } from "@/lib/money";
import { optionalText, pastOrTodayDate, positiveMoney, reason, selectedId } from "./fields.schema";

export const RECEIPT_MAX_BYTES = 3 * 1024 * 1024;
export const RECEIPT_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const;

export const PAYMENT_METHOD_LABELS = { transfer: "Transferencia", cash: "Efectivo", card: "Tarjeta" } as const;

export const DISCOUNT_MODES = ["percent", "amount", "final"] as const;

const MONEY_MESSAGE = "Escribí solo el número, por ejemplo 5.000.";

/**
 * El descuento en centavos a partir del modo y el valor que escribió la oficina, o el mensaje de lo que
 * está mal. Es la única cuenta: la vista previa y el servidor usan esto, y la base solo valida el rango.
 */
export function resolveDiscount(mode: string, text: string, covered: number): { cents: number } | { error: string } {
  const value = String(text).trim();
  if (mode === "percent") {
    const percent = parseWholePercent(value);
    return percent !== null
      ? { cents: discountCents(covered, percent) }
      : { error: "Escribí el descuento como un número entero de 1 a 100, sin coma." };
  }
  const cents = parseMoneyCents(value);
  if (cents === null) return { error: MONEY_MESSAGE };
  if (mode === "amount") {
    if (cents <= 0) return { error: "El descuento tiene que ser mayor a cero." };
    if (cents > covered) return { error: "El descuento no puede ser mayor que lo que cubre este pago." };
    return { cents };
  }
  return cents < covered
    ? { cents: covered - cents }
    : { error: "El valor final tiene que ser menor que lo que cubre este pago. Si no hay descuento, quitalo." };
}

export const paymentSchema = z
  .object({
    paidOn: pastOrTodayDate("Elegí el día del pago.", "La fecha del pago no puede ser posterior a hoy."),
    method: z.enum(["transfer", "cash", "card"], "Elegí cómo pagó."),
    /** "" cuando no se elige ninguna. */
    accountId: z.coerce.number("Elegí la cuenta de la lista.").int("Elegí la cuenta de la lista.").nonnegative("Elegí la cuenta de la lista."),
    covered: positiveMoney("Ingresá cuánto cubre este pago."),
    hasDiscount: z.boolean(),
    /** `percent`, `amount` o `final`. Estos dos campos se validan solo si hay descuento: un valor viejo en un campo oculto no traba el guardado. */
    discountMode: z.string(),
    discountValue: z.string(),
    hasCommission: z.boolean(),
    /** Se valida solo si hay comisión. */
    promoterId: z.union([z.string(), z.number()]),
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
    if (v.hasDiscount) {
      if (!(DISCOUNT_MODES as readonly string[]).includes(v.discountMode)) {
        ctx.addIssue({ code: "custom", path: ["discountMode"], message: "Elegí cómo querés cargar el descuento." });
      } else if (typeof v.covered === "number") {
        // Si el monto cubierto no es válido ya tiene su error; el descuento se revisa cuando lo sea.
        const result = resolveDiscount(v.discountMode, v.discountValue, v.covered);
        if ("error" in result) ctx.addIssue({ code: "custom", path: ["discountValue"], message: result.error });
      }
    }
    if (v.hasCommission && !selectedId("").safeParse(v.promoterId).success) {
      ctx.addIssue({ code: "custom", path: ["promoterId"], message: "Elegí el folletero de la lista." });
    }
  })
  .transform(({ discountMode, discountValue, hasCommission, promoterId, ...v }) => {
    const discount = v.hasDiscount ? resolveDiscount(discountMode, discountValue, v.covered) : null;
    return {
      ...v,
      // Efectivo no tiene cuenta; con tarjeta es opcional (0 = ninguna).
      accountId: v.method === "cash" ? null : v.accountId || null,
      discountCents: discount && "cents" in discount ? discount.cents : 0,
      promoterId: hasCommission ? Number(promoterId) : null,
    };
  });

export const voidPaymentSchema = z.object({ reason });

export type PaymentInput = z.input<typeof paymentSchema>;
export type VoidPaymentInput = z.input<typeof voidPaymentSchema>;
