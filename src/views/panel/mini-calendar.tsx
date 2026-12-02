"use client";

import Link from "next/link";
import { monthGrid } from "@/lib/calendar-grid";
import { todayInArgentina } from "@/lib/dates";
import { seasonOf, seasonsBetween, seasonsLabel } from "@/lib/seasons";
import { MonthGrid } from "@/views/shared/month-grid";
import { CountBadge, dayLabel, useCalendar } from "./booking-counts";
import { useSelectedDate } from "./selected-date";

/** Mes en grilla, lunes primero. Elegir un día navega a ese día; las flechas solo cambian el mes que se ve. */
export function MiniCalendar() {
  const { selected } = useSelectedDate();
  const { month, setMonth, counts, seasons } = useCalendar();
  // La leyenda explica la banda que se ve: cuenta los días sueltos de los meses vecinos, que también se pintan.
  const grid = monthGrid(month);
  const visible = seasonsBetween(seasons ?? [], grid[0], grid[grid.length - 1]);

  return (
    <section aria-label="Calendario">
      <MonthGrid
        month={month}
        onMonthChange={setMonth}
        selected={selected}
        today={todayInArgentina()}
        badge={(date) => <CountBadge count={counts[date]} />}
        inSeason={(date) => seasonOf(seasons, date) !== undefined}
        renderDay={(date, circle, className) => (
          <Link
            href={`/dia/${date}`}
            aria-label={dayLabel(date, counts[date], seasonOf(seasons, date))}
            aria-current={date === selected ? "date" : undefined}
            className={className}
          >
            {circle}
          </Link>
        )}
      />
      {visible.length > 0 && (
        <p className="mt-2 flex items-center gap-2 px-2 text-base text-muted-foreground">
          <span aria-hidden className="size-4 shrink-0 rounded-full bg-season ring-1 ring-ink/15" />
          {seasonsLabel(visible)}
        </p>
      )}
    </section>
  );
}
