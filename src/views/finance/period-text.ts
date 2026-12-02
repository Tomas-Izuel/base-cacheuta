import { formatDayMonth } from "@/lib/dates";
import type { FinanceBucket, Period } from "@/models/types";

/** "Del 1 al 30 de noviembre de 2026": el año aparece una vez, o en cada punta si el período cruza de año. */
export function periodText({ from, to }: Period) {
  const [yearFrom, yearTo] = [from.slice(0, 4), to.slice(0, 4)];
  if (from === to) return `El ${formatDayMonth(from)} de ${yearFrom}`;
  if (yearFrom !== yearTo) return `Del ${formatDayMonth(from)} de ${yearFrom} al ${formatDayMonth(to)} de ${yearTo}`;
  if (from.slice(0, 7) === to.slice(0, 7)) return `Del ${Number(from.slice(8))} al ${formatDayMonth(to)} de ${yearTo}`;
  return `Del ${formatDayMonth(from)} al ${formatDayMonth(to)} de ${yearTo}`;
}

/** "del 1 al 2 de noviembre" (o "el 1 de noviembre"): para nombrar un período dentro de una frase, sin el año. */
export function periodShort({ from, to }: Period) {
  if (from === to) return `el ${formatDayMonth(from)}`;
  if (from.slice(0, 7) === to.slice(0, 7)) return `del ${Number(from.slice(8))} al ${formatDayMonth(to)}`;
  return `del ${formatDayMonth(from)} al ${formatDayMonth(to)}`;
}

// Los tramos son días, semanas (arrancan el lunes) o meses según el largo del período.
export const bucketTick = (start: string, bucket: FinanceBucket) =>
  new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", ...(bucket === "month" ? { month: "short", year: "2-digit" } : { day: "numeric", month: "short" }) })
    .format(new Date(`${start}T12:00:00Z`))
    .replace(".", "");
export const bucketLabel = (start: string, bucket: FinanceBucket) => {
  const text = new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", ...(bucket === "month" ? { month: "long", year: "numeric" } : { day: "numeric", month: "long" }) }).format(
    new Date(`${start}T12:00:00Z`),
  );
  return bucket === "week" ? `Semana del ${text}` : text;
};
