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
import { percentText } from "@/lib/money";
import { cn } from "@/lib/utils";
import { voidPaymentSchema, PAYMENT_METHOD_LABELS } from "@/models/payments.schema";
import type { Payment } from "@/models/types";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";
import { FormAlert } from "@/views/shared/form-alert";
import { Money } from "@/views/shared/money";
import { METHOD_ICONS } from "./method-icons";

/** Pagos de la reserva (o de todo su pack: `activityByBooking` dice de qué actividad es cada uno). Los anulados quedan a la vista, con el monto tachado y el motivo: la plata no se borra. */
export function PaymentList({ payments, activityByBooking }: { payments: Payment[]; activityByBooking?: Record<number, string> }) {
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
        toast.success("El pago quedó anulado. Sigue en la lista, con el monto tachado.");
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
      <ul>
        {payments.map((p) => {
          const voided = p.voidedAt !== null;
          const Icon = METHOD_ICONS[p.method];
          return (
            // La línea fina une cada pago con el siguiente, como una conversación que baja.
            <li
              key={p.id}
              className="relative flex gap-3 pb-6 before:absolute before:top-11 before:bottom-0 before:left-[1.375rem] before:w-px before:bg-line last:pb-0 last:before:hidden"
            >
              <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-chrome">
                <Icon className="size-5" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className={cn("flex items-start justify-between gap-3", voided && "text-muted-foreground")}>
                  <p className="min-w-0 text-[1.0625rem] font-semibold">
                    {PAYMENT_METHOD_LABELS[p.method]}
                    {p.accountLabel && <span className="font-normal"> a {p.accountLabel}</span>}
                  </p>
                  <Money cents={p.collectedCents} className={cn("shrink-0 text-xl font-semibold", voided && "line-through")} />
                </div>
                <p className="text-muted-foreground">
                  {activityByBooking?.[p.bookingId] && <span className="font-medium text-foreground">{activityByBooking[p.bookingId]} · </span>}
                  <span className="first-letter:uppercase">{formatDayLong(p.paidOn)}</span>
                  {" · "}
                  {p.createdByName ? `Lo cargó ${p.createdByName}` : "Cargado desde el sistema"}
                </p>
                {p.discountCents > 0 && (
                  <p className="text-muted-foreground">
                    Descuento <Money cents={p.discountCents} /> ({percentText(p.discountCents, p.coveredCents)}). Cubre <Money cents={p.coveredCents} /> de la reserva.
                  </p>
                )}
                {p.notes && <p className="text-muted-foreground">{p.notes}</p>}
                {voided && (
                  <p className="flex flex-wrap items-baseline gap-2">
                    <Badge variant="danger">Anulado</Badge>
                    <span>
                      {p.voidReason}
                      {p.voidedByName && <span className="text-muted-foreground"> · Lo anuló {p.voidedByName}</span>}
                    </span>
                  </p>
                )}
                <div className="-ml-3 flex flex-wrap gap-1">
                  {p.hasReceipt && (
                    <Button variant="ghost" disabled={receiptPending} onClick={() => openReceipt(p.id)}>
                      <FileText aria-hidden />
                      Ver comprobante
                    </Button>
                  )}
                  {!voided && (
                    <Button variant="ghost" className="text-danger hover:bg-danger-soft hover:text-danger" onClick={() => setTarget(p)}>
                      Anular pago
                    </Button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <ConfirmDialog
        open={target !== null}
        onOpenChange={(open) => !open && close()}
        title="¿Anular este pago?"
        description="El pago no se borra: queda en la lista con el monto tachado y el motivo, y el saldo de la reserva vuelve a subir por lo que cubría."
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
