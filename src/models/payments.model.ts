// Pagos: solo se registran y se anulan (RPC). Ningún camino edita un monto ni borra un pago.
// Lo cobrado y el saldo los calcula la base; acá no se suma ni se descuenta nada.
import "server-only";
import type { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { paymentSchema } from "./payments.schema";

type PaymentData = z.output<typeof paymentSchema>;

/** Devuelve el id del pago. Los errores de dominio (exceeds_balance, etc.) suben como error de RPC. */
export async function insertPayment(bookingId: number, data: PaymentData, receiptPath: string | null): Promise<number> {
  const supabase = await createClient();
  const { data: id, error } = await supabase.rpc("register_payment", {
    p_booking_id: bookingId,
    p_paid_on: data.paidOn,
    p_method: data.method,
    p_account_id: data.accountId as number,
    p_covered_cents: data.covered,
    p_discount_cents: data.discountCents,
    p_receipt_path: receiptPath as string,
    p_notes: data.notes as string,
    // Los tipos generados no marcan el argumento opcional como nulo; la base acepta null (sin folletero).
    p_promoter_id: data.promoterId as number,
  });
  if (error) throw error;
  return id;
}

export async function voidPaymentRow(paymentId: number, reason: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("void_payment", { p_payment_id: paymentId, p_reason: reason });
  if (error) throw error;
}

/** Ruta del comprobante; null si el pago no existe o no tiene comprobante. */
export async function findReceiptPath(paymentId: number): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("payments").select("receipt_path").eq("id", paymentId).maybeSingle();
  if (error) throw error;
  return data?.receipt_path ?? null;
}
