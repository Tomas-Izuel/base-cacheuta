// Egresos: formulario de carga y anulación. Sin server-only: lo importa el formulario del navegador.
import { z } from "zod";
import type { ExpenseCategory } from "./types";
import { optionalText, pastOrTodayDate, positiveMoney, reason } from "./fields.schema";

export const EXPENSE_CATEGORIES = ["sueldos", "comisiones", "termas", "comida", "alquiler", "transporte", "nafta", "servicios", "otros"] as const satisfies readonly ExpenseCategory[];

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  sueldos: "Sueldos",
  comisiones: "Comisiones",
  termas: "Termas",
  comida: "Comida",
  alquiler: "Alquiler",
  transporte: "Transporte",
  nafta: "Nafta",
  servicios: "Servicios",
  otros: "Otros",
};

const ACTIVITY_MESSAGE = "Elegí la actividad de la lista.";

export const expenseSchema = z
  .object({
    spentOn: pastOrTodayDate("Elegí el día del gasto.", "La fecha del gasto no puede ser posterior a hoy."),
    category: z.enum(EXPENSE_CATEGORIES, "Elegí la categoría del gasto."),
    amount: positiveMoney("Ingresá el monto del gasto."),
    detail: optionalText(300),
    /** "" o 0 = gasto general, sin actividad. */
    activityId: z.coerce.number(ACTIVITY_MESSAGE).int(ACTIVITY_MESSAGE).nonnegative(ACTIVITY_MESSAGE),
  })
  .superRefine((v, ctx) => {
    if (v.category === "otros" && !v.detail) {
      ctx.addIssue({ code: "custom", path: ["detail"], message: "Contá en pocas palabras qué fue: con «Otros» hace falta el detalle." });
    }
  })
  .transform((v) => ({ ...v, activityId: v.activityId || null }));

export const voidExpenseSchema = z.object({ reason });

export type ExpenseInput = z.input<typeof expenseSchema>;
export type VoidExpenseInput = z.input<typeof voidExpenseSchema>;
