// Campos que se repiten entre formularios. Un mensaje por regla, que dice cómo arreglarlo.
// Sin server-only: estos esquemas corren igual en el navegador y en el servidor.
import { z } from "zod";
import { isCalendarDate, todayInArgentina } from "@/lib/dates";
import { parseMoneyCents } from "@/lib/money";

export const requiredText = (empty: string, max = 120) =>
  z
    .string()
    .trim()
    .min(1, empty)
    .max(max, `Usá ${max} caracteres o menos.`);

export const optionalText = (max = 500) =>
  z
    .string()
    .trim()
    .max(max, `Usá ${max} caracteres o menos.`)
    .transform((v) => v || null);

/** Guarda solo los dígitos (y el + inicial): "261 555-0101" → "2615550101". */
export const phone = z
  .string()
  .trim()
  .min(1, "Ingresá un teléfono con código de área, solo números.")
  .transform((v) => v.replace(/[\s\-()]/g, ""))
  .pipe(z.string().regex(/^\+?[0-9]{8,15}$/, "Ingresá un teléfono con código de área, solo números."));

/** Alias (6 a 20 de a-z 0-9 . -) o CBU/CVU (22 dígitos): mismo formato que el CHECK de la base. */
export const payoutAccount = z
  .string()
  .toLowerCase()
  .transform((v) => v.replace(/\s/g, ""))
  .pipe(
    z
      .string()
      // abort: vacío da un solo mensaje, no también el del formato.
      .min(1, { error: "Ingresá el alias o el CBU para poder transferirle.", abort: true })
      .regex(
        /^([a-z0-9.-]{6,20}|[0-9]{22})$/,
        "Revisá el dato: el alias tiene de 6 a 20 letras, números, puntos o guiones; el CBU o CVU, 22 números.",
      ),
  );

export const email = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Ingresá el mail.")
  .pipe(z.email("Revisá el mail: tiene que ser como nombre@ejemplo.com."));

export const optionalEmail = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.union([z.literal(""), z.email("Revisá el mail: tiene que ser como nombre@ejemplo.com, o dejalo vacío.")]))
  .transform((v) => v || null);

/** Texto de plata ("12.500" o "12.500,50") → centavos. */
export const money = (empty: string) =>
  z
    .string()
    .trim()
    .min(1, empty)
    .transform((v, ctx) => {
      const cents = parseMoneyCents(v);
      if (cents === null) {
        ctx.addIssue({ code: "custom", message: "Escribí solo el número, por ejemplo 12.500 o 12.500,50." });
        return z.NEVER;
      }
      return cents;
    });

export const positiveMoney = (empty: string) =>
  money(empty).pipe(z.number().int().positive("El monto tiene que ser mayor a cero."));

/** Número entero desde un input (llega como texto). */
export const wholeNumber = (message: string, min = 1) =>
  z.coerce.number(message).int(message).min(min, message);

/** Id elegido en un select. */
export const selectedId = (message: string) => z.coerce.number(message).int(message).positive(message);

export const calendarDate = (empty: string) =>
  z
    .string()
    .min(1, empty)
    .refine(isCalendarDate, "Elegí una fecha válida del calendario.")
    // Un año mal tipeado (0026, 2062) daría una fecha que nadie ve en el día ni en el calendario.
    .refine((d) => Math.abs(Number(d.slice(0, 4)) - Number(todayInArgentina().slice(0, 4))) <= 2, "Revisá el año de la fecha.");

export const pastOrTodayDate = (empty: string, future: string) =>
  calendarDate(empty).refine((d) => d <= todayInArgentina(), future);

export const clockTime = z
  .string()
  .min(1, "Elegí la hora.")
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Escribí la hora como 14:30.");

export const reason = requiredText("Contá el motivo en pocas palabras: queda guardado.", 300);
