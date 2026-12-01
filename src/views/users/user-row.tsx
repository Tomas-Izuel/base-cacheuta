"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { resetPassword, setUserActive } from "@/controllers/users.actions";
import type { AppUser } from "@/models/types";
import { ROLE_LABELS } from "@/models/users.schema";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";
import { FormAlert } from "@/views/shared/form-alert";
import { TemporaryPasswordDialog } from "./temporary-password-dialog";

export function UserRow({ user, isSelf }: { user: AppUser; isSelf: boolean }) {
  const [confirm, setConfirm] = useState<"reset" | "deactivate" | null>(null);
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(task: () => Promise<void>) {
    setError(null);
    startTransition(async () => {
      await task();
      setConfirm(null);
    });
  }

  const reset = () =>
    run(async () => {
      const result = await resetPassword(user.id);
      if (result.ok) setTemporaryPassword(result.data.temporaryPassword);
      else setError(result.message);
    });

  const toggleActive = (active: boolean) =>
    run(async () => {
      const result = await setUserActive(user.id, active);
      if (result.ok) toast.success(active ? `${user.fullName} puede ingresar de nuevo.` : `${user.fullName} ya no puede ingresar.`);
      else setError(result.message);
    });

  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-semibold">{user.fullName}</p>
        <p className="break-all text-muted-foreground">{user.email}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge variant="secondary">{ROLE_LABELS[user.role]}</Badge>
          {isSelf && <Badge variant="info">Sos vos</Badge>}
          {!user.active && <Badge variant="muted">Desactivado</Badge>}
          {user.active && user.mustChangePassword && <Badge variant="warn">Todavía no eligió su contraseña</Badge>}
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:items-end">
        <div className="flex flex-wrap gap-2">
          {isSelf ? (
            <Link href="/cambiar-contrasena" className={buttonVariants({ variant: "outline" })}>
              Cambiar mi contraseña
            </Link>
          ) : user.active ? (
            <>
              <Button variant="outline" onClick={() => setConfirm("reset")}>
                Restablecer contraseña
              </Button>
              <Button variant="destructive" onClick={() => setConfirm("deactivate")}>
                Desactivar
              </Button>
            </>
          ) : (
            <Button variant="outline" disabled={pending} onClick={() => toggleActive(true)}>
              Reactivar
            </Button>
          )}
        </div>
        <FormAlert message={error} />
      </div>

      <ConfirmDialog
        open={confirm === "reset"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={`Restablecer la contraseña de ${user.fullName}`}
        description="Se le cierra la sesión y la contraseña anterior deja de servir. Vas a ver una contraseña temporal, una sola vez, para pasársela."
        confirmLabel="Restablecer contraseña"
        pending={pending}
        onConfirm={reset}
      />
      <ConfirmDialog
        open={confirm === "deactivate"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={`Desactivar a ${user.fullName}`}
        description="Se le cierra la sesión y no va a poder ingresar. No se borra nada: lo que cargó queda guardado y la podés reactivar cuando quieras."
        confirmLabel="Desactivar"
        pending={pending}
        onConfirm={() => toggleActive(false)}
      />
      {temporaryPassword && (
        <TemporaryPasswordDialog
          name={user.fullName}
          password={temporaryPassword}
          onClose={() => setTemporaryPassword(null)}
        />
      )}
    </li>
  );
}
