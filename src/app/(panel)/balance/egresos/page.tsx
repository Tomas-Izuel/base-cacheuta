import { getExpenses } from "@/controllers/finance.controller";
import { ExpensesView } from "@/views/finance/expenses-view";

export const metadata = { title: "Egresos" };

export default async function ExpensesPage({ searchParams }: PageProps<"/balance/egresos">) {
  const { period, filters, list, pageCount, activities } = await getExpenses(await searchParams);
  return <ExpensesView data={{ period, filters, list, pageCount, activities }} />;
}
