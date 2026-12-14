// Balance: una función por RPC. Las sumas, el resultado, el margen, las series y los totales de las
// listas los calcula la base (`private.income_entries` / `expense_entries`): acá no se suma nada.
// Los errores (not_authorized, future_date, expense_already_voided…) suben tal cual como error de RPC.
import "server-only";
import type { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { expenseSchema } from "./finance.schema";
import type { ExpenseCategory, ExpenseList, FinanceSummary, IncomeList, PaymentMethod, Period, PromoPerformance } from "./types";

/** `activityId` null = todas; con una, todo el resumen es solo de ella (sin los gastos generales). */
export async function financeSummary({ from, to }: Period, activityId: number | null = null): Promise<FinanceSummary> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("finance_summary", { p_from: from, p_to: to, p_activity_id: activityId ?? undefined });
  if (error) throw error;
  return data as unknown as FinanceSummary;
}

/** Una entrada por promo activa o con reservas en el período o en el anterior; sumas y comparación las hace la base. */
export async function promoPerformance({ from, to }: Period): Promise<PromoPerformance[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("promo_performance", { p_from: from, p_to: to });
  if (error) throw error;
  return data as unknown as PromoPerformance[];
}

/** `limit` null = todos los renglones (el CSV). Los anulados vienen con `voided` y no suman en `collectedCents`. */
export async function incomeList(q: {
  period: Period;
  activityId: number | null;
  method: PaymentMethod | null;
  limit: number | null;
  offset: number;
}): Promise<IncomeList> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("income_list", {
    p_from: q.period.from,
    p_to: q.period.to,
    p_activity_id: q.activityId as number,
    p_method: q.method as string,
    p_limit: q.limit as number,
    p_offset: q.offset,
  });
  if (error) throw error;
  return data as unknown as IncomeList;
}

/** `activityId`: null = todas, 0 = solo los generales (sin actividad). */
export async function expenseList(q: {
  period: Period;
  category: ExpenseCategory | null;
  activityId: number | null;
  limit: number | null;
  offset: number;
}): Promise<ExpenseList> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("expense_list", {
    p_from: q.period.from,
    p_to: q.period.to,
    p_category: q.category as string,
    p_activity_id: q.activityId as number,
    p_limit: q.limit as number,
    p_offset: q.offset,
  });
  if (error) throw error;
  return data as unknown as ExpenseList;
}

/** Devuelve el id del egreso. La fecha futura la rechaza la base (`future_date`) con el reloj argentino. */
export async function addExpense(v: z.output<typeof expenseSchema>): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("add_expense", {
    p_spent_on: v.spentOn,
    p_category: v.category,
    p_amount_cents: v.amount,
    p_detail: v.detail as string,
    p_activity_id: v.activityId as number,
  });
  if (error) throw error;
  return data;
}

/** Un egreso no se edita ni se borra: se anula con motivo, y es definitivo. */
export async function voidExpense(id: number, reason: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("void_expense", { p_expense_id: id, p_reason: reason });
  if (error) throw error;
}
