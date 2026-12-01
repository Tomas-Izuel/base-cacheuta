import "server-only";
import { isCalendarDate } from "@/lib/dates";
import * as guides from "@/models/guides.model";
import { listActivities } from "@/models/settings.model";
import type { Guide, GuideCount, GuidePaymentRow, GuideSettlement } from "@/models/types";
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

/** Renglones del día + lo que se ofrece para cargar: solo guías activos y actividades activas con tarifa. */
export async function getGuideCounts(date: string): Promise<{
  counts: (GuideCount & { guideName: string })[];
  guides: { id: number; fullName: string }[];
  totals: { guideId: number; runs: number; subtotalCents: number }[];
  activities: { id: number; name: string; guideRateCents: number }[];
}> {
  await requireRole("admin");
  if (!isCalendarDate(date)) throw new Error("Fecha inválida");
  const [counts, totals, allGuides, allActivities] = await Promise.all([
    guides.listCountsByDate(date),
    guides.dayTotals(date),
    guides.listGuides(),
    listActivities(),
  ]);
  return {
    counts,
    totals,
    guides: allGuides.filter((g) => g.active).map((g) => ({ id: g.id, fullName: g.fullName })),
    activities: allActivities
      .filter((a) => a.active && a.guideRateCents > 0)
      .map((a) => ({ id: a.id, name: a.name, guideRateCents: a.guideRateCents })),
  };
}

/** Lo pendiente de cada guía hasta la fecha y, de una sola lectura, sus últimos pagos (los 50 más recientes de cada uno). */
export async function getSettlement(until: string): Promise<{
  settlement: GuideSettlement[];
  payments: Record<number, GuidePaymentRow[]>;
}> {
  await requireRole("admin");
  if (!isCalendarDate(until)) throw new Error("Fecha inválida");
  const settlement = await guides.guideSettlement(until);
  const payments: Record<number, GuidePaymentRow[]> = {};
  for (const p of await guides.listPaymentsByGuides(settlement.map((g) => g.guideId))) {
    const list = (payments[p.guideId] ??= []);
    if (list.length < PAYMENTS_PER_GUIDE) list.push(p);
  }
  return { settlement, payments };
}
