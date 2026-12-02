import { formatDayMonth } from "@/lib/dates";
import type { Period } from "@/models/types";

/** "Del 1 al 30 de noviembre de 2026": el año aparece una vez, o en cada punta si el período cruza de año. */
export function periodText({ from, to }: Period) {
  const [yearFrom, yearTo] = [from.slice(0, 4), to.slice(0, 4)];
  if (from === to) return `El ${formatDayMonth(from)} de ${yearFrom}`;
  if (yearFrom !== yearTo) return `Del ${formatDayMonth(from)} de ${yearFrom} al ${formatDayMonth(to)} de ${yearTo}`;
  if (from.slice(0, 7) === to.slice(0, 7)) return `Del ${Number(from.slice(8))} al ${formatDayMonth(to)} de ${yearTo}`;
  return `Del ${formatDayMonth(from)} al ${formatDayMonth(to)} de ${yearTo}`;
}
