// Feriados nacionales desde ArgentinaDatos (API pública, sin clave). Solo la llama la tarea mensual
// de importación: dibujar el calendario nunca sale a internet. Es el único borde de
// confianza de esta feature, así que la respuesta se valida entera. No se manda nada propio en el pedido.
import "server-only";
import { z } from "zod";
import { isCalendarDate } from "@/lib/dates";
import { DomainError } from "@/lib/errors";

const TIMEOUT_MS = 8000;

export interface HolidaySource {
  /** Feriados del año, uno por fecha. Lanza DomainError (`holidays_not_published` o `holidays_unavailable`). */
  fetchYear(year: number): Promise<{ date: string; name: string }[]>;
}

export const holidaySource: HolidaySource = {
  async fetchYear(year) {
    let res: Response;
    try {
      res = await fetch(`https://api.argentinadatos.com/v1/feriados/${year}`, {
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
      });
    } catch {
      throw new DomainError("holidays_unavailable"); // timeout o red caída
    }
    if (res.status === 404) throw new DomainError("holidays_not_published");
    if (!res.ok) throw new DomainError("holidays_unavailable");

    // `tipo` se ignora a propósito: si agregan un tipo nuevo no se rompe.
    const rowSchema = z.object({
      fecha: z.string().refine((d) => isCalendarDate(d) && d.startsWith(`${year}-`)),
      nombre: z.string().trim().min(1).max(120),
    });
    let rows: z.infer<typeof rowSchema>[];
    try {
      rows = z.array(rowSchema).min(1).max(100).parse(await res.json());
    } catch {
      throw new DomainError("holidays_unavailable"); // JSON roto o forma inesperada
    }

    // Una fila por fecha: si hubiera dos, queda la primera.
    const byDate = new Map<string, string>();
    for (const r of rows) if (!byDate.has(r.fecha)) byDate.set(r.fecha, r.nombre);
    return [...byDate].map(([date, name]) => ({ date, name }));
  },
};
