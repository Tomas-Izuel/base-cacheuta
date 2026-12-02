"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import * as finance from "@/models/finance.model";
import { expenseSchema, voidExpenseSchema, type ExpenseInput, type VoidExpenseInput } from "@/models/finance.schema";
import type { ActionResult } from "@/models/types";
import { failure, invalidInput } from "./action-result";
import { requireRole } from "./session.controller";

const idSchema = z.number().int().positive();

export async function addExpense(input: ExpenseInput): Promise<ActionResult<{ id: number }>> {
  const me = await requireRole("admin");
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  let id: number;
  try {
    id = await finance.addExpense(parsed.data);
  } catch (err) {
    const result = failure(err, { action: "addExpense", actorId: me.id });
    // Reloj del navegador corrido: la base ve una fecha futura; el mensaje va bajo la fecha.
    return !result.ok && result.code === "future_date" ? { ...result, fieldErrors: { spentOn: [result.message] } } : result;
  }
  refresh();
  return { ok: true, data: { id } };
}

export async function voidExpense(id: number, input: VoidExpenseInput): Promise<ActionResult> {
  const me = await requireRole("admin");
  if (!idSchema.safeParse(id).success) return { ok: false, message: "No encontramos ese egreso. Recargá la página." };
  const parsed = voidExpenseSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  try {
    await finance.voidExpense(id, parsed.data.reason);
  } catch (err) {
    return failure(err, { action: "voidExpense", actorId: me.id, expenseId: id });
  }
  refresh();
  return { ok: true, data: undefined };
}
