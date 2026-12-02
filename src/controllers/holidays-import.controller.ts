// Tarea mensual de feriados (vercel.json → schedules.holidays-import): trae el año en curso y el que viene.
// Sin usuario: la corre el planificador de Vercel. Es idempotente porque la RPC no toca lo editado, oculto
// ni cargado a mano. Loguea solo año y conteos.
import "server-only";
import { todayInArgentina } from "@/lib/dates";
import { DomainError } from "@/lib/errors";
import * as settings from "@/models/settings.model";
import { holidaySource } from "@/services/holidays/argentina-datos";

export async function runHolidaysImport(): Promise<void> {
  const current = Number(todayInArgentina().slice(0, 4));
  let failure: unknown;

  for (const year of [current, current + 1]) {
    try {
      const { added, removed } = await settings.importHolidays(year, await holidaySource.fetchYear(year));
      console.log("[holidays-import]", { year, added, removed });
    } catch (err) {
      // El año que viene suele no estar publicado hasta fin de año: es normal, se saltea.
      if (year > current && err instanceof DomainError && err.code === "holidays_not_published") {
        console.log("[holidays-import]", { year, skipped: "not_published" });
        continue;
      }
      const e = err as { name?: string; code?: string };
      console.error("[holidays-import]", { year, name: e?.name, code: e?.code });
      failure ??= err; // que un año roto no impida probar el otro; se relanza al final
    }
  }

  if (failure) throw failure; // la corrida queda como fallida en el historial de Vercel
}
