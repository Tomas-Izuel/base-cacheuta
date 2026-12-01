import { z } from "zod";
import { email, requiredText } from "./fields.schema";

export const ROLE_LABELS = {
  admin: "Administración",
  guide_lead: "Jefe de guías",
  guide: "Guía",
} as const;

export const createUserSchema = z.object({
  fullName: requiredText("Ingresá el nombre y apellido."),
  email,
  role: z.enum(["admin", "guide_lead", "guide"], "Elegí qué rol tiene la persona."),
});

export type CreateUserInput = z.input<typeof createUserSchema>;
