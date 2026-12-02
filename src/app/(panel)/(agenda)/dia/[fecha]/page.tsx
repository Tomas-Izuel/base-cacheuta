import { ViewTransition } from "react";
import { notFound } from "next/navigation";
import { requireRole } from "@/controllers/session.controller";
import { getDay } from "@/controllers/schedule.controller";
import { isCalendarDate, nowTimeInArgentina, todayInArgentina } from "@/lib/dates";
import { DayView } from "@/views/day/day-view";

export const metadata = { title: "Día" };

export default async function DayPage({ params, searchParams }: PageProps<"/dia/[fecha]">) {
  await requireRole("admin");
  const [{ fecha }, { salida }] = await Promise.all([params, searchParams]);
  if (!isCalendarDate(fecha)) notFound();
  const { schedule, todayFinance } = await getDay(fecha);
  return (
    // La key cambia con el día: así el cuerpo sale y entra con un fundido corto (ver globals.css).
    <ViewTransition key={fecha} enter="agenda-body" exit="agenda-body" default="none">
      <DayView
        schedule={schedule}
        todayFinance={todayFinance}
        now={fecha === todayInArgentina() ? nowTimeInArgentina() : null}
        selectedDepartureId={typeof salida === "string" && /^\d+$/.test(salida) ? Number(salida) : null}
      />
    </ViewTransition>
  );
}
