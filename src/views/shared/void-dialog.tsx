"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { reason as reasonSchema } from "@/models/fields.schema";
import type { ActionResult } from "@/models/types";
import { ConfirmDialog } from "./confirm-dialog";
import { FormAlert } from "./form-alert";
import { FormField } from "./form-field";

/**
 * Anular algo que tiene plata: pide el motivo y dice qué pasa. Nada se borra, queda tachado con su motivo.
 * Quien lo usa pone los textos y la action; el motivo se valida acá y otra vez en la action.
 */
export function VoidDialog({
  action,
  triggerLabel,
  title,
  description,
  successMessage,
}: {
  action: (input: { reason: string }) => Promise<ActionResult>;
  triggerLabel: string;
  title: string;
  description: string;
  successMessage: string;
}) {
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
    const parsed = reasonSchema.safeParse(reason);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError(null);
    setFormError(null);
    startTransition(async () => {
      const result = await action({ reason: parsed.data });
      if (result.ok) {
        toast.success(successMessage);
        close(false);
      } else if (result.fieldErrors?.reason?.[0]) setError(result.fieldErrors.reason[0]);
      else setFormError(result.message);
    });
  };

  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        {triggerLabel}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={close}
        title={title}
        description={description}
        confirmLabel={triggerLabel}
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
