"use server";

import { getCalendar } from "./schedule.controller";

/**
 * Reservas vigentes por día de un mes ("YYYY-MM"), para las insignias del calendario del marco. Es una lectura
 * que pide el cliente cuando cambia el mes. Es decorativa: si algo falla (mes inválido, otro rol), no hay insignias.
 */
export async function getMonthBookingCounts(month: string): Promise<Record<string, number>> {
  if (!/^\d{4}-\d{2}$/.test(month)) return {};
  try {
    const days = await getCalendar(month);
    return Object.fromEntries(days.filter((d) => d.bookings > 0).map((d) => [d.date, d.bookings]));
  } catch {
    return {};
  }
}
