import { z } from "zod";
import { parseMoneyCents, parseWholePercent } from "@/lib/money";
import { payoutAccount, phone, requiredText } from "./fields.schema";

export const COMMISSION_MODE_LABELS = { fixed: "Monto fijo por reserva", percent: "Porcentaje de la actividad" } as const;

/** Folletero: persona fija que cobra una comisión por reserva traída. Una regla fija por persona. */
export const promoterSchema = z
  .object({
    fullName: requiredText("Ingresá el nombre y apellido del folletero."),
    phone,
    payoutAccount,
    commissionMode: z.enum(["fixed", "percent"], "Elegí cómo cobra: un monto fijo por reserva o un porcentaje."),
    /** Texto del campo: pesos si es monto fijo, número entero de 1 a 100 si es porcentaje. */
    commissionValue: z.string().trim(),
  })
  .transform((v, ctx) => {
    const issue = (message: string) => {
      ctx.addIssue({ code: "custom", path: ["commissionValue"], message });
      return z.NEVER;
    };
    if (v.commissionMode === "percent") {
      const percent = parseWholePercent(v.commissionValue);
      if (percent === null) return issue("Escribí la comisión como un número entero de 1 a 100, sin coma.");
      return { ...v, commissionValue: percent };
    }
    const cents = parseMoneyCents(v.commissionValue);
    if (cents === null) return issue("Escribí solo el número, por ejemplo 5.000.");
    if (cents <= 0) return issue("La comisión tiene que ser mayor a cero.");
    return { ...v, commissionValue: cents };
  });

export type PromoterInput = z.input<typeof promoterSchema>;
