import "server-only";
import { notFound } from "next/navigation";
import { isCalendarDate } from "@/lib/dates";
import { fetchBooking } from "@/models/bookings.model";
import { fetchDay } from "@/models/schedule.model";
import { listActivities, listExtras } from "@/models/settings.model";
import type { Activity, BookingDetail, DaySlot, Extra } from "@/models/types";
import { requireRole } from "./session.controller";

/** Lo que necesita el formulario de nueva reserva: catálogo activo y lugares libres del día. */
export async function getBookingFormData(date: string): Promise<{
  activities: Activity[];
  extras: Extra[];
  slots: Pick<DaySlot, "activityId" | "startTime" | "capacity" | "occupied">[];
}> {
  await requireRole("admin");
  // Fecha inválida en la URL → `notFound()`.
  if (!isCalendarDate(date)) notFound();
  const [activities, extras, day] = await Promise.all([listActivities(), listExtras(), fetchDay(date)]);
  return {
    activities: activities.filter((a) => a.active),
    extras: extras.filter((e) => e.active),
    slots: day.slots.map(({ activityId, startTime, capacity, occupied }) => ({ activityId, startTime, capacity, occupied })),
  };
}

/** null si el id no es válido o no existe: la página llama a `notFound()`. */
export async function getBooking(id: number): Promise<BookingDetail | null> {
  await requireRole("admin");
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  return fetchBooking(id);
}
