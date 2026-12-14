import "server-only";
import { notFound } from "next/navigation";
import { isCalendarDate } from "@/lib/dates";
import { fetchBooking } from "@/models/bookings.model";
import { fetchDay } from "@/models/schedule.model";
import { listActivities, listExtras, listPromos } from "@/models/settings.model";
import type { Activity, BookingDetail, DaySlot, Extra, Promo } from "@/models/types";
import { requireRole } from "./session.controller";

/** Lo que necesita el formulario de nueva reserva: catálogo activo y lugares libres del día. */
export async function getBookingFormData(date: string): Promise<{
  activities: Activity[];
  extras: Extra[];
  /** Activas y con todas sus actividades y adicionales activos: las que se pueden reservar hoy. */
  promos: Promo[];
  slots: Pick<DaySlot, "activityId" | "startTime" | "capacity" | "occupied">[];
}> {
  await requireRole("admin");
  // Fecha inválida en la URL → `notFound()`.
  if (!isCalendarDate(date)) notFound();
  const [activities, extras, promos, day] = await Promise.all([listActivities(), listExtras(), listPromos(), fetchDay(date)]);
  const activeActivities = activities.filter((a) => a.active);
  const activeExtras = extras.filter((e) => e.active);
  const activityIds = new Set(activeActivities.map((a) => a.id));
  const extraIds = new Set(activeExtras.map((e) => e.id));
  return {
    activities: activeActivities,
    extras: activeExtras,
    promos: promos.filter((p) => p.active && p.activities.every((a) => activityIds.has(a.activityId)) && p.extras.every((e) => extraIds.has(e.extraId))),
    slots: day.slots.map(({ activityId, startTime, capacity, occupied }) => ({ activityId, startTime, capacity, occupied })),
  };
}

/** null si el id no es válido o no existe: la página llama a `notFound()`. */
export async function getBooking(id: number): Promise<BookingDetail | null> {
  await requireRole("admin");
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  return fetchBooking(id);
}
