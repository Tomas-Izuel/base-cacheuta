import "server-only";
import { notFound } from "next/navigation";
import { addDays, addMonths, isCalendarDate } from "@/lib/dates";
import { fetchCalendar, fetchDay } from "@/models/schedule.model";
import type { CalendarDay, DaySchedule } from "@/models/types";
import { requireRole } from "./session.controller";

/** Fecha inválida en la URL → `notFound()` (corta el render: la página no tiene que atajarlo). */
export async function getDay(date: string): Promise<DaySchedule> {
  await requireRole("admin");
  if (!isCalendarDate(date)) notFound();
  return fetchDay(date);
}

/** `month` = "YYYY-MM". Inválido → `notFound()`. Pide el mes completo en una sola RPC (28 a 31 días). */
export async function getCalendar(month: string): Promise<CalendarDay[]> {
  await requireRole("admin");
  if (!/^\d{4}-\d{2}$/.test(month) || !isCalendarDate(`${month}-01`)) notFound();
  return fetchCalendar(`${month}-01`, addDays(`${addMonths(month, 1)}-01`, -1));
}
