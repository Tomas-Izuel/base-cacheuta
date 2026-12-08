import { getSettlement } from "@/controllers/guides.controller";
import { getPromoterSettlement } from "@/controllers/promoters.controller";
import { requireRole } from "@/controllers/session.controller";
import { isCalendarDate, todayInArgentina } from "@/lib/dates";
import { SettlementView } from "@/views/guides/settlement-view";

export const metadata = { title: "Liquidación" };

export default async function SettlementPage({ searchParams }: PageProps<"/guias/liquidacion">) {
  await requireRole("admin");
  const today = todayInArgentina();
  const { hasta } = await searchParams;
  // Una fecha mal escrita o futura no rompe nada: se liquida hasta hoy.
  const until = typeof hasta === "string" && isCalendarDate(hasta) && hasta <= today ? hasta : today;

  const [guides, promoters] = await Promise.all([getSettlement(until), getPromoterSettlement(until)]);
  return <SettlementView data={{ until, today, guides, promoters }} />;
}
