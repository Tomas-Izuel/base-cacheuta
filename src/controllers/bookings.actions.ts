"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { insertBooking, updateBookingCommission, updateBookingStatus } from "@/models/bookings.model";
import {
  bookingCommissionSchema,
  bookingSchema,
  cancelBookingSchema,
  type BookingCommissionInput,
  type BookingInput,
  type CancelBookingInput,
} from "@/models/bookings.schema";
import type { ActionResult } from "@/models/types";
import { failure, idSchema, invalidInput, notFound, rpcFailure } from "./action-result";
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

/**
 * Pone o cambia (`input`) o quita (`null`) la comisión de una reserva, mientras no esté liquidada. Con
 * `commission_settled` o `commission_needs_payment` vuelve el mensaje del formulario; `promoter_inactive`, bajo `promoterId`.
 */
export async function setBookingCommission(bookingId: number, input: BookingCommissionInput | null): Promise<ActionResult> {
  const me = await requireRole("admin");
  if (!idSchema.safeParse(bookingId).success) return notFound("esa reserva");

  let promoterId: number | null = null;
  if (input !== null) {
    const parsed = bookingCommissionSchema.safeParse(input);
    if (!parsed.success) return invalidInput(parsed.error);
    promoterId = parsed.data.promoterId;
  }

  try {
    await updateBookingCommission(bookingId, promoterId);
  } catch (err) {
    return rpcFailure(err, { action: "setBookingCommission", actorId: me.id, bookingId, promoterId }, { promoter_inactive: "promoterId" });
  }
  refresh();
  return { ok: true, data: undefined };
}
