"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { insertBooking, updateBookingStatus } from "@/models/bookings.model";
import { bookingSchema, cancelBookingSchema, type BookingInput, type CancelBookingInput } from "@/models/bookings.schema";
import type { ActionResult } from "@/models/types";
import { failure, invalidInput } from "./action-result";
import { requireRole } from "./session.controller";

const statusSchema = z.enum(["confirmed", "done", "no_show", "cancelled"]);

/** Sin `force`, una salida sin lugar devuelve `code: "capacity_exceeded"` con `detail: { capacity, occupied, requested }` y no crea nada. */
export async function createBooking(input: BookingInput, force = false): Promise<ActionResult<{ id: number }>> {
  const me = await requireRole("admin");

  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  let id: number;
  try {
    id = await insertBooking(parsed.data, force === true);
  } catch (err) {
    return failure(err, { action: "createBooking", actorId: me.id, activityId: parsed.data.activityId, date: parsed.data.date });
  }
  refresh();
  return { ok: true, data: { id } };
}

export async function setBookingStatus(
  id: number,
  status: "confirmed" | "done" | "no_show" | "cancelled",
  input?: CancelBookingInput,
  force = false,
): Promise<ActionResult> {
  const me = await requireRole("admin");

  const parsedId = z.number().int().positive().safeParse(id);
  const parsedStatus = statusSchema.safeParse(status);
  if (!parsedId.success || !parsedStatus.success) return { ok: false, message: "No encontramos esa reserva. Recargá la página." };

  // El motivo solo cuenta al cancelar.
  let reason: string | null = null;
  if (parsedStatus.data === "cancelled") {
    const parsedReason = cancelBookingSchema.safeParse(input ?? { reason: "" });
    if (!parsedReason.success) return invalidInput(parsedReason.error);
    reason = parsedReason.data.reason;
  }

  try {
    await updateBookingStatus(parsedId.data, parsedStatus.data, reason, force === true);
  } catch (err) {
    return failure(err, { action: "setBookingStatus", actorId: me.id, id: parsedId.data, status: parsedStatus.data });
  }
  refresh();
  return { ok: true, data: undefined };
}
