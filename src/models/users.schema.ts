import { z } from "zod";
import { email, phone, requiredText, selectedId } from "./fields.schema";

export const ROLE_LABELS = {
  admin: "Administración",
  guide_lead: "Jefe de guías",
  guide: "Guía",
} as const;

const person = { fullName: requiredText("Ingresá el nombre y apellido."), email };

const GUIDE_MODE_MESSAGE = "Elegí si ya está en la lista de guías o si hay que crearlo.";
const LEAD_MODE_MESSAGE = "Elegí si ya está en la lista de guías, si hay que crearlo o si no hace bajadas.";
const existingGuide = z.object({ mode: z.literal("existing"), guideId: selectedId("Elegí el guía de la lista.") });
const newGuide = z.object({ mode: z.literal("new"), phone });

// Un `guide` suelto en el rol Administración no pasa por acá: la rama `admin` lo descarta.
// Guía exige vínculo; Jefe de guías puede no hacer bajadas ("none").
export const createUserSchema = z.discriminatedUnion(
  "role",
  [
    z.object({ ...person, role: z.literal("admin") }),
    z.object({
      ...person,
      role: z.literal("guide_lead"),
      guide: z.discriminatedUnion("mode", [existingGuide, newGuide, z.object({ mode: z.literal("none") })], LEAD_MODE_MESSAGE),
    }),
    z.object({
      ...person,
      role: z.literal("guide"),
      guide: z.discriminatedUnion("mode", [existingGuide, newGuide], GUIDE_MODE_MESSAGE),
    }),
  ],
  "Elegí qué rol tiene la persona.",
);

export type CreateUserInput = z.input<typeof createUserSchema>;
/** Vínculo con un guía ya validado; los roles sin vínculo (admin) no lo traen. */
export type GuideLink = Extract<z.output<typeof createUserSchema>, { guide: unknown }>["guide"];
