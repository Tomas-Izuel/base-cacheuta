import { getBookingFormData } from "@/controllers/bookings.controller";
import { requireRole } from "@/controllers/session.controller";
import { isCalendarDate, todayInArgentina } from "@/lib/dates";
import { NewBookingView } from "@/views/bookings/new-booking-view";

export const metadata = { title: "Nueva reserva" };

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function NewBookingPage({ searchParams }: PageProps<"/reservas/nueva">) {
  await requireRole("admin");
  const params = await searchParams;
  const fecha = first(params.fecha);
  // Una fecha mal escrita en la URL no tumba la pantalla: se carga para hoy.
  const date = isCalendarDate(fecha) ? fecha : todayInArgentina();
  const data = await getBookingFormData(date);
  return (
    <NewBookingView
      date={date}
      {...data}
      initialActivityId={first(params.actividad)}
      initialTime={first(params.hora)}
    />
  );
}
