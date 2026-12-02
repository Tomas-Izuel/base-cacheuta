"use client";

import Link from "next/link";
import { todayInArgentina } from "@/lib/dates";
import { MonthGrid } from "@/views/shared/month-grid";
import { CountBadge, dayLabel, useCalendar } from "./booking-counts";
import { useSelectedDate } from "./selected-date";

/** Mes en grilla, lunes primero. Elegir un día navega a ese día; las flechas solo cambian el mes que se ve. */
export function MiniCalendar() {
  const { selected } = useSelectedDate();
  const { month, setMonth, counts } = useCalendar();

  return (
    <section aria-label="Calendario">
      <MonthGrid
        month={month}
        onMonthChange={setMonth}
        selected={selected}
        today={todayInArgentina()}
        badge={(date) => <CountBadge count={counts[date]} />}
        renderDay={(date, circle, className) => (
          <Link href={`/dia/${date}`} aria-label={dayLabel(date, counts[date])} aria-current={date === selected ? "date" : undefined} className={className}>
            {circle}
          </Link>
        )}
      />
    </section>
  );
}
