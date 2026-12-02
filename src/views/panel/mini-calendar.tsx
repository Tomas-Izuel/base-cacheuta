"use client";

import Link from "next/link";
import { monthGrid } from "@/lib/calendar-grid";
import { todayInArgentina } from "@/lib/dates";
import { seasonOf, seasonsBetween, seasonsLabel } from "@/lib/seasons";
import { HolidayDot, MonthGrid } from "@/views/shared/month-grid";
import { CountBadge, dayLabel, useCalendar } from "./booking-counts";
import { useSelectedDate } from "./selected-date";

/** Mes en grilla, lunes primero. Elegir un día navega a ese día; las flechas solo cambian el mes que se ve. */
export function MiniCalendar() {
  const { selected } = useSelectedDate();
  const { month, setMonth, counts, seasons, holidays } = useCalendar();
  // La leyenda explica la banda que se ve: cuenta los días sueltos de los meses vecinos, que también se pintan.
  const grid = monthGrid(month);
  const visible = seasonsBetween(seasons ?? [], grid[0], grid[grid.length - 1]);
  const hasHoliday = Object.keys(holidays).some((d) => d >= grid[0] && d <= grid[grid.length - 1]);

  return (
    <section aria-label="Calendario">
      <MonthGrid
        month={month}
        onMonthChange={setMonth}
        selected={selected}
        today={todayInArgentina()}
        badge={(date) => <CountBadge count={counts[date]} />}
        inSeason={(date) => seasonOf(seasons, date) !== undefined}
        isHoliday={(date) => date in holidays}
        renderDay={(date, circle, className) => (
          <Link
            href={`/dia/${date}`}
            aria-label={dayLabel(date, counts[date], seasonOf(seasons, date), holidays[date])}
            title={dayLabel(date, counts[date], seasonOf(seasons, date), holidays[date])}
            aria-current={date === selected ? "date" : undefined}
            className={className}
          >
            {circle}
          </Link>
        )}
      />
      {(visible.length > 0 || hasHoliday) && (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 px-2 text-base text-muted-foreground">
          {visible.length > 0 && (
            <p className="flex items-center gap-2">
              <span aria-hidden className="size-4 shrink-0 rounded-full bg-season ring-1 ring-ink/15" />
              {seasonsLabel(visible)}
            </p>
          )}
          {hasHoliday && (
            <p className="flex items-center gap-2">
              <span aria-hidden className="relative size-4 shrink-0 text-danger">
                <HolidayDot />
              </span>
              Feriado
            </p>
          )}
        </div>
      )}
    </section>
  );
}
