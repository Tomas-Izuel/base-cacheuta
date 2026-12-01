import { notFound } from "next/navigation";
import { requireRole } from "@/controllers/session.controller";
import { getDay } from "@/controllers/schedule.controller";
import { isCalendarDate, todayInArgentina } from "@/lib/dates";
import { DayView } from "@/views/day/day-view";

export const metadata = { title: "Día" };

export default async function DayPage({ params }: PageProps<"/dia/[fecha]">) {
  await requireRole("admin");
  const { fecha } = await params;
  if (!isCalendarDate(fecha)) notFound();
  const schedule = await getDay(fecha);
  return <DayView schedule={schedule} today={todayInArgentina()} />;
}
