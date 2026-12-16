import { bookingProps } from "@/app/(panel)/reservas/[id]/booking-props";
import { newBookingProps } from "@/app/(panel)/reservas/nueva/new-booking-props";
import { BookingDetailView } from "@/views/bookings/booking-detail-view";
import { NewBookingDrawer } from "@/views/bookings/new-booking-drawer";

// Cajón interceptado: depende de la sesión y del pedido. Sin esto el build intenta prerenderizarlo y Next 16.4 falla
// ("Could not resolve param value for segment").
export const dynamic = "force-dynamic";

// "Nueva reserva" se intercepta acá y no en una ruta `(...)reservas/nueva` hermana: Next arma las reglas de interceptación
// en el orden en que encuentra las rutas, sin priorizar la estática, y en un build `/reservas/[id]` ganaba con id
// "nueva" → 404.
export default async function BookingDrawerPage({ params, searchParams }: PageProps<"/reservas/[id]">) {
  if ((await params).id === "nueva") return <NewBookingDrawer {...await newBookingProps(searchParams)} />;
  return <BookingDetailView {...await bookingProps(params)} inDrawer />;
}
