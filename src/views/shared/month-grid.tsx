import { Fragment, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { monthGrid } from "@/lib/calendar-grid";
import { addDays, addMonths, formatMonth } from "@/lib/dates";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const arrow =
  "flex size-11 items-center justify-center rounded-full bg-white text-foreground shadow-[0_1px_2px_rgb(31_35_40/0.12)] hover:bg-chrome disabled:opacity-40 disabled:hover:bg-white";

/**
 * Clase de la banda de un rango de días (temporada), dibujada en la celda de cada día como en un selector de fechas:
 * los días seguidos se unen, y se redondea el primero y el último del rango y los bordes de la semana (`col` 0 y 6).
 */
export function bandClass(date: string, col: number, inBand: (date: string) => boolean) {
  if (!inBand(date)) return "";
  return cn("bg-season", (col === 0 || !inBand(addDays(date, -1))) && "rounded-l-full", (col === 6 || !inBand(addDays(date, 1))) && "rounded-r-full");
}

/** El punto de un feriado, bajo el número del día. Toma el color del texto: rojo, o blanco sobre el círculo del elegido. */
export const HolidayDot = () => <span aria-hidden className="absolute bottom-1 left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-current" />;

/**
 * Mes en grilla, lunes primero, con flechas. Lo comparten el calendario del marco y el selector de día.
 * Cada día lo envuelve quien llama (enlace o botón): recibe el círculo ya dibujado y la clase de su celda.
 */
export function MonthGrid({
  month,
  onMonthChange,
  selected,
  today,
  isDisabled,
  prevDisabled,
  nextDisabled,
  badge,
  inSeason,
  isHoliday,
  cellClassName,
  renderDay,
}: {
  month: string;
  onMonthChange: (month: string) => void;
  selected?: string;
  today: string;
  isDisabled?: (date: string) => boolean;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
  badge?: (date: string) => ReactNode;
  /** Días de temporada: llevan la banda de fondo. Opcional; el selector de día todavía no la usa. */
  inSeason?: (date: string) => boolean;
  /** Feriados: número en rojo con un punto. Opcional; el selector de día no lo usa (el plan lo deja afuera por ahora). */
  isHoliday?: (date: string) => boolean;
  cellClassName?: string;
  renderDay: (date: string, circle: ReactNode, className: string) => ReactNode;
}) {
  return (
    <>
      <div className="flex items-center justify-between gap-2 rounded-2xl bg-sidebar-accent p-1 pl-4">
        <h2 className="text-base font-semibold first-letter:uppercase" aria-live="polite">
          {formatMonth(month)}
        </h2>
        <div className="flex gap-1">
          <button type="button" className={arrow} aria-label="Mes anterior" disabled={prevDisabled} onClick={() => onMonthChange(addMonths(month, -1))}>
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <button type="button" className={arrow} aria-label="Mes siguiente" disabled={nextDisabled} onClick={() => onMonthChange(addMonths(month, 1))}>
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-7 text-center text-base text-muted-foreground" aria-hidden>
        {WEEKDAYS.map((d) => (
          <span key={d} className="py-1 uppercase">
            {d[0]}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7">
        {monthGrid(month).map((date, i) => {
          const disabled = isDisabled?.(date);
          const circle = (
            <span
              className={cn(
                "relative flex size-9 items-center justify-center rounded-full text-base tabular-nums",
                disabled ? "opacity-40" : "group-hover:bg-sidebar-accent",
                date.slice(0, 7) !== month && "text-muted-foreground",
                isHoliday?.(date) && "text-danger",
                date === today && "font-bold ring-1 ring-ink",
                date === selected && "bg-ink font-bold text-white ring-0 group-hover:bg-ink",
              )}
            >
              {Number(date.slice(8))}
              {isHoliday?.(date) && <HolidayDot />}
              {badge?.(date)}
            </span>
          );
          return <Fragment key={date}>{renderDay(date, circle, cn("group flex h-11 items-center justify-center", inSeason && bandClass(date, i % 7, inSeason), cellClassName))}</Fragment>;
        })}
      </div>
    </>
  );
}
