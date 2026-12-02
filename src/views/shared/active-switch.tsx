"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { ActionResult } from "@/models/types";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";

/**
 * Interruptor "Activa" de cada fila: apagarlo pide confirmación que dice qué pasa; encenderlo es directo.
 * Nada se borra, la fila queda y se puede reactivar.
 */
export function ActiveSwitch<Id extends number | string>({
  id,
  active,
  name,
  deactivateTitle,
  deactivateDescription,
  action,
}: {
  id: Id;
  active: boolean;
  name: string;
  deactivateTitle: string;
  deactivateDescription: string;
  action: (id: Id, active: boolean) => Promise<ActionResult>;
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

  return (
    <>
      <button
        type="button"
        role="switch"
        aria-checked={active}
        aria-label={`Estado de ${name}`}
        disabled={pending}
        onClick={() => (active ? setConfirming(true) : change(true))}
        className="flex h-11 items-center gap-3 rounded-full px-2 font-medium outline-none hover:bg-chrome focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
      >
        {/* Pista 3:1 contra el blanco apagada; encendida va en tinta, como la selección del resto del panel. */}
        <span
          aria-hidden
          className={cn("flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors", active ? "bg-ink" : "bg-[#7d828b]")}
        >
          <span className={cn("size-5 rounded-full bg-white transition-transform motion-reduce:transition-none", active && "translate-x-4")} />
        </span>
        {active ? "Activa" : "Inactiva"}
      </button>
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
