"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import type { UserWithGuide } from "@/controllers/users.controller";
import { resetPassword, setUserActive } from "@/controllers/users.actions";
import { cn } from "@/lib/utils";
import { ROLE_LABELS } from "@/models/users.schema";
import { ActiveSwitch } from "@/views/shared/active-switch";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";
import { FormAlert } from "@/views/shared/form-alert";
import { TemporaryPasswordDialog } from "./temporary-password-dialog";

export function UserRow({ user, isSelf }: { user: UserWithGuide; isSelf: boolean }) {
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const reset = () => {
    setError(null);
    startTransition(async () => {
      const result = await resetPassword(user.id);
      if (result.ok) setTemporaryPassword(result.data.temporaryPassword);
      else setError(result.message);
      setConfirmingReset(false);
    });
  };

  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-5">
      <div className="min-w-0 flex-1 basis-60">
        <p className={user.active ? "text-[1.0625rem] font-semibold" : "text-[1.0625rem] font-semibold text-muted-foreground"}>
          {user.fullName}
        </p>
        <p className="break-all text-muted-foreground">{user.email}</p>
        {user.guideName && <p className="text-muted-foreground">Guía: {user.guideName}</p>}
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge variant="secondary">{ROLE_LABELS[user.role]}</Badge>
          {isSelf && <Badge variant="info">Sos vos</Badge>}
          {!user.active && <Badge variant="muted">Desactivado</Badge>}
          {user.active && user.mustChangePassword && <Badge variant="warn">Todavía no eligió su contraseña</Badge>}
        </div>
      </div>

      <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          {isSelf ? (
            <Link href="/cambiar-contrasena" className={cn(buttonVariants({ variant: "outline" }))}>
              Cambiar mi contraseña
            </Link>
          ) : (
            <>
              <ActiveSwitch
                id={user.id}
                active={user.active}
                name={user.fullName}
                action={setUserActive}
                deactivateTitle={`Desactivar a ${user.fullName}`}
                deactivateDescription="Se le cierra la sesión y no va a poder ingresar. No se borra nada: lo que cargó queda guardado y la podés reactivar cuando quieras."
              />
              {user.active && (
                <Button variant="outline" onClick={() => setConfirmingReset(true)}>
                  Restablecer contraseña
                </Button>
              )}
            </>
          )}
        </div>
        <FormAlert message={error} />
      </div>

      <ConfirmDialog
        open={confirmingReset}
        onOpenChange={setConfirmingReset}
        title={`Restablecer la contraseña de ${user.fullName}`}
        description="Se le cierra la sesión y la contraseña anterior deja de servir. Vas a ver una contraseña temporal, una sola vez, para pasársela."
        confirmLabel="Restablecer contraseña"
        pending={pending}
        onConfirm={reset}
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
