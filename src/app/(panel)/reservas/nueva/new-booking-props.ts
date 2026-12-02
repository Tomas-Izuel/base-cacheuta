import { getBookingFormData } from "@/controllers/bookings.controller";
import { requireRole } from "@/controllers/session.controller";
import { isCalendarDate, todayInArgentina } from "@/lib/dates";

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** Lo que necesitan la página y el panel lateral de "Nueva reserva": se leen igual en los dos. */
export async function newBookingProps(searchParams: Promise<Record<string, string | string[] | undefined>>) {
  await requireRole("admin");
  const params = await searchParams;
  const fecha = first(params.fecha);
  // Una fecha mal escrita en la URL no tumba la pantalla: se carga para hoy.
  const date = isCalendarDate(fecha) ? fecha : todayInArgentina();
  const data = await getBookingFormData(date);
  return { date, ...data, initialActivityId: first(params.actividad), initialTime: first(params.hora) };
}
