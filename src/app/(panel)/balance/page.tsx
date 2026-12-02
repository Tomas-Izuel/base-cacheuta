import { getBalance } from "@/controllers/finance.controller";
import { ResultsView } from "@/views/finance/results-view";

export const metadata = { title: "Balance" };

export default async function BalancePage({ searchParams }: PageProps<"/balance">) {
  const { summary, activityId, activities } = await getBalance(await searchParams);
  return <ResultsView summary={summary} activityId={activityId} activities={activities} />;
}
