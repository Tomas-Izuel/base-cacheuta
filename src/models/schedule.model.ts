// Vista del día y calendario. Las dos salen de RPC (security definer + is_admin()): la ocupación y
// los totales los calcula la base, acá no se suma nada. El jsonb ya viene con la forma de los tipos.
import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { CalendarDay, DaySchedule } from "./types";

export async function fetchDay(date: string): Promise<DaySchedule> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("day_schedule", { p_date: date });
  if (error) throw error;
  return data as unknown as DaySchedule;
}

/** Las fechas son inclusivas; la base rechaza rangos de más de 62 días. */
export async function fetchCalendar(from: string, to: string): Promise<CalendarDay[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("calendar_range", { p_from: from, p_to: to });
  if (error) throw error;
  return data as unknown as CalendarDay[];
}
