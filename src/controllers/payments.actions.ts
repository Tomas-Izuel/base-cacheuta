"use server";

import { refresh } from "next/cache";
import { formatMoney } from "@/lib/money";
import * as payments from "@/models/payments.model";
import { paymentSchema, voidPaymentSchema, type VoidPaymentInput } from "@/models/payments.schema";
import type { ActionResult } from "@/models/types";
import { receiptStorage } from "@/services/storage/receipts";
import { failure, idSchema, invalidInput, notFound, rpcFailure } from "./action-result";
import { requireRole } from "./session.controller";

// Errores del RPC que la vista muestra debajo de su input.
const FIELD_BY_CODE: Record<string, string> = {
  account_required: "accountId",
  future_payment_date: "paidOn",
  invalid_discount: "discountValue",
  promoter_inactive: "promoterId",
  commission_already_set: "promoterId",
};

function paymentFailure(err: unknown, context: Record<string, unknown>): ActionResult<never> {
  const result = rpcFailure(err, context, FIELD_BY_CODE);
  if (result.ok || !result.code) return result;

  if (result.code === "exceeds_balance") {
    const balance = (result.detail as { balance?: number } | undefined)?.balance;
    if (typeof balance === "number") {
      const message = `El saldo es ${formatMoney(balance)}. Cargá un monto igual o menor.`;
      return { ...result, message, fieldErrors: { covered: [message] } };
    }
  }
  return result;
}

const text = (formData: FormData, key: string) => {
  const v = formData.get(key);
  return typeof v === "string" ? v : "";
};

export async function registerPayment(bookingId: number, formData: FormData): Promise<ActionResult<{ id: number }>> {
  const me = await requireRole("admin");
  if (!idSchema.safeParse(bookingId).success) return notFound("esa reserva");

  const file = formData.get("receipt");
  const parsed = paymentSchema.safeParse({
    paidOn: text(formData, "paidOn"),
    method: text(formData, "method"),
    accountId: text(formData, "accountId"),
    covered: text(formData, "covered"),
    hasDiscount: ["true", "on"].includes(text(formData, "hasDiscount")),
    discountMode: text(formData, "discountMode"),
    discountValue: text(formData, "discountValue"),
    hasCommission: ["true", "on"].includes(text(formData, "hasCommission")),
    promoterId: text(formData, "promoterId"),
    // Un input de archivo vacío llega como un File de 0 bytes.
    receipt: file instanceof File && file.size > 0 ? file : null,
    notes: text(formData, "notes"),
  });
  if (!parsed.success) return invalidInput(parsed.error);

  const context = { action: "registerPayment", actorId: me.id, bookingId };
  let id: number;
  try {
    // shortcut: si el RPC falla después de subir, queda un archivo huérfano en el bucket privado.
    // Se acepta en E1 (00-architecture.md 7.8); se revisa en la entrega 4.
    const receiptPath = parsed.data.receipt ? await receiptStorage.upload(parsed.data.receipt) : null;
    id = await payments.insertPayment(bookingId, parsed.data, receiptPath);
  } catch (err) {
    return paymentFailure(err, context);
  }
  refresh();
  return { ok: true, data: { id } };
}

export async function voidPayment(paymentId: number, input: VoidPaymentInput): Promise<ActionResult> {
  const me = await requireRole("admin");
  if (!idSchema.safeParse(paymentId).success) return notFound("ese pago");
  const parsed = voidPaymentSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  try {
    await payments.voidPaymentRow(paymentId, parsed.data.reason);
  } catch (err) {
    return failure(err, { action: "voidPayment", actorId: me.id, paymentId });
  }
  refresh();
  return { ok: true, data: undefined };
}

/** URL firmada de 60 segundos, pedida al abrir el comprobante. Nunca se guarda ni se loguea. */
export async function getReceiptUrl(paymentId: number): Promise<ActionResult<{ url: string }>> {
  const me = await requireRole("admin");
  if (!idSchema.safeParse(paymentId).success) return notFound("ese pago");

  try {
    const path = await payments.findReceiptPath(paymentId);
    if (!path) return notFound("el comprobante de ese pago");
    return { ok: true, data: { url: await receiptStorage.signedUrl(path) } };
  } catch (err) {
    return failure(err, { action: "getReceiptUrl", actorId: me.id, paymentId });
  }
}
