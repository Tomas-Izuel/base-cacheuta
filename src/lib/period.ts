// Período de Balance: `desde` / `hasta` de la dirección, normalizado, y los atajos. Puro, sin datos.
import type { Period } from "@/models/types";
import { weekDates } from "./calendar-grid";
import { addDays, addMonths, isCalendarDate, todayInArgentina } from "./dates";
import { seasonTitle, type SeasonRange } from "./seasons";

/** Lo mismo que acepta la base (`invalid_range`): un rango más largo se descarta antes de llegar a ella. */
const MAX_PERIOD_DAYS = 731;

export type PeriodPreset = { label: string; from: string; to: string };

const daysBetween = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);

/** Fechas crudas de la dirección → período. Algo mal escrito no es un error: se muestra el mes en curso. */
export function resolvePeriod(from?: string, to?: string): Period {
  if (from && to && isCalendarDate(from) && isCalendarDate(to) && from <= to && daysBetween(from, to) <= MAX_PERIOD_DAYS) {
    return { from, to };
  }
  const today = todayInArgentina();
  return { from: `${today.slice(0, 7)}-01`, to: today };
}

/** Las cuatro ventanas de la tarjeta de Hoy, todas hasta `today`: el mes en curso, los mismos días del mes anterior
 * (con tope en su último día: el 31 de marzo compara contra febrero entero), 30 días y 12 semanas desde su lunes.
 * Los cortes 31 / 183 días de `finance_summary` dan 30 tramos de día y 12 de semana. */
export function todayWindows(today: string) {
  const month = today.slice(0, 7);
  const previous = addMonths(month, -1);
  const lastOfPrevious = addDays(`${month}-01`, -1);
  const sameDay = `${previous}-${today.slice(8)}`;
  return {
    month: { from: `${month}-01`, to: today },
    previousMonth: { from: `${previous}-01`, to: sameDay < lastOfPrevious ? sameDay : lastOfPrevious },
    byDay: { from: addDays(today, -29), to: today },
    byWeek: { from: addDays(weekDates(today)[0], -77), to: today },
  } satisfies Record<string, Period>;
}

/** Este mes, mes pasado, la temporada en curso (o la última terminada) y este año. Los períodos en curso llegan hasta hoy. */
export function periodPresets(seasons: Pick<SeasonRange, "name" | "startsOn" | "endsOn">[], today = todayInArgentina()): PeriodPreset[] {
  const month = today.slice(0, 7);
  const presets: PeriodPreset[] = [
    { label: "Este mes", from: `${month}-01`, to: today },
    { label: "Mes pasado", from: `${addMonths(month, -1)}-01`, to: addDays(`${month}-01`, -1) },
  ];

  const current = seasons.find((s) => s.startsOn <= today && today <= s.endsOn);
  const season = current ?? seasons.filter((s) => s.endsOn < today).sort((a, b) => b.endsOn.localeCompare(a.endsOn))[0];
  if (season) presets.push({ label: seasonTitle(season.name), from: season.startsOn, to: current ? today : season.endsOn });

  presets.push({ label: "Este año", from: `${today.slice(0, 4)}-01-01`, to: today });
  return presets;
}
