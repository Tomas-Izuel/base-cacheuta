import { addDays, addMonths } from "./dates";

const mondayIndex = (date: string) => (new Date(`${date}T12:00:00Z`).getUTCDay() + 6) % 7;

/** Los 7 días (lunes a domingo) de la semana que contiene a `date`. */
export function weekDates(date: string): string[] {
  const monday = addDays(date, -mondayIndex(date));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

/** Semanas completas, lunes a domingo, que cubren el mes "YYYY-MM": incluye los días sueltos de los meses vecinos. */
export function monthGrid(month: string): string[] {
  const first = `${month}-01`;
  const days = Number(addDays(`${addMonths(month, 1)}-01`, -1).slice(8));
  const weeks = Math.ceil((mondayIndex(first) + days) / 7);
  const monday = addDays(first, -mondayIndex(first));
  return Array.from({ length: weeks * 7 }, (_, i) => addDays(monday, i));
}
