"use client";

import { useState, useTransition } from "react";
import { FileText } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getReceiptUrl, voidPayment } from "@/controllers/payments.actions";
import { formatDayLong } from "@/lib/dates";
import { voidPaymentSchema, PAYMENT_METHOD_LABELS } from "@/models/payments.schema";
import type { Payment } from "@/models/types";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";
import { FormAlert } from "@/views/shared/form-alert";
import { Money } from "@/views/shared/money";

/** Pagos de la reserva. Los anulados quedan a la vista, tachados y con el motivo: la plata no se borra. */
export function PaymentList({ payments }: { payments: Payment[] }) {
  const [target, setTarget] = useState<Payment | null>(null);
  const [reason, setReason] = useState("");
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [receiptPending, startReceipt] = useTransition();

  function close() {
    setTarget(null);
    setReason("");
    setReasonError(null);
  }

  function confirmVoid() {
    if (!target) return;
    const parsed = voidPaymentSchema.safeParse({ reason });
    if (!parsed.success) return setReasonError(parsed.error.issues[0].message);
    setReasonError(null);
    startTransition(async () => {
      const result = await voidPayment(target.id, parsed.data);
      if (result.ok) {
        toast.success("El pago quedó anulado. Sigue en la lista, tachado.");
        return close();
      }
      const fieldError = result.fieldErrors?.reason?.[0];
      if (fieldError) return setReasonError(fieldError);
      close();
      setError(result.message);
    });
  }

  function openReceipt(id: number) {
    setError(null);
    // La pestaña se abre antes del await: Safari (iPad) bloquea las que se abren después.
    const tab = window.open("about:blank", "_blank");
    startReceipt(async () => {
      const result = await getReceiptUrl(id);
      if (result.ok && tab) {
        // La URL firmada dura 60 segundos: se usa al instante y no se guarda.
        tab.opener = null;
        tab.location.href = result.data.url;
        return;
      }
      tab?.close();
      setError(result.ok ? "Tu navegador bloqueó la pestaña. Permitila y probá de nuevo." : result.message);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <FormAlert message={error} />
      <ul className="divide-y divide-border">
        {payments.map((p) => {
          const voided = p.voidedAt !== null;
          const discount = p.coveredCents - p.collectedCents;
          return (
            <li key={p.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 flex-col gap-1">
                <p className={voided ? "text-muted-foreground line-through" : undefined}>
                  <span className="font-semibold first-letter:uppercase">{formatDayLong(p.paidOn)}</span>
                  <span className="mx-2" aria-hidden>
                    ·
                  </span>
                  <span className="font-medium">{PAYMENT_METHOD_LABELS[p.method]}</span>
                  {p.accountLabel && <span> a {p.accountLabel}</span>}
                </p>
                <p className="text-muted-foreground">
                  {p.createdByName ? `Lo cargó ${p.createdByName}` : "Cargado desde el sistema"}
                  {p.notes ? `. ${p.notes}` : ""}
                </p>
                {voided && (
                  <p className="flex flex-wrap items-baseline gap-2">
                    <Badge variant="muted">Anulado</Badge>
                    <span>
                      {p.voidReason}
                      {p.voidedByName && <span className="text-muted-foreground"> · Lo anuló {p.voidedByName}</span>}
                    </span>
                  </p>
                )}
                <div className="mt-1 flex flex-wrap gap-2">
                  {p.hasReceipt && (
                    <Button variant="outline" disabled={receiptPending} onClick={() => openReceipt(p.id)}>
                      <FileText aria-hidden />
                      Ver comprobante
                    </Button>
                  )}
                  {!voided && (
                    <Button variant="destructive" onClick={() => setTarget(p)}>
                      Anular pago
                    </Button>
                  )}
                </div>
              </div>

              <dl
                className={`grid shrink-0 grid-cols-[auto_auto] items-baseline justify-end gap-x-4 max-sm:self-end gap-y-0.5 sm:text-right ${voided ? "text-muted-foreground line-through" : ""}`}
              >
                <dt className="text-muted-foreground">Cubre</dt>
                <dd className="text-right">
                  <Money cents={p.coveredCents} />
                </dd>
                {discount > 0 && (
                  <>
                    <dt className="text-muted-foreground">Descuento {p.discountPercent}%</dt>
                    <dd className="text-right">
                      <Money cents={discount} />
                    </dd>
                  </>
                )}
                <dt className="font-medium">Cobrado</dt>
                <dd className="text-right text-lg font-semibold">
                  <Money cents={p.collectedCents} />
                </dd>
              </dl>
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={target !== null}
        onOpenChange={(open) => !open && close()}
        title="¿Anular este pago?"
        description="El pago no se borra: queda en la lista tachado, con el motivo, y el saldo de la reserva vuelve a subir por lo que cubría."
        confirmLabel="Anular pago"
        destructive
        pending={pending}
        onConfirm={confirmVoid}
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="void-reason">Motivo (obligatorio)</Label>
          <Textarea
            id="void-reason"
            value={reason}
            maxLength={300}
            aria-invalid={reasonError !== null}
            aria-describedby={reasonError ? "void-reason-error" : undefined}
            onChange={(e) => {
              setReason(e.target.value);
              setReasonError(null);
            }}
          />
          {reasonError && <FieldError id="void-reason-error">{reasonError}</FieldError>}
        </div>
      </ConfirmDialog>
    </div>
  );
}
