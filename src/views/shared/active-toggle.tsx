"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/models/types";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";

/**
 * Desactivar (con confirmación que dice qué pasa) y Reactivar (directo) para actividades,
 * adicionales y cuentas. Nada se borra: la fila queda y se puede reactivar.
 */
export function ActiveToggle({
  id,
  active,
  name,
  deactivateTitle,
  deactivateDescription,
  action,
}: {
  id: number;
  active: boolean;
  name: string;
  deactivateTitle: string;
  deactivateDescription: string;
  action: (id: number, active: boolean) => Promise<ActionResult>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  function change(next: boolean) {
    startTransition(async () => {
      const result = await action(id, next);
      if (!result.ok) toast.error(result.message);
      else toast.success(next ? `${name} se reactivó.` : `${name} se desactivó.`);
      setConfirming(false);
    });
  }

  if (!active) {
    return (
      <Button variant="outline" className="min-w-28" disabled={pending} aria-label={`Reactivar ${name}`} onClick={() => change(true)}>
        Reactivar
      </Button>
    );
  }

  return (
    <>
      <Button variant="destructive" className="min-w-28" aria-label={`Desactivar ${name}`} onClick={() => setConfirming(true)}>
        Desactivar
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={deactivateTitle}
        description={deactivateDescription}
        confirmLabel="Desactivar"
        pending={pending}
        onConfirm={() => change(false)}
      />
    </>
  );
}
