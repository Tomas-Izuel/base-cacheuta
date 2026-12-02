import { notFound } from "next/navigation";
import { getBooking } from "@/controllers/bookings.controller";
import { requireRole } from "@/controllers/session.controller";
import { listAccounts } from "@/controllers/settings.controller";

/** Lo que necesitan la página y el panel lateral de una reserva: se leen igual en los dos. */
export async function bookingProps(params: Promise<{ id: string }>) {
  await requireRole("admin");
  const { id } = await params;
  const [booking, accounts] = await Promise.all([getBooking(Number(id)), listAccounts()]);
  if (!booking) notFound();
  return { booking, accounts: accounts.filter((a) => a.active) };
}
