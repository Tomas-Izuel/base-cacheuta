import "server-only";
import { notFound } from "next/navigation";
import { monthGrid } from "@/lib/calendar-grid";
import { isCalendarDate } from "@/lib/dates";
import { fetchCalendar, fetchDay } from "@/models/schedule.model";
import type { CalendarDay, DaySchedule } from "@/models/types";
import { requireRole } from "./session.controller";

/** Fecha inválida en la URL → `notFound()` (corta el render: la página no tiene que atajarlo). */
export async function getDay(date: string): Promise<DaySchedule> {
  await requireRole("admin");
  if (!isCalendarDate(date)) notFound();
  return fetchDay(date);
}

/** `month` = "YYYY-MM". Inválido → `notFound()`. Pide la grilla visible entera (lunes antes del 1 a domingo después
 * del último, hasta 42 días) en una sola RPC, así los días de los meses vecinos también traen sus números. */
export async function getCalendar(month: string): Promise<CalendarDay[]> {
  await requireRole("admin");
  if (!/^\d{4}-\d{2}$/.test(month) || !isCalendarDate(`${month}-01`)) notFound();
  const grid = monthGrid(month);
  return fetchCalendar(grid[0], grid[grid.length - 1]);
}
