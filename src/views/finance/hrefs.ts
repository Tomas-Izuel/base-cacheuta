import type { Period } from "@/models/types";

/** Dirección de una pantalla de Balance con su período y filtros; lo vacío no viaja. El 0 sí (0 = gastos generales). */
export function balanceHref(path: string, period: Period, extra: Record<string, string | number | null | undefined> = {}) {
  const query = new URLSearchParams({ desde: period.from, hasta: period.to });
  for (const [key, value] of Object.entries(extra)) {
    if (value !== null && value !== undefined && value !== "") query.set(key, String(value));
  }
  return `${path}?${query}`;
}
