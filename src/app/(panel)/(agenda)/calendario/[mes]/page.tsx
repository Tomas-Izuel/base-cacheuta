import { ViewTransition } from "react";
import { getCalendar } from "@/controllers/schedule.controller";
import { todayInArgentina } from "@/lib/dates";
import { MonthView } from "@/views/calendar/month-view";

export const metadata = { title: "Mes" };

// getCalendar valida el rol y el formato del mes (inválido → 404).
export default async function MonthPage({ params }: PageProps<"/calendario/[mes]">) {
  const { mes } = await params;
  const days = await getCalendar(mes);
  return (
    <ViewTransition key={mes} enter="agenda-body" exit="agenda-body" default="none">
      <MonthView month={mes} days={days} today={todayInArgentina()} />
    </ViewTransition>
  );
}
