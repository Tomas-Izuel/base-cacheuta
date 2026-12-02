"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setHolidayActive } from "@/controllers/settings.actions";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";

/** "Ocultar" pide confirmación que dice qué pasa; "Mostrar" es directo. Ningún feriado se borra. */
export function HolidayVisibilityButton({ id, name, active }: { id: number; name: string; active: boolean }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  function change(next: boolean) {
    startTransition(async () => {
      const result = await setHolidayActive(id, next);
      if (!result.ok) toast.error(result.message);
      else toast.success(next ? `${name} se vuelve a mostrar.` : `${name} quedó oculto.`);
      setConfirming(false);
    });
  }

  return (
    <>
      <Button
        variant="outline"
        disabled={pending}
        aria-label={`${active ? "Ocultar" : "Mostrar"} ${name}`}
        onClick={() => (active ? setConfirming(true) : change(true))}
      >
        {active ? "Ocultar" : "Mostrar"}
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Ocultar ${name}`}
        description="Deja de marcarse en el calendario. Aunque se actualice la lista oficial, sigue oculto. Lo podés volver a mostrar cuando quieras."
        confirmLabel="Ocultar"
        pending={pending}
        onConfirm={() => change(false)}
      />
    </>
  );
}
