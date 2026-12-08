import "server-only";
import { isCalendarDate } from "@/lib/dates";
import * as promoters from "@/models/promoters.model";
import type { Promoter, PromoterPaymentRow, PromoterSettlement, PromoterSettlementTotals } from "@/models/types";
import { requireRole } from "./session.controller";

const PAYMENTS_PER_PROMOTER = 50;

/** Todos los folleteros, activos primero. */
export async function listPromoters(): Promise<Promoter[]> {
  await requireRole("admin");
  return promoters.listPromoters();
}

/** Lo pendiente de cada folletero hasta la fecha, sus totales y, de una sola lectura, sus últimos pagos (los 50 más recientes de cada uno). */
export async function getPromoterSettlement(until: string): Promise<{
  settlement: PromoterSettlement[];
  totals: PromoterSettlementTotals;
  payments: Record<number, PromoterPaymentRow[]>;
}> {
  await requireRole("admin");
  if (!isCalendarDate(until)) throw new Error("Fecha inválida");
  const [settlement, totals] = await Promise.all([promoters.promoterSettlement(until), promoters.promoterSettlementTotals(until)]);
  const payments: Record<number, PromoterPaymentRow[]> = {};
  for (const p of await promoters.listPaymentsByPromoters(settlement.map((s) => s.promoterId))) {
    const list = (payments[p.promoterId] ??= []);
    if (list.length < PAYMENTS_PER_PROMOTER) list.push(p);
  }
  return { settlement, totals, payments };
}
