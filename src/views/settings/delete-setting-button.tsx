"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/models/types";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";

/**
 * "Eliminar" de Ajustes (temporadas, actividades y promos). Lo que decide si se puede es la base: si lo que se borra
 * ya se usó, la action vuelve con `code: "in_use"` y el diálogo se queda abierto con el motivo, ofreciendo desactivar
 * (la misma action del interruptor "Activa") en vez de un aviso suelto que se va solo.
 */
export function DeleteSettingButton({
  id,
  name,
  label,
  title,
  description,
  confirmLabel,
  success,
  action,
  active,
  setActive,
}: {
  id: number;
  name: string;
  /** Lo que lee el lector de pantalla: "Eliminar la temporada Verano". */
  label: string;
  title: string;
  description: string;
  confirmLabel: string;
  success: string;
  action: (id: number) => Promise<ActionResult>;
  /** Con las dos, un borrado frenado por el uso ofrece "Desactivar". Sin ellas, solo el motivo. */
  active?: boolean;
  setActive?: (id: number, active: boolean) => Promise<ActionResult>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const canDeactivate = active === true && setActive !== undefined;

  function run(work: () => Promise<ActionResult>, done: string) {
    startTransition(async () => {
      const result = await work();
      if (result.ok) toast.success(done);
      // Frenado por el uso: el diálogo sigue abierto y cambia al motivo.
      else if (result.code === "in_use") return setBlocked(result.message);
      else toast.error(result.message);
      setConfirming(false);
    });
  }

  return (
    <>
      <Button
        variant="ghost"
        className="text-danger"
        aria-label={label}
        onClick={() => {
          setBlocked(null);
          setConfirming(true);
        }}
      >
        Eliminar
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={blocked ? "No se puede eliminar" : title}
        description={blocked ?? description}
        confirmLabel={blocked ? (canDeactivate ? "Desactivar" : "Entendido") : confirmLabel}
        pending={pending}
        onConfirm={() =>
          blocked
            ? canDeactivate
              ? run(() => setActive(id, false), `${name} se desactivó.`)
              : setConfirming(false)
            : run(() => action(id), success)
        }
      />
    </>
  );
}
