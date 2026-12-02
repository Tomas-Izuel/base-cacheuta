import { formatDayMonth } from "./dates";

/** Lo que el marco del panel necesita de una temporada: nombre, fechas y las horas de salida de su plantilla. */
export type SeasonRange = { name: string; startsOn: string; endsOn: string; times: string[] };

/** Temporadas que tocan algún día entre `from` y `to` (inclusive, "YYYY-MM-DD"; sin `to`, ese único día). */
export const seasonsBetween = (seasons: SeasonRange[], from: string, to = from) =>
  seasons.filter((s) => s.startsOn <= to && s.endsOn >= from);

/** Temporadas que tocan el mes "YYYY-MM" (el "-31" alcanza: se compara como texto y ninguna fecha del mes lo pasa). */
export const seasonsInMonth = (seasons: SeasonRange[], month: string) => seasonsBetween(seasons, `${month}-01`, `${month}-31`);

/** La temporada de ese día (la primera, si se superponen). */
export const seasonOf = (seasons: SeasonRange[] | null, date: string) => seasonsBetween(seasons ?? [], date)[0]?.name;

const list = new Intl.ListFormat("es", { type: "conjunction" });

/** "Temporada: Verano 2026-27". El nombre va tal cual lo cargaron (adivinarle la gramática falla con "Semana Santa"). */
export const seasonTitle = (name: string) => (/^temporada/i.test(name) ? name : `Temporada: ${name}`);

/** Una temporada se titula sola; si se superponen varias, se listan por nombre. */
export const seasonsLabel = (seasons: SeasonRange[]) =>
  seasons.length === 1 ? seasonTitle(seasons[0].name) : `Temporadas: ${list.format(seasons.map((s) => s.name))}`;

/** "Del 1 de diciembre al 31 de marzo · salidas a las 12:00, 14:30 y 17:00" */
export function seasonDetail({ startsOn, endsOn, times }: SeasonRange) {
  const range = `Del ${formatDayMonth(startsOn)} al ${formatDayMonth(endsOn)}`;
  return times.length ? `${range} · salidas a las ${list.format(times)}` : range;
}
