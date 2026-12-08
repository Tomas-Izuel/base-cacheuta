"use server";

import { refresh } from "next/cache";
import { DomainError } from "@/lib/errors";
import * as guides from "@/models/guides.model";
import {
  guideDayCountsSchema,
  guideSchema,
  payoutSchema,
  voidGuidePaymentSchema,
  type GuideDayCountsInput,
  type GuideInput,
  type PayoutInput,
  type VoidGuidePaymentInput,
} from "@/models/guides.schema";
import type { ActionResult } from "@/models/types";
import { findAppUser } from "@/models/users.model";
import { failure, fieldError, idSchema, invalidInput, notFound, rpcFailure as rpcFailureWith } from "./action-result";
import { requireRole } from "./session.controller";

const USER_TAKEN = "Ese usuario ya está vinculado a otro guía";

// Errores de dominio de las RPC que la pantalla muestra debajo de un campo.
const FIELD_OF_CODE: Record<string, string> = {
  future_payment_date: "paidOn",
  user_not_linkable: "userId",
  payout_account_missing: "method",
};

const rpcFailure = (err: unknown, context: Record<string, unknown>) => rpcFailureWith(err, context, FIELD_OF_CODE);

export async function saveGuide(input: GuideInput, id?: number): Promise<ActionResult<{ id: number }>> {
  const me = await requireRole("admin");
  const context = { action: "saveGuide", actorId: me.id, guideId: id };

  const parsed = guideSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  if (id !== undefined && !idSchema.safeParse(id).success) return notFound("ese guía");

  if (parsed.data.userId) {
    // Activo y de rol guía o jefe de guías; que no esté tomado por otro guía lo garantiza la base (unique).
    const user = await findAppUser(parsed.data.userId).catch((err) => err as Error);
    if (user instanceof Error) return failure(user, context);
    if (!user || !user.active || (user.role !== "guide" && user.role !== "guide_lead")) {
      return fieldError("userId", new DomainError("user_not_linkable").message);
    }
  }

  let savedId: number | null;
  try {
    savedId = await guides.saveGuideRow(parsed.data, id);
  } catch (err) {
    const e = err as { code?: string; message?: string };
    if (e?.code === "23505" && e.message?.includes('"guides_user_id_key"')) return fieldError("userId", USER_TAKEN);
    return rpcFailure(err, context);
  }
  if (savedId === null) return notFound("ese guía");
  refresh();
  return { ok: true, data: { id: savedId } };
}

export async function setGuideActive(id: number, active: boolean): Promise<ActionResult> {
  const me = await requireRole("admin");
  if (!idSchema.safeParse(id).success) return notFound("ese guía");
  if (typeof active !== "boolean") return { ok: false, message: "Revisá los datos e intentá de nuevo." };

  try {
    if (!(await guides.setGuideRowActive(id, active))) return notFound("ese guía");
  } catch (err) {
    return failure(err, { action: "setGuideActive", actorId: me.id, guideId: id });
  }
  refresh();
  return { ok: true, data: undefined };
}

/**
 * Guarda los totales del día de un guía. `runs` de cada actividad incluye lo ya pagado: la base calcula el
 * pendiente y nunca toca lo pagado. Los errores de una actividad (`count_closed`, `activity_inactive`,
 * `rate_not_set`) vuelven bajo `counts.<i>.runs`; el resto, sin campo (el diálogo no tiene esos inputs).
 */
export async function setGuideDayCounts(input: GuideDayCountsInput): Promise<ActionResult> {
  const me = await requireRole("admin");
  const parsed = guideDayCountsSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  try {
    await guides.setDayCounts(parsed.data);
  } catch (err) {
    const result = failure(err, { action: "setGuideDayCounts", actorId: me.id, guideId: parsed.data.guideId });
    if (result.ok) return result;
    const activityId = (result.detail as { activityId?: number } | undefined)?.activityId;
    const index = parsed.data.counts.findIndex((c) => c.activityId === activityId);
    return index < 0 ? result : { ...result, fieldErrors: { [`counts.${index}.runs`]: [result.message] } };
  }
  refresh();
  return { ok: true, data: undefined };
}

/** El único monto que viaja es `expectedCents`: la base suma el pendiente y, si no coincide, devuelve `amount_changed`. */
export async function payGuide(input: PayoutInput): Promise<ActionResult<{ id: number }>> {
  const me = await requireRole("admin");
  const parsed = payoutSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  let id: number;
  try {
    id = await guides.payGuide(parsed.data);
  } catch (err) {
    return rpcFailure(err, { action: "payGuide", actorId: me.id, guideId: parsed.data.payeeId });
  }
  refresh();
  return { ok: true, data: { id } };
}

export async function voidGuidePayment(id: number, input: VoidGuidePaymentInput): Promise<ActionResult> {
  const me = await requireRole("admin");
  if (!idSchema.safeParse(id).success) return notFound("ese pago");
  const parsed = voidGuidePaymentSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  try {
    await guides.voidPayment(id, parsed.data.reason);
  } catch (err) {
    return rpcFailure(err, { action: "voidGuidePayment", actorId: me.id, paymentId: id });
  }
  refresh();
  return { ok: true, data: undefined };
}
