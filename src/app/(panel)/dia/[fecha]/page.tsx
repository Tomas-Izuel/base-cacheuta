import { notFound } from "next/navigation";
import { requireRole } from "@/controllers/session.controller";
import { isCalendarDate, todayInArgentina } from "@/lib/dates";
import { DayView } from "@/views/day/day-view";
import { sampleDay } from "@/views/day/sample-day";

export const metadata = { title: "Día" };

// shortcut: muestra datos ficticios; T12 la conecta al controller del día.
export default async function DayPage({ params }: PageProps<"/dia/[fecha]">) {
  await requireRole("admin");
  const { fecha } = await params;
  if (!isCalendarDate(fecha)) notFound();
  return <DayView data={sampleDay(fecha, todayInArgentina())} sample />;
}
