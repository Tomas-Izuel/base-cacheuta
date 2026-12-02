import { getIncome } from "@/controllers/finance.controller";
import { IncomeView } from "@/views/finance/income-view";

export const metadata = { title: "Ingresos" };

export default async function IncomePage({ searchParams }: PageProps<"/balance/ingresos">) {
  const { period, filters, list, pageCount, activities } = await getIncome(await searchParams);
  return <IncomeView data={{ period, filters, list, pageCount, activities }} />;
}
