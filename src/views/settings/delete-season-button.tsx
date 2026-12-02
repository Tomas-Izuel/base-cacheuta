"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { deleteSeason } from "@/controllers/settings.actions";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";

/** Una temporada no tiene plata: se puede borrar, pero se avisa que se van con ella sus horarios. */
export function DeleteSeasonButton({ id, name }: { id: number; name: string }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  function remove() {
    startTransition(async () => {
      const result = await deleteSeason(id);
      if (result.ok) toast.success(`Se eliminó la temporada ${name}.`);
      else toast.error(result.message);
      setConfirming(false);
    });
  }

  return (
    <>
      <Button variant="ghost" className="text-danger" aria-label={`Eliminar la temporada ${name}`} onClick={() => setConfirming(true)}>
        Eliminar
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Eliminar la temporada ${name}`}
        description="Se eliminan también todos los horarios de esta temporada. Las salidas y reservas que ya están cargadas no cambian."
        confirmLabel="Eliminar temporada"
        pending={pending}
        onConfirm={remove}
      />
    </>
  );
}
