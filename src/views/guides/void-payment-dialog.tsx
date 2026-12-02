"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { voidGuidePayment } from "@/controllers/guides.actions";
import { formatDayLong } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { voidGuidePaymentSchema } from "@/models/guides.schema";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";
import { FormAlert } from "@/views/shared/form-alert";
import { FormField } from "@/views/shared/form-field";

/** Anular un pago a un guía: pide el motivo y dice qué pasa. El pago no se borra, queda tachado con su motivo. */
export function VoidPaymentButton({ paymentId, amountCents, paidOn }: { paymentId: number; amountCents: number; paidOn: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const close = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setReason("");
      setError(null);
      setFormError(null);
    }
  };

  const confirm = () => {
    const parsed = voidGuidePaymentSchema.safeParse({ reason });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError(null);
    setFormError(null);
    startTransition(async () => {
      const result = await voidGuidePayment(paymentId, parsed.data);
      if (result.ok) {
        toast.success("Pago anulado. Sus bajadas volvieron a quedar pendientes.");
        close(false);
      } else if (result.fieldErrors?.reason?.[0]) setError(result.fieldErrors.reason[0]);
      else setFormError(result.message);
    });
  };

  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        Anular pago
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={close}
        title="Anular este pago"
        description={`El pago de ${formatMoney(amountCents)} del ${formatDayLong(paidOn)} queda en el historial, tachado y con tu motivo. Sus bajadas vuelven a estar pendientes.`}
        confirmLabel="Anular pago"
        pending={pending}
        destructive
        onConfirm={confirm}
      >
        <FormAlert message={formError} />
        <FormField label="Motivo" error={error ?? undefined}>
          {(control) => <Textarea {...control} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />}
        </FormField>
      </ConfirmDialog>
    </>
  );
}
