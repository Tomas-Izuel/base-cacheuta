import { NewBookingDrawer } from "@/views/bookings/new-booking-drawer";
import { newBookingProps } from "@/app/(panel)/reservas/nueva/new-booking-props";

// Cajón interceptado: depende de la sesión y del pedido. Sin esto el build intenta prerenderizarlo y Next 16.4 falla
// ("Could not resolve param value for segment").
export const dynamic = "force-dynamic";

export default async function NewBookingDrawerPage({ searchParams }: PageProps<"/reservas/nueva">) {
  return <NewBookingDrawer {...await newBookingProps(searchParams)} />;
}
