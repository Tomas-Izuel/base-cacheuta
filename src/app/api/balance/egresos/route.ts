// CSV de egresos para Excel. Solo admin (lo verifica el controller). Una lectura: se descarga con un enlace común.
import { expensesCsv } from "@/controllers/finance.controller";
import { csvResponse } from "@/lib/csv";

export async function GET(request: Request) {
  return csvResponse(await expensesCsv(Object.fromEntries(new URL(request.url).searchParams)));
}
