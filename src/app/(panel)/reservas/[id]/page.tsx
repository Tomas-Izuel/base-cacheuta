import { notFound } from "next/navigation";
import { getBooking } from "@/controllers/bookings.controller";
import { listAccounts } from "@/controllers/settings.controller";
import { requireRole } from "@/controllers/session.controller";
import { BookingDetailView } from "@/views/bookings/booking-detail-view";

// Sin el nombre del titular: los títulos no llevan datos personales.
export const metadata = { title: "Reserva" };

export default async function BookingPage({ params }: PageProps<"/reservas/[id]">) {
  await requireRole("admin");
  const { id } = await params;
  const [booking, accounts] = await Promise.all([getBooking(Number(id)), listAccounts()]);
  if (!booking) notFound();
  return <BookingDetailView booking={booking} accounts={accounts.filter((a) => a.active)} />;
}
