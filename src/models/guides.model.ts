// Guías, conteos de bajadas y pagos a guías. Solo admin (RLS + chequeo dentro de cada RPC).
// Guías: escritura directa con la sesión. Conteos y pagos: SOLO por RPC (la base congela la tarifa,
// suma el pendiente y cierra los conteos). Los errores suben tal cual para que la action los traduzca.
import "server-only";
import type { z } from "zod";
import type { Tables } from "@/lib/database.types";
import { createClient } from "@/lib/supabase/server";
import type { guideDayCountsSchema, guideSchema, payoutSchema } from "./guides.schema";
import type { Guide, GuideDayLine, GuidePaymentMethod, GuidePaymentRow, GuideSettlement, GuideSettlementTotals } from "./types";

// Hoy hay un puñado de guías y de usuarios; el tope evita que PostgREST trunque en silencio.
const LIST_LIMIT = 200;
// Los pagos se muestran de a 50, los más recientes.
const PAYMENTS_LIMIT = 50;


const toGuide = (r: Pick<Tables<"guides">, "id" | "full_name" | "phone" | "payout_account" | "user_id" | "active">): Guide => ({
  id: r.id,
  fullName: r.full_name,
  phone: r.phone,
  payoutAccount: r.payout_account,
  userId: r.user_id,
  active: r.active,
});

/** Activos primero, después por nombre; con el nombre del usuario vinculado (FK `guides_user_id_fkey`). */
export async function listGuides(): Promise<(Guide & { userName: string | null })[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("guides")
    .select("id, full_name, phone, payout_account, user_id, active, app_users!guides_user_id_fkey(full_name)")
    .order("active", { ascending: false })
    .order("full_name")
    .order("id")
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data.map((r) => ({ ...toGuide(r), userName: r.app_users?.full_name ?? null }));
}

/** Usuarios activos de rol guía o jefe de guías. El filtro de "sin guía vinculado" lo hace el controller. */
export async function listGuideRoleUsers(): Promise<{ id: string; fullName: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("app_users")
    .select("id, full_name")
    .eq("active", true)
    .in("role", ["guide", "guide_lead"])
    .order("full_name")
    .order("id")
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data.map((u) => ({ id: u.id, fullName: u.full_name }));
}

/** Crea (sin id) o actualiza. Devuelve el id, o null si el id a actualizar no existe. */
export async function saveGuideRow(v: z.output<typeof guideSchema>, id?: number): Promise<number | null> {
  const supabase = await createClient();
  const values = { full_name: v.fullName, phone: v.phone, payout_account: v.payoutAccount, user_id: v.userId };
  const { data, error } =
    id === undefined
      ? await supabase.from("guides").insert(values).select("id").single()
      : await supabase.from("guides").update(values).eq("id", id).select("id").maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

/** Activar o desactivar. false = no existe. Un guía nunca se borra. */
export async function setGuideRowActive(id: number, active: boolean): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("guides").update({ active }).eq("id", id).select("id");
  if (error) throw error;
  return data.length > 0;
}

/** Pagos de varios guías en una sola lectura, los más recientes primero. Tope total: PAYMENTS_LIMIT por guía. */
export async function listPaymentsByGuides(guideIds: number[]): Promise<GuidePaymentRow[]> {
  if (guideIds.length === 0) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("guide_payments")
    .select(
      "id, guide_id, period_to, paid_on, method, amount_cents, payout_account, notes, created_at, voided_at, void_reason, creator:app_users!guide_payments_created_by_fkey(full_name), voider:app_users!guide_payments_voided_by_fkey(full_name)",
    )
    .in("guide_id", guideIds)
    .order("paid_on", { ascending: false })
    .order("id", { ascending: false })
    .limit(PAYMENTS_LIMIT * guideIds.length);
  if (error) throw error;
  return data.map((r) => ({
    id: r.id,
    guideId: r.guide_id,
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

export async function guideSettlement(until: string): Promise<GuideSettlement[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("guide_settlement", { p_until: until });
  if (error) throw error;
  return data as unknown as GuideSettlement[];
}

export async function guideSettlementTotals(until: string): Promise<GuideSettlementTotals> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("guide_settlement_totals", { p_until: until });
  if (error) throw error;
  return data as unknown as GuideSettlementTotals;
}

/** Guarda los totales del día de un guía en una transacción. La base congela la tarifa y no toca lo pagado. */
export async function setDayCounts(v: z.output<typeof guideDayCountsSchema>): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_guide_day_counts", {
    p_guide_id: v.guideId,
    p_work_date: v.workDate,
    p_counts: v.counts,
  });
  if (error) throw error;
}

export async function payGuide(v: z.output<typeof payoutSchema>): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("pay_guide", {
    p_guide_id: v.payeeId,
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
  const { error } = await supabase.rpc("void_guide_payment", { p_payment_id: id, p_reason: reason });
  if (error) throw error;
}

/** Por guía, sus bajadas y plata del día y una línea por actividad, sumadas por la base. */
export async function dayTotals(
  date: string,
): Promise<{ guideId: number; runs: number; subtotalCents: number; activities: GuideDayLine[] }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("guide_day_totals", { p_date: date });
  if (error) throw error;
  return data as unknown as { guideId: number; runs: number; subtotalCents: number; activities: GuideDayLine[] }[];
}
