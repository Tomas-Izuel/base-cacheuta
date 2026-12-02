"use client";

import { voidGuidePayment } from "@/controllers/guides.actions";
import { formatDayLong } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { VoidDialog } from "@/views/shared/void-dialog";

/** Anular un pago a un guía: pide el motivo y dice qué pasa. El pago no se borra, queda tachado con su motivo. */
export function VoidPaymentButton({ paymentId, amountCents, paidOn }: { paymentId: number; amountCents: number; paidOn: string }) {
  return (
    <VoidDialog
      action={(input) => voidGuidePayment(paymentId, input)}
      triggerLabel="Anular pago"
      title="Anular este pago"
      description={`El pago de ${formatMoney(amountCents)} del ${formatDayLong(paidOn)} queda en el historial, tachado y con tu motivo. Sus bajadas vuelven a estar pendientes.`}
      successMessage="Pago anulado. Sus bajadas volvieron a quedar pendientes."
    />
  );
}
