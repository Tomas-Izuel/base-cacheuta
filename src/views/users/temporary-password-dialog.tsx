"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * La contraseña temporal se ve una sola vez: el servidor no la guarda. Por eso el diálogo no
 * se cierra tocando afuera y el cierre está en un botón que dice que ya se la pasaron.
 */
export function TemporaryPasswordDialog({
  name,
  password,
  onClose,
}: {
  name: string;
  password: string;
  onClose: () => void;
}) {
  const [copy, setCopy] = useState<"idle" | "done" | "failed">("idle");

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(password);
      setCopy("done");
    } catch {
      setCopy("failed");
    }
  }

  // Sin onOpenChange: solo se cierra con "Listo"; ni Escape ni un toque afuera pierden la contraseña.
  return (
    <Dialog open disablePointerDismissal>
      <DialogContent showCloseButton={false} className="gap-5 p-5 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-[1.25rem] leading-snug">Contraseña temporal de {name}</DialogTitle>
          <DialogDescription className="text-base text-foreground">
            Pasásela a la persona. No la vas a poder ver de nuevo.
          </DialogDescription>
        </DialogHeader>
        <p className="rounded-xl bg-muted px-4 py-5 text-center text-[2rem] leading-tight font-semibold tracking-widest break-all tabular-nums select-all">
          {password}
        </p>
        <div className="flex flex-col gap-2">
          <Button type="button" variant="outline" size="lg" onClick={copyPassword}>
            {copy === "done" ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copy === "done" ? "Copiada" : "Copiar contraseña"}
          </Button>
          <p role="status" className="min-h-6 text-muted-foreground">
            {copy === "failed" && "No se pudo copiar. Tocá la contraseña para seleccionarla y copiala a mano."}
          </p>
        </div>
        <p className="text-muted-foreground">
          La primera vez que ingrese, la persona va a tener que elegir una contraseña propia.
        </p>
        <DialogFooter className="-mx-5 -mb-5 p-5">
          <Button type="button" size="lg" onClick={onClose}>
            Listo, ya se la pasé
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
