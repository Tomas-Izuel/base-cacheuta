import Link from "next/link";
import { CalendarOff, ChevronRight, CircleCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { formatMonth, formatTime } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { DaySchedule, DaySlot } from "@/models/types";
import { ActivityGate } from "@/views/panel/activity-filter";
import { EmptyState } from "@/views/shared/empty-state";
import { Money } from "@/views/shared/money";
import { DepartureCard } from "./departure-card";
import { DeparturePanel } from "./departure-panel";
import { NowScroller } from "./now-scroller";

/**
 * Cuerpo de la agenda del día (el encabezado con la fecha y los controles vive en el layout de la agenda): una columna por horario y, en cada una, las actividades una encima de otra (las que salen
 * primero, las vacías después, en gris). En celular las columnas se apilan: una sección por horario.
 * `now` ("HH:MM", hora argentina) solo llega cuando se mira hoy: marca qué horarios ya salieron y dibuja la
 * pastilla negra de "ahora" en el borde entre los que salieron y los que faltan.
 * `monthResult` también solo llega hoy: la línea de arriba suma lo que falta cobrar y el resultado del mes.
 * `selectedDepartureId` abre al costado las reservas de esa salida.
 */
export function DayView({
  schedule,
  now,
  monthResult,
  selectedDepartureId,
}: {
  schedule: DaySchedule;
  now: string | null;
  monthResult: { month: string; resultCents: number } | null;
  selectedDepartureId: number | null;
}) {
  const { date, slots } = schedule;
  const byTime = new Map<string, DaySlot[]>();
  for (const s of slots) {
    const time = formatTime(s.startTime);
    byTime.set(time, [...(byTime.get(time) ?? []), s]);
  }
  const columns = [...byTime.entries()].sort(([a], [b]) => a.localeCompare(b));
  // "Ahora" va antes del primer horario que todavía no llegó (o al final, si ya salieron todos).
  const nowAt = now === null ? -1 : columns.findIndex(([time]) => time > now);
  const nowIndex = now === null ? null : nowAt === -1 ? columns.length : nowAt;

  const selected = selectedDepartureId === null ? undefined : slots.find((s) => s.departureId === selectedDepartureId);
  const { occupied: people, departures } = schedule;
  const peopleText =
    people > 0
      ? `${people} ${people === 1 ? "persona" : "personas"} en ${departures} ${departures === 1 ? "salida" : "salidas"}`
      : "Todavía sin reservas";
  const peopleAt = new Map(schedule.times.map((t) => [formatTime(t.startTime), t.occupied]));

  return (
    <div className="flex">
      <div className="min-w-0 flex-1">
        <div className="px-4 pb-4 sm:px-6">
          {monthResult === null ? <p className="text-muted-foreground">{peopleText}</p> : <TodaySummary peopleText={peopleText} schedule={schedule} monthResult={monthResult} />}
        </div>

        <div className="px-4 pb-8 sm:px-6">
          {columns.length === 0 ? (
            <EmptyState
              action={
                <Link href={`/reservas/nueva?fecha=${date}`} className={buttonVariants({ variant: "outline", size: "lg" })}>
                  Cargar una reserva
                </Link>
              }
            >
              <CalendarOff className="mb-2 size-8" aria-hidden />
              <span className="block text-xl font-semibold text-foreground">No hay salidas este día</span>
              Todavía no hay horarios cargados para esta fecha. Cuando cargues una reserva, la salida aparece acá.
            </EmptyState>
          ) : (
            // El scroll horizontal es la red de seguridad si hay muchos horarios con el panel abierto: las columnas
            // se achican hasta 13rem y recién ahí se desliza, de borde a borde (el margen negativo las deja esconderse detrás
            // del menú en vez de cortarse en el margen). El aire de arriba es para la pastilla de "ahora".
            <NowScroller date={date} className={cn("-mx-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6", now !== null && (nowIndex === 0 ? "pt-3" : "pt-3 md:pt-9"))}>
              {/* min-w-min: la grilla (y su línea de arriba) abarca las columnas visibles y el aire de la derecha cuenta en el scroll. */}
              <div className="relative grid divide-y divide-line border-t border-line md:min-w-min md:auto-cols-[minmax(13rem,1fr)] md:grid-flow-col md:divide-x md:divide-y-0">
                {/* Antes del primer horario la línea cruza la grilla por arriba (en escritorio la vertical quedaría fuera de la caja que se desliza). */}
                {nowIndex === 0 && <NowMarker now={now!} edge="top" />}
                {columns.map(([time, group], i) => {
                  const past = now !== null && time <= now;
                  const timePeople = peopleAt.get(time) ?? 0;
                  // Las que salen primero; las vacías, grises, abajo.
                  const ordered = [...group].sort((a, b) => Number(b.occupied > 0) - Number(a.occupied > 0));
                  return (
                    <ActivityGate key={time} ids={group.map((s) => s.activityId)}>
                      <section
                        aria-labelledby={`time-${time}`}
                        // Todas desde la primera que falta: si el filtro esconde una, el scroll va a la siguiente que se vea.
                        data-now-anchor={nowIndex !== null && nowIndex > 0 && i >= Math.min(nowIndex, columns.length - 1) ? "" : undefined}
                        className="relative flex flex-col gap-3 py-4 md:px-4 md:first:pl-0 md:last:pr-0">
                        {nowIndex === i && i > 0 && <NowMarker now={now!} edge="start" />}
                        {nowIndex === columns.length && i === columns.length - 1 && <NowMarker now={now!} edge="end" />}
                        <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                          <h2 id={`time-${time}`} className="flex flex-wrap items-baseline gap-x-2">
                            <span className="text-2xl font-semibold tracking-[-0.01em] tabular-nums">{time}</span>
                            <span className="text-base font-normal text-muted-foreground tabular-nums">
                              {timePeople > 0 ? `${timePeople} ${timePeople === 1 ? "persona" : "personas"}` : "Sin reservas"}
                            </span>
                          </h2>
                          {past && <span className="text-muted-foreground">Ya salió</span>}
                        </header>
                        {ordered.map((s) => (
                          <ActivityGate key={s.activityId} ids={[s.activityId]}>
                            <DepartureCard slot={s} date={date} time={time} selected={s === selected} past={past} />
                          </ActivityGate>
                        ))}
                      </section>
                    </ActivityGate>
                  );
                })}
              </div>
            </NowScroller>
          )}
        </div>
      </div>
      {selected && <DeparturePanel slot={selected} date={date} time={formatTime(selected.startTime)} />}
    </div>
  );
}

/**
 * La línea de hoy: personas · lo que falta cobrar · el resultado del mes (enlace a Balance). Cada tramo baja entero
 * de renglón. Desde sm cada tramo lleva su punto medio adelante y la lista corre a la izquierda lo que mide el punto:
 * el primero de cada renglón queda fuera de la caja y no se ve, así nunca queda un punto colgando al final.
 */
function TodaySummary({
  peopleText,
  schedule,
  monthResult,
}: {
  peopleText: string;
  schedule: DaySchedule;
  monthResult: { month: string; resultCents: number };
}) {
  const { owedCents, occupied } = schedule;
  const { resultCents } = monthResult;
  const loss = resultCents < 0;
  // "diciembre de 2026" → "Diciembre"
  const monthName = formatMonth(monthResult.month).split(" ")[0].replace(/^./, (c) => c.toUpperCase());
  const item = "sm:before:inline-block sm:before:w-7 sm:before:text-center sm:before:text-muted-foreground sm:before:content-['·']";
  return (
    // El margen y el relleno de 4 px dejan lugar al anillo de foco del enlace dentro de la caja que recorta.
    <div className="-m-1 overflow-hidden p-1">
      <ul className="flex flex-col text-[17px] sm:-ml-7 sm:flex-row sm:flex-wrap sm:items-baseline">
        <li className={cn(item, "text-muted-foreground")}>{peopleText}</li>
        {owedCents > 0 ? (
          <li className={item}>
            Falta cobrar <Money cents={owedCents} className="text-xl font-semibold text-danger" />
          </li>
        ) : (
          occupied > 0 && (
            <li className={cn(item, "text-ok")}>
              <CircleCheck className="mr-1.5 inline size-5 align-[-0.25em]" aria-hidden />
              Todo cobrado
            </li>
          )
        )}
        <li className={item}>
          <Link href="/balance" className="group inline-flex min-h-11 items-center gap-1">
            <span className={cn("group-hover:underline", loss && "text-danger")}>
              {/* Como en Balance: en cero no es ganancia ni pérdida. */}
              {monthName}: {resultCents === 0 ? "resultado" : loss ? "pérdida" : "ganancia"} de{" "}
              <Money cents={Math.abs(resultCents)} className="text-xl font-semibold" />
            </span>
            <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      </ul>
    </div>
  );
}

/**
 * Pastilla negra "Ahora" y línea fina. Escritorio: línea vertical en el borde de la columna y pastilla sobre las
 * columnas. Celular: línea horizontal entre secciones. `edge="start"` es antes de la columna; "end", después de la
 * última; "top", antes de la primera: línea horizontal sobre la grilla, en escritorio y en celular.
 */
function NowMarker({ now, edge }: { now: string; edge: "top" | "start" | "end" }) {
  const top = edge === "top";
  const start = edge === "start";
  return (
    <>
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute z-10 bg-ink",
          top
            ? "inset-x-0 -top-px h-px"
            : cn("max-md:inset-x-0 max-md:h-px md:-top-9 md:bottom-0 md:w-px", start ? "top-0 md:-left-px" : "bottom-0 md:right-0"),
        )}
      />
      <span
        className={cn(
          "pointer-events-none absolute z-10 rounded-full bg-ink px-2.5 py-0.5 text-base font-semibold whitespace-nowrap text-white tabular-nums",
          top ? "-top-3.5 left-0" : cn("max-md:left-0 md:-top-9", start ? "-top-3 md:-left-px md:-translate-x-1/2" : "-bottom-3 md:right-0 md:bottom-auto"),
        )}
      >
        <span className="sr-only">Son las </span>
        Ahora {now}
      </span>
    </>
  );
}
