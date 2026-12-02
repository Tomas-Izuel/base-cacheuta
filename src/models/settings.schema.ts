import { z } from "zod";
import { todayInArgentina } from "@/lib/dates";
import { calendarDate, clockTime, money, requiredText, selectedId, wholeNumber } from "./fields.schema";

export const activitySchema = z.object({
  name: requiredText("Ingresá el nombre de la actividad.", 60),
  price: money("Ingresá el precio por persona. Si no se cobra, poné 0."),
  capacity: wholeNumber("Ingresá el cupo: cuántas personas entran por salida, de 1 en adelante.").max(999, "El cupo no puede pasar de 999 personas por salida."),
  guideRate: money("Ingresá lo que se le paga al guía por bajada. Si todavía no lo sabés, poné 0."),
});

export const extraSchema = z.object({
  name: requiredText("Ingresá el nombre del adicional.", 60),
  price: money("Ingresá el precio por persona. Si no se cobra, poné 0."),
});

export const seasonSchema = z
  .object({
    name: requiredText("Ingresá un nombre para la temporada, por ejemplo Verano 2027.", 60),
    startsOn: calendarDate("Elegí el día en que empieza."),
    endsOn: calendarDate("Elegí el día en que termina."),
  })
  .refine((v) => v.endsOn >= v.startsOn, {
    path: ["endsOn"],
    message: "El fin no puede ser anterior al inicio.",
  });

export const holidaySchema = z.object({
  date: calendarDate("Elegí el día del feriado."),
  name: requiredText("Ingresá el nombre del feriado, por ejemplo Carnaval.", 120),
});

/** Año que se mira en Ajustes → Feriados: el actual en Argentina ±2, el mismo margen que `calendarDate`. Acepta número o texto (?anio=). */
export const holidayYearSchema = z.coerce.number().superRefine((year, ctx) => {
    const current = Number(todayInArgentina().slice(0, 4));
    if (!Number.isInteger(year) || Math.abs(year - current) > 2) {
      ctx.addIssue({ code: "custom", message: `Elegí un año entre ${current - 2} y ${current + 2}.` });
    }
  });

export const scheduleSlotSchema = z.object({
  seasonId: selectedId("Elegí la temporada."),
  activityId: selectedId("Elegí la actividad."),
  startTime: clockTime,
});

export const accountSchema = z
  .object({
    label: requiredText("Ingresá un nombre para reconocer la cuenta, por ejemplo Banco Nación.", 60),
    holderName: requiredText("Ingresá el titular de la cuenta."),
    alias: z
      .string()
      .trim()
      .toLowerCase()
      .refine((v) => v === "" || /^[a-z0-9.-]{6,20}$/.test(v), "El alias tiene de 6 a 20 letras, números, puntos o guiones.")
      .transform((v) => v || null),
    cbu: z
      .string()
      .transform((v) => v.replace(/\s/g, ""))
      .refine((v) => v === "" || /^\d{22}$/.test(v), "El CBU o CVU tiene 22 números.")
      .transform((v) => v || null),
  })
  .refine((v) => v.alias || v.cbu, { path: ["alias"], message: "Cargá el alias, el CBU o los dos." });

export type ActivityInput = z.input<typeof activitySchema>;
export type ExtraInput = z.input<typeof extraSchema>;
export type SeasonInput = z.input<typeof seasonSchema>;
export type HolidayInput = z.input<typeof holidaySchema>;
export type ScheduleSlotInput = z.input<typeof scheduleSlotSchema>;
export type AccountInput = z.input<typeof accountSchema>;
