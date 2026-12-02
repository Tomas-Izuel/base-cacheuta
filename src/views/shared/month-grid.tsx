import { Fragment, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { monthGrid } from "@/lib/calendar-grid";
import { addMonths, formatMonth } from "@/lib/dates";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const arrow =
  "flex size-11 items-center justify-center rounded-full bg-white text-foreground shadow-[0_1px_2px_rgb(31_35_40/0.12)] hover:bg-chrome disabled:opacity-40 disabled:hover:bg-white";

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
        {monthGrid(month).map((date) => {
          const disabled = isDisabled?.(date);
          const circle = (
            <span
              className={cn(
                "relative flex size-9 items-center justify-center rounded-full text-base tabular-nums",
                disabled ? "opacity-40" : "group-hover:bg-sidebar-accent",
                date.slice(0, 7) !== month && "text-muted-foreground",
                date === today && "font-bold ring-1 ring-ink",
                date === selected && "bg-ink font-bold text-white ring-0 group-hover:bg-ink",
              )}
            >
              {Number(date.slice(8))}
              {badge?.(date)}
            </span>
          );
          return <Fragment key={date}>{renderDay(date, circle, cn("group flex h-10 items-center justify-center", cellClassName))}</Fragment>;
        })}
      </div>
    </>
  );
}
