import { NewBookingView } from "@/views/bookings/new-booking-view";
import { newBookingProps } from "./new-booking-props";

export const metadata = { title: "Nueva reserva" };

export default async function NewBookingPage({ searchParams }: PageProps<"/reservas/nueva">) {
  return <NewBookingView {...await newBookingProps(searchParams)} />;
}
