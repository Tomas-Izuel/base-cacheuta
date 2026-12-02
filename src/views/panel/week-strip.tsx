"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { weekDates } from "@/lib/calendar-grid";
import { addDays, todayInArgentina } from "@/lib/dates";
import { seasonOf } from "@/lib/seasons";
import { cn } from "@/lib/utils";
import { bandClass, HolidayDot } from "@/views/shared/month-grid";
import { CountBadge, dayLabel, useCalendar } from "./booking-counts";
import { useSelectedDate } from "./selected-date";

const LETTERS = ["L", "M", "M", "J", "V", "S", "D"];
const arrow = "flex size-11 shrink-0 items-center justify-center rounded-full hover:bg-muted";

/** El mini calendario del celular: la semana del día elegido, con flechas para ir a la anterior o la siguiente. */
export function WeekStrip() {
  const { selected, onDayPage } = useSelectedDate();
  const week = weekDates(selected);
  const { counts, seasons, holidays } = useCalendar();
  if (!onDayPage) return null;
  const today = todayInArgentina();

  return (
    <nav aria-label="Semana" className="flex items-center px-1 pb-1">
      <Link href={`/dia/${addDays(selected, -7)}`} className={arrow} aria-label="Semana anterior">
        <ChevronLeft className="size-5" aria-hidden />
      </Link>
      <div className="grid flex-1 grid-cols-7">
        {week.map((date, i) => {
          const isSelected = date === selected;
          return (
            <Link
              key={date}
              href={`/dia/${date}`}
              aria-label={dayLabel(date, counts[date], seasonOf(seasons, date), holidays[date])}
              title={dayLabel(date, counts[date], seasonOf(seasons, date), holidays[date])}
              aria-current={isSelected ? "date" : undefined}
              className={cn("flex h-16 flex-col items-center justify-center gap-2", bandClass(date, i, (d) => seasonOf(seasons, d) !== undefined))}
            >
              <span className="text-base leading-5 text-muted-foreground" aria-hidden>
                {LETTERS[i]}
              </span>
              <span
                className={cn(
                  "relative flex size-9 items-center justify-center rounded-full text-base tabular-nums",
                  date in holidays && "text-danger",
                  date === today && "font-bold ring-1 ring-ink",
                  isSelected && "bg-ink font-bold text-white ring-0",
                )}
              >
                {Number(date.slice(8))}
                {date in holidays && <HolidayDot />}
                <CountBadge count={counts[date]} />
              </span>
            </Link>
          );
        })}
      </div>
      <Link href={`/dia/${addDays(selected, 7)}`} className={arrow} aria-label="Semana siguiente">
        <ChevronRight className="size-5" aria-hidden />
      </Link>
    </nav>
  );
}
