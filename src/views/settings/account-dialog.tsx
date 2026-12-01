"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveAccount } from "@/controllers/settings.actions";
import { accountSchema } from "@/models/settings.schema";
import type { Account } from "@/models/types";
import { TextField } from "@/views/shared/form-field";
import { useActionForm } from "@/views/shared/use-action-form";
import { DialogForm, FormDialog } from "@/views/shared/form-dialog";

function AccountForm({ account, close }: { account?: Account; close: () => void }) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: accountSchema,
    defaultValues: {
      label: account?.label ?? "",
      holderName: account?.holderName ?? "",
      alias: account?.alias ?? "",
      cbu: account?.cbu ?? "",
    },
    action: (values) => saveAccount(values, account?.id),
    onSuccess: close,
  });
  const { register, formState } = form;

  return (
    <DialogForm
      onSubmit={onSubmit}
      onCancel={close}
      pending={pending}
      formError={formError}
      submitLabel={account ? "Guardar cambios" : "Agregar cuenta"}
    >
      <TextField
        label="Nombre de la cuenta"
        hint="Para reconocerla, por ejemplo Banco Nación."
        autoComplete="off"
        error={formState.errors.label?.message}
        {...register("label")}
      />
      <TextField label="Titular" autoComplete="off" error={formState.errors.holderName?.message} {...register("holderName")} />
      <TextField
        label="Alias"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        error={formState.errors.alias?.message}
        {...register("alias")}
      />
      <TextField
        label="CBU o CVU"
        hint="Son 22 números. Alcanza con cargar el alias o el CBU."
        inputMode="numeric"
        autoComplete="off"
        error={formState.errors.cbu?.message}
        {...register("cbu")}
      />
    </DialogForm>
  );
}

export function AccountDialog({ account }: { account?: Account }) {
  return (
    <FormDialog
      trigger={
        account ? (
          <Button variant="outline" aria-label={`Editar ${account.label}`}>
            Editar
          </Button>
        ) : (
          <Button size="lg">
            <Plus aria-hidden />
            Agregar cuenta
          </Button>
        )
      }
      title={account ? `Editar ${account.label}` : "Agregar cuenta"}
    >
      {(close) => <AccountForm account={account} close={close} />}
    </FormDialog>
  );
}
