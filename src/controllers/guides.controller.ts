import "server-only";
import { isCalendarDate } from "@/lib/dates";
import * as guides from "@/models/guides.model";
import { listActivities } from "@/models/settings.model";
import type { Guide, GuideDay, GuidePaymentRow, GuideSettlement, GuideSettlementTotals } from "@/models/types";
import { requireRole } from "./session.controller";

const PAYMENTS_PER_GUIDE = 50;

/** Todos los guías (activos primero) y los usuarios de rol guía que todavía no tienen guía vinculado. */
export async function listGuides(): Promise<{
  guides: (Guide & { userName: string | null })[];
  linkableUsers: { id: string; fullName: string }[];
}> {
  await requireRole("admin");
  const [all, users] = await Promise.all([guides.listGuides(), guides.listGuideRoleUsers()]);
  const linked = new Set(all.map((g) => g.userId));
  return { guides: all, linkableUsers: users.filter((u) => !linked.has(u.id)) };
}

/** Una tarjeta por guía (activos y desactivados con bajadas ese día) + las actividades que se ofrecen para cargar. */
export async function getGuideCounts(date: string): Promise<{
  guides: GuideDay[];
  activities: { id: number; name: string; guideRateCents: number }[];
}> {
  await requireRole("admin");
  if (!isCalendarDate(date)) throw new Error("Fecha inválida");
  const [totals, allGuides, allActivities] = await Promise.all([
    guides.dayTotals(date),
    guides.listGuides(),
    listActivities(),
  ]);
  const byGuide = new Map(totals.map((t) => [t.guideId, t]));
  return {
    guides: allGuides
      // Un desactivado solo se ofrece si tiene algo ese día (para poder corregirlo); conserva su historial.
      .filter((g) => g.active || byGuide.has(g.id))
      .map((g) => {
        const t = byGuide.get(g.id);
        return {
          guideId: g.id,
          fullName: g.fullName,
          active: g.active,
          runs: t?.runs ?? 0,
          subtotalCents: t?.subtotalCents ?? 0,
          lines: t?.activities ?? [],
        };
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName, "es")),
    activities: allActivities
      .filter((a) => a.active && a.guideRateCents > 0)
      .map((a) => ({ id: a.id, name: a.name, guideRateCents: a.guideRateCents })),
  };
}

/** Lo pendiente de cada guía hasta la fecha, sus totales y, de una sola lectura, sus últimos pagos (los 50 más recientes de cada uno). */
export async function getSettlement(until: string): Promise<{
  settlement: GuideSettlement[];
  totals: GuideSettlementTotals;
  payments: Record<number, GuidePaymentRow[]>;
}> {
  await requireRole("admin");
  if (!isCalendarDate(until)) throw new Error("Fecha inválida");
  const [settlement, totals] = await Promise.all([guides.guideSettlement(until), guides.guideSettlementTotals(until)]);
  const payments: Record<number, GuidePaymentRow[]> = {};
  for (const p of await guides.listPaymentsByGuides(settlement.map((g) => g.guideId))) {
    const list = (payments[p.guideId] ??= []);
    if (list.length < PAYMENTS_PER_GUIDE) list.push(p);
  }
  return { settlement, totals, payments };
}
