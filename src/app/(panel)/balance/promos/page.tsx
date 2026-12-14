import { getPromoPerformance } from "@/controllers/finance.controller";
import { PromosPerformanceView } from "@/views/finance/promos-view";

export const metadata = { title: "Promos" };

export default async function PromosBalancePage({ searchParams }: PageProps<"/balance/promos">) {
  const { promos } = await getPromoPerformance(await searchParams);
  return <PromosPerformanceView promos={promos} />;
}
