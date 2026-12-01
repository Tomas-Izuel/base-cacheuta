"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveExtra } from "@/controllers/settings.actions";
import { extraSchema } from "@/models/settings.schema";
import type { Extra } from "@/models/types";
import { TextField } from "@/views/shared/form-field";
import { MoneyField } from "@/views/shared/money-field";
import { useActionForm } from "@/views/shared/use-action-form";
import { DialogForm, FormDialog } from "@/views/shared/form-dialog";
import { moneyInputText } from "@/lib/money";

function ExtraForm({ extra, close }: { extra?: Extra; close: () => void }) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: extraSchema,
    defaultValues: { name: extra?.name ?? "", price: extra ? moneyInputText(extra.priceCents) : "" },
    action: (values) => saveExtra(values, extra?.id),
    onSuccess: close,
  });
  const { register, formState } = form;

  return (
    <DialogForm
      onSubmit={onSubmit}
      onCancel={close}
      pending={pending}
      formError={formError}
      submitLabel={extra ? "Guardar cambios" : "Agregar adicional"}
    >
      <TextField label="Nombre" autoComplete="off" error={formState.errors.name?.message} {...register("name")} />
      <MoneyField label="Precio por persona" error={formState.errors.price?.message} {...register("price")} />
    </DialogForm>
  );
}

export function ExtraDialog({ extra }: { extra?: Extra }) {
  return (
    <FormDialog
      trigger={
        extra ? (
          <Button variant="outline" aria-label={`Editar ${extra.name}`}>
            Editar
          </Button>
        ) : (
          <Button size="lg">
            <Plus aria-hidden />
            Agregar adicional
          </Button>
        )
      }
      title={extra ? `Editar ${extra.name}` : "Agregar adicional"}
    >
      {(close) => <ExtraForm extra={extra} close={close} />}
    </FormDialog>
  );
}
