"use client";

import { voidGuidePayment } from "@/controllers/guides.actions";
import { voidPromoterPayment } from "@/controllers/promoters.actions";
import { formatDayLong } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { VoidDialog } from "@/views/shared/void-dialog";
import type { SettlementKind } from "./settlement-kind";

const VOID = { guide: voidGuidePayment, promoter: voidPromoterPayment } as const;
const UNITS = { guide: "bajadas", promoter: "comisiones" } as const;

/** Anular un pago a un guía o a un folletero: pide el motivo y dice qué pasa. El pago no se borra, queda tachado con su motivo. */
export function VoidPaymentButton({ kind, paymentId, amountCents, paidOn }: { kind: SettlementKind; paymentId: number; amountCents: number; paidOn: string }) {
  return (
    <VoidDialog
      action={(input) => VOID[kind](paymentId, input)}
      triggerLabel="Anular pago"
      title="Anular este pago"
      description={`El pago de ${formatMoney(amountCents)} del ${formatDayLong(paidOn)} queda en el historial, tachado y con tu motivo. Sus ${UNITS[kind]} vuelven a estar pendientes.`}
      successMessage={`Pago anulado. Sus ${UNITS[kind]} volvieron a quedar pendientes.`}
    />
  );
}
