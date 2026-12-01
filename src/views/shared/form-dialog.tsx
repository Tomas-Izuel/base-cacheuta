"use client";

import { useState, type ReactElement, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FormAlert } from "@/views/shared/form-alert";
import { SubmitButton } from "@/views/shared/submit-button";

/**
 * Diálogo de alta o edición de Ajustes. El contenido se monta recién al abrir, así cada apertura
 * arranca el formulario de cero con los valores actuales de la fila.
 */
export function FormDialog({
  trigger,
  title,
  description,
  children,
}: {
  trigger: ReactElement;
  title: string;
  description?: string;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto p-5 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[1.25rem] leading-snug">{title}</DialogTitle>
          {description && <DialogDescription className="text-base">{description}</DialogDescription>}
        </DialogHeader>
        {children(() => setOpen(false))}
      </DialogContent>
    </Dialog>
  );
}

/** Cuerpo del formulario: error general arriba, campos, y Cancelar + la acción al pie. */
export function DialogForm({
  onSubmit,
  onCancel,
  pending,
  formError,
  submitLabel,
  pendingLabel = "Guardando…",
  children,
}: {
  onSubmit: () => void;
  onCancel: () => void;
  pending: boolean;
  formError: string | null;
  submitLabel: string;
  pendingLabel?: string;
  children: ReactNode;
}) {
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <FormAlert message={formError} />
      {children}
      <DialogFooter className="-mx-5 -mb-5 p-5">
        <Button type="button" variant="outline" size="lg" disabled={pending} onClick={onCancel}>
          Cancelar
        </Button>
        <SubmitButton size="lg" pending={pending} pendingLabel={pendingLabel}>
          {submitLabel}
        </SubmitButton>
      </DialogFooter>
    </form>
  );
}
