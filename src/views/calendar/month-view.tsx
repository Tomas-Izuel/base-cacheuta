import Link from "next/link";
import { formatDayLong } from "@/lib/dates";
import { monthGrid } from "@/lib/calendar-grid";
import { cn } from "@/lib/utils";
import type { CalendarDay } from "@/models/types";
import { activityTone } from "@/views/shared/activity-pill";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

type Activities = CalendarDay["activities"];

const people = (n: number) => `${n} ${n === 1 ? "persona" : "personas"}`;

/** "Rafting 14 pers." con el punto del color de la actividad; `long` escribe "personas" donde hay lugar. El texto accesible completo va en el enlace del día. */
function ActivityLines({ activities, className, long }: { activities: Activities; className?: string; long?: boolean }) {
  return (
    <ul className={cn("flex flex-col gap-1", className)}>
      {activities.map((a) => {
        const tone = activityTone(a.activityId);
        return (
          <li
            key={a.activityId}
            className="flex min-w-0 flex-wrap items-center gap-x-1.5 rounded-md px-2 py-0.5 font-medium"
            style={{ background: tone.bg, color: tone.fg }}
          >
            <span className="size-2 shrink-0 rounded-full" style={{ background: tone.dot }} aria-hidden />
            <span className="max-w-full truncate">{a.activityName}</span>
            <span className="ml-auto shrink-0 whitespace-nowrap tabular-nums">{long ? people(a.occupied) : `${a.occupied} pers.`}</span>
          </li>
        );
      })}
    </ul>
  );
}

const dayLabel = (day: CalendarDay | undefined, date: string) =>
  day && day.bookings > 0
    ? `${formatDayLong(date)}: ${day.activities
        .map((a) => `${a.activityName} ${people(a.occupied)}`)
        .join(", ")}`
    : `${formatDayLong(date)}: sin reservas`;

/** Número del día; hoy va en círculo negro, como en el mini calendario. */
function DayNumber({ date, today, className }: { date: string; today: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center self-center rounded-full text-base font-medium tabular-nums",
        today && "bg-ink font-semibold text-white",
        className,
      )}
    >
      {Number(date.slice(8))}
    </span>
  );
}

/**
 * Mes tipo Google Calendar. Escritorio: grilla lunes a domingo con las actividades de cada día.
 * Celular: lista de los días con reservas, que es lo que se busca en una pantalla angosta.
 */
export function MonthView({ month, days, today }: { month: string; days: CalendarDay[]; today: string }) {
  const byDate = new Map(days.map((d) => [d.date, d]));
  const withBookings = days.filter((d) => d.bookings > 0 && d.date.startsWith(month));

  return (
    <div>
      <p className="px-4 pb-4 text-muted-foreground sm:px-6">
        <span className="lg:hidden">Los días con reservas. Tocá uno para ver sus salidas.</span>
        <span className="hidden lg:inline">Tocá un día para ver sus salidas y reservas.</span>
      </p>

      <div className="px-4 pb-8 sm:px-6">
        {/* Celular: solo los días con reservas. */}
        <div className="lg:hidden">
          {withBookings.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-input/60 bg-chrome p-5 text-muted-foreground">
              Este mes todavía no tiene reservas. Cuando haya, cada día aparece acá con sus actividades.
            </p>
          ) : (
            <ul className="divide-y divide-line border-y border-line">
              {withBookings.map((d) => (
                <li key={d.date}>
                  <Link
                    href={`/dia/${d.date}`}
                    aria-label={dayLabel(d, d.date)}
                    className="flex min-h-11 items-start gap-4 py-3 hover:bg-chrome"
                  >
                    <span className="flex w-12 shrink-0 flex-col items-center">
                      <span className="text-base text-muted-foreground" aria-hidden>
                        {WEEKDAYS[(new Date(`${d.date}T12:00:00Z`).getUTCDay() + 6) % 7]}
                      </span>
                      <DayNumber date={d.date} today={d.date === today} />
                    </span>
                    <ActivityLines activities={d.activities} className="min-w-0 flex-1" long />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Escritorio: la grilla del mes. */}
        <div className="hidden overflow-hidden rounded-2xl border border-line lg:block">
          <div className="grid grid-cols-7 border-b border-line bg-chrome" aria-hidden>
            {WEEKDAYS.map((w) => (
              <div key={w} className="px-3 py-2 text-base font-medium text-muted-foreground">
                {w}
              </div>
            ))}
          </div>
          <ol className="grid grid-cols-7">
            {monthGrid(month).map((date, i) => {
              const day = byDate.get(date);
              const inMonth = date.startsWith(month);
              return (
                <li key={date} className={cn("min-w-0 border-line", i % 7 !== 0 && "border-l", i >= 7 && "border-t")}>
                  <Link
                    href={`/dia/${date}`}
                    aria-label={dayLabel(day, date)}
                    aria-current={date === today ? "date" : undefined}
                    className={cn("flex h-full min-h-32 flex-col gap-1.5 p-2 hover:bg-chrome", !inMonth && "bg-chrome/60")}
                  >
                    <DayNumber date={date} today={date === today} className={!inMonth ? "text-muted-foreground" : undefined} />
                    {day && day.bookings > 0 && <ActivityLines activities={day.activities} />}
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}
