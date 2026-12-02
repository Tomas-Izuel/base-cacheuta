import { BookingDetailView } from "@/views/bookings/booking-detail-view";
import { bookingProps } from "./booking-props";

// Sin el nombre del titular: los títulos no llevan datos personales.
export const metadata = { title: "Reserva" };

export default async function BookingPage({ params }: PageProps<"/reservas/[id]">) {
  return <BookingDetailView {...await bookingProps(params)} />;
}
