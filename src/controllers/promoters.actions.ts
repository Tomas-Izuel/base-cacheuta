"use server";

import { refresh } from "next/cache";
import { payoutSchema, voidGuidePaymentSchema, type PayoutInput, type VoidGuidePaymentInput } from "@/models/guides.schema";
import * as promoters from "@/models/promoters.model";
import { promoterSchema, type PromoterInput } from "@/models/promoters.schema";
import type { ActionResult } from "@/models/types";
import { failure, idSchema, invalidInput, notFound, rpcFailure } from "./action-result";
import { requireRole } from "./session.controller";

// Errores de dominio de las RPC que la pantalla muestra debajo de un campo.
const FIELD_OF_CODE = { future_payment_date: "paidOn" };

export async function savePromoter(input: PromoterInput, id?: number): Promise<ActionResult<{ id: number }>> {
  const me = await requireRole("admin");
  const parsed = promoterSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  if (id !== undefined && !idSchema.safeParse(id).success) return notFound("ese folletero");

  let savedId: number | null;
  try {
    savedId = await promoters.savePromoterRow(parsed.data, id);
  } catch (err) {
    return failure(err, { action: "savePromoter", actorId: me.id, promoterId: id });
  }
  if (savedId === null) return notFound("ese folletero");
  refresh();
  return { ok: true, data: { id: savedId } };
}

export async function setPromoterActive(id: number, active: boolean): Promise<ActionResult> {
  const me = await requireRole("admin");
  if (!idSchema.safeParse(id).success) return notFound("ese folletero");
  if (typeof active !== "boolean") return { ok: false, message: "Revisá los datos e intentá de nuevo." };

  try {
    if (!(await promoters.setPromoterRowActive(id, active))) return notFound("ese folletero");
  } catch (err) {
    return failure(err, { action: "setPromoterActive", actorId: me.id, promoterId: id });
  }
  refresh();
  return { ok: true, data: undefined };
}

/** El único monto que viaja es `expectedCents`: la base suma lo pendiente y, si no coincide, devuelve `amount_changed`. */
export async function payPromoter(input: PayoutInput): Promise<ActionResult<{ id: number }>> {
  const me = await requireRole("admin");
  const parsed = payoutSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  let id: number;
  try {
    id = await promoters.payPromoter(parsed.data);
  } catch (err) {
    return rpcFailure(err, { action: "payPromoter", actorId: me.id, promoterId: parsed.data.payeeId }, FIELD_OF_CODE);
  }
  refresh();
  return { ok: true, data: { id } };
}

export async function voidPromoterPayment(id: number, input: VoidGuidePaymentInput): Promise<ActionResult> {
  const me = await requireRole("admin");
  if (!idSchema.safeParse(id).success) return notFound("ese pago");
  const parsed = voidGuidePaymentSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  try {
    await promoters.voidPayment(id, parsed.data.reason);
  } catch (err) {
    return failure(err, { action: "voidPromoterPayment", actorId: me.id, paymentId: id });
  }
  refresh();
  return { ok: true, data: undefined };
}
