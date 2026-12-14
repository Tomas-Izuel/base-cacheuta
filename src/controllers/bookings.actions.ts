"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { cancelPack, insertBooking, insertPromoBooking, updateBookingCommission, updateBookingStatus } from "@/models/bookings.model";
import {
  bookingCommissionSchema,
  bookingSchema,
  cancelBookingSchema,
  type BookingCommissionInput,
  type BookingInput,
  type CancelBookingInput,
} from "@/models/bookings.schema";
import type { ActionResult } from "@/models/types";
import { failure, fieldError, idSchema, invalidInput, notFound, rpcFailure } from "./action-result";
import { requireRole } from "./session.controller";

const statusSchema = z.enum(["confirmed", "done", "no_show", "cancelled"]);

// Códigos de la alta con promo que se muestran bajo un campo del formulario.
const PROMO_FIELD_OF_CODE = { promo_inactive: "promoId", promo_mismatch: "promoId", promo_passengers_exceeded: "passengers" };

/**
 * Con `promoId` crea una reserva por actividad de la promo, enlazadas; sin él, la reserva de siempre. Sin `force`,
 * una salida sin lugar devuelve `code: "capacity_exceeded"` con `detail: { capacity, occupied, requested, activityId?,
 * startTime? }` (los dos últimos, con promo: cuál de las salidas del pack no tiene lugar) y no crea nada.
 */
export async function createBooking(input: BookingInput, force = false): Promise<ActionResult<{ id: number }>> {
  const me = await requireRole("admin");

  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  const data = parsed.data;

  let id: number;
  try {
    id = await (data.promoId === null ? insertBooking(data, force === true) : insertPromoBooking(data, force === true));
  } catch (err) {
    const context = { action: "createBooking", actorId: me.id, promoId: data.promoId, date: data.date };
    const result = rpcFailure(err, context, PROMO_FIELD_OF_CODE);
    if (!result.ok && result.code === "promo_passengers_exceeded") {
      const max = (result.detail as { max?: number } | undefined)?.max;
      if (max) return fieldError("passengers", `Esta promo es para hasta ${max} personas. Cargá menos o elegí sin promo.`);
    }
    return result;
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
  let wholePack = false;
  if (parsedStatus.data === "cancelled") {
    const parsedReason = cancelBookingSchema.safeParse(input ?? { reason: "" });
    if (!parsedReason.success) return invalidInput(parsedReason.error);
    reason = parsedReason.data.reason;
    wholePack = parsedReason.data.wholePack;
  }

  try {
    // Con `wholePack` una sola RPC cancela todo el pack; si no, solo esta reserva.
    await (wholePack ? cancelPack(parsedId.data, reason) : updateBookingStatus(parsedId.data, parsedStatus.data, reason, force === true));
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
