// Folleteros y sus pagos. Solo admin (RLS + chequeo dentro de cada RPC). Folleteros: escritura directa con la
// sesión. Liquidación y pagos: SOLO por RPC (la base suma lo pendiente y marca las reservas). Mismos
// criterios que guides.model.ts; los errores suben tal cual para que la action los traduzca.
import "server-only";
import type { z } from "zod";
import type { Tables } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";
import type { payoutSchema } from "./guides.schema";
import type { promoterSchema } from "./promoters.schema";
import type { CommissionMode, GuidePaymentMethod, Promoter, PromoterPaymentRow, PromoterSettlement, PromoterSettlementTotals } from "./types";

// Hoy hay un puñado de folleteros; el tope evita que PostgREST trunque en silencio.
const LIST_LIMIT = 200;
// Los pagos se muestran de a 50, los más recientes.
const PAYMENTS_LIMIT = 50;

const toPromoter = (r: Tables<"promoters">): Promoter => ({
  id: r.id,
  fullName: r.full_name,
  phone: r.phone,
  payoutAccount: r.payout_account,
  commissionMode: r.commission_mode as CommissionMode,
  commissionValue: r.commission_value,
  active: r.active,
});

/** Activos primero, después por nombre. */
export async function listPromoters(): Promise<Promoter[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("promoters")
    .select("*")
    .order("active", { ascending: false })
    .order("full_name")
    .order("id")
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data.map(toPromoter);
}

/** Crea (sin id) o actualiza. Devuelve el id, o null si el id a actualizar no existe. */
export async function savePromoterRow(v: z.output<typeof promoterSchema>, id?: number): Promise<number | null> {
  const supabase = await createClient();
  const values = {
    full_name: v.fullName,
    phone: v.phone,
    payout_account: v.payoutAccount,
    commission_mode: v.commissionMode,
    commission_value: v.commissionValue,
  };
  const { data, error } =
    id === undefined
      ? await supabase.from("promoters").insert(values).select("id").single()
      : await supabase.from("promoters").update(values).eq("id", id).select("id").maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

/** Activar o desactivar. false = no existe. Un folletero nunca se borra. */
export async function setPromoterRowActive(id: number, active: boolean): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("promoters").update({ active }).eq("id", id).select("id");
  if (error) throw error;
  return data.length > 0;
}

/** Pagos de varios folleteros en una sola lectura, los más recientes primero. Tope total: PAYMENTS_LIMIT por folletero. */
export async function listPaymentsByPromoters(promoterIds: number[]): Promise<PromoterPaymentRow[]> {
  if (promoterIds.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("promoter_payments")
    .select(
      "id, promoter_id, period_to, paid_on, method, amount_cents, payout_account, notes, created_at, voided_at, void_reason, creator:app_users!promoter_payments_created_by_fkey(full_name), voider:app_users!promoter_payments_voided_by_fkey(full_name)",
    )
    .in("promoter_id", promoterIds)
    .order("paid_on", { ascending: false })
    .order("id", { ascending: false })
    .limit(PAYMENTS_LIMIT * promoterIds.length);
  if (error) throw error;
  return data.map((r) => ({
    id: r.id,
    promoterId: r.promoter_id,
    periodTo: r.period_to,
    paidOn: r.paid_on,
    method: r.method as GuidePaymentMethod,
    amountCents: r.amount_cents,
    payoutAccount: r.payout_account,
    notes: r.notes,
    createdAt: r.created_at,
    voidedAt: r.voided_at,
    voidReason: r.void_reason,
    createdByName: r.creator?.full_name ?? null,
    voidedByName: r.voider?.full_name ?? null,
  }));
}

export async function promoterSettlement(until: string): Promise<PromoterSettlement[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("promoter_settlement", { p_until: until });
  if (error) throw error;
  return data as unknown as PromoterSettlement[];
}

export async function promoterSettlementTotals(until: string): Promise<PromoterSettlementTotals> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("promoter_settlement_totals", { p_until: until });
  if (error) throw error;
  return data as unknown as PromoterSettlementTotals;
}

export async function payPromoter(v: z.output<typeof payoutSchema>): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("pay_promoter", {
    p_promoter_id: v.payeeId,
    p_period_to: v.periodTo,
    p_paid_on: v.paidOn,
    p_method: v.method,
    p_expected_cents: v.expectedCents,
    // Los tipos generados no marcan los argumentos opcionales de la RPC como nulos; la base acepta null.
    p_notes: v.notes as string,
  });
  if (error) throw error;
  return data;
}

export async function voidPayment(id: number, reason: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("void_promoter_payment", { p_payment_id: id, p_reason: reason });
  if (error) throw error;
}
