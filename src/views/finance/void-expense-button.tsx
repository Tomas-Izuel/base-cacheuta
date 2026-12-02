"use client";

import { voidExpense } from "@/controllers/finance.actions";
import { formatDayLong } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { VoidDialog } from "@/views/shared/void-dialog";

/** Anular un egreso cargado a mano: queda en la lista tachado y con su motivo, y deja de contar. */
export function VoidExpenseButton({ id, amountCents, date }: { id: number; amountCents: number; date: string }) {
  return (
    <VoidDialog
      action={(input) => voidExpense(id, input)}
      triggerLabel="Anular"
      title="Anular este egreso"
      description={`El egreso de ${formatMoney(amountCents)} del ${formatDayLong(date)} queda en la lista, tachado y con tu motivo, y deja de contar en el resultado.`}
      successMessage="Egreso anulado. Quedó en la lista, tachado."
    />
  );
}
