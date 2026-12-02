import "server-only";
import { notFound } from "next/navigation";
import { monthGrid } from "@/lib/calendar-grid";
import { isCalendarDate, todayInArgentina } from "@/lib/dates";
import { todayWindows } from "@/lib/period";
import { financeSummary } from "@/models/finance.model";
import { fetchCalendar, fetchDay } from "@/models/schedule.model";
import type { CalendarDay, DaySchedule, TodayFinance } from "@/models/types";
import { requireRole } from "./session.controller";

/** Fecha inválida en la URL → `notFound()` (corta el render: la página no tiene que atajarlo).
 * Solo hoy trae además las cuatro ventanas de finanzas de la tarjeta de Hoy, en paralelo con el día; en otros días
 * `todayFinance` es null y no se llama a `finance_summary`. */
export async function getDay(date: string): Promise<{ schedule: DaySchedule; todayFinance: TodayFinance | null }> {
  await requireRole("admin");
  if (!isCalendarDate(date)) notFound();
  const [schedule, todayFinance] = await Promise.all([fetchDay(date), date === todayInArgentina() ? fetchTodayFinance(date) : null]);
  return { schedule, todayFinance };
}

async function fetchTodayFinance(today: string): Promise<TodayFinance> {
  const w = todayWindows(today);
  const [month, previousMonth, byDay, byWeek] = await Promise.all([
    financeSummary(w.month),
    financeSummary(w.previousMonth),
    financeSummary(w.byDay),
    financeSummary(w.byWeek),
  ]);
  return { month, previousMonth, byDay, byWeek };
}

/** `month` = "YYYY-MM". Inválido → `notFound()`. Pide la grilla visible entera (lunes antes del 1 a domingo después
 * del último, hasta 42 días) en una sola RPC, así los días de los meses vecinos también traen sus números. */
export async function getCalendar(month: string): Promise<CalendarDay[]> {
  await requireRole("admin");
  if (!/^\d{4}-\d{2}$/.test(month) || !isCalendarDate(`${month}-01`)) notFound();
  const grid = monthGrid(month);
  return fetchCalendar(grid[0], grid[grid.length - 1]);
}
