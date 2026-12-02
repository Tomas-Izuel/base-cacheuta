import { bookingProps } from "@/app/(panel)/reservas/[id]/booking-props";
import { BookingDetailView } from "@/views/bookings/booking-detail-view";

// Cajón interceptado: depende de la sesión y del pedido. Sin esto el build intenta prerenderizarlo y Next 16.4 falla
// ("Could not resolve param value for segment").
export const dynamic = "force-dynamic";

export default async function BookingDrawerPage({ params }: PageProps<"/reservas/[id]">) {
  return <BookingDetailView {...await bookingProps(params)} inDrawer />;
}
