import "server-only";
import { notFound } from "next/navigation";
import { monthGrid } from "@/lib/calendar-grid";
import { isCalendarDate, todayInArgentina } from "@/lib/dates";
import { resolvePeriod } from "@/lib/period";
import { financeSummary } from "@/models/finance.model";
import { fetchCalendar, fetchDay } from "@/models/schedule.model";
import type { CalendarDay, DaySchedule } from "@/models/types";
import { requireRole } from "./session.controller";

/** Fecha inválida en la URL → `notFound()` (corta el render: la página no tiene que atajarlo).
 * Solo hoy trae además el resultado del mes en curso (del 1 a hoy, como "Este mes" de Balance); en otros días `monthResult` es null. */
export async function getDay(date: string): Promise<{ schedule: DaySchedule; monthResult: { month: string; resultCents: number } | null }> {
  await requireRole("admin");
  if (!isCalendarDate(date)) notFound();
  const isToday = date === todayInArgentina();
  const [schedule, summary] = await Promise.all([fetchDay(date), isToday ? financeSummary(resolvePeriod()) : null]);
  return { schedule, monthResult: summary && { month: summary.from.slice(0, 7), resultCents: summary.resultCents } };
}

/** `month` = "YYYY-MM". Inválido → `notFound()`. Pide la grilla visible entera (lunes antes del 1 a domingo después
 * del último, hasta 42 días) en una sola RPC, así los días de los meses vecinos también traen sus números. */
export async function getCalendar(month: string): Promise<CalendarDay[]> {
  await requireRole("admin");
  if (!/^\d{4}-\d{2}$/.test(month) || !isCalendarDate(`${month}-01`)) notFound();
  const grid = monthGrid(month);
  return fetchCalendar(grid[0], grid[grid.length - 1]);
}
