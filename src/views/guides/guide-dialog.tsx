"use client";

import { Controller } from "react-hook-form";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { saveGuide } from "@/controllers/guides.actions";
import { guideSchema } from "@/models/guides.schema";
import { DialogForm, FormDialog } from "@/views/shared/form-dialog";
import { FormField, TextField } from "@/views/shared/form-field";
import { useActionForm } from "@/views/shared/use-action-form";
import type { GuideWithUser, LinkableUser } from "./guides-view";

const NO_USER = "none";

function GuideForm({ guide, linkableUsers, close }: { guide?: GuideWithUser; linkableUsers: LinkableUser[]; close: () => void }) {
  // El usuario que el guía ya tiene vinculado no figura entre los "sin vincular": se suma para poder dejarlo.
  const users = guide?.userId && guide.userName ? [{ id: guide.userId, fullName: guide.userName }, ...linkableUsers] : linkableUsers;
  const items = [{ value: NO_USER, label: "Sin usuario" }, ...users.map((u) => ({ value: u.id, label: u.fullName }))];

  const { form, onSubmit, pending, formError } = useActionForm({
    schema: guideSchema,
    defaultValues: { fullName: guide?.fullName ?? "", phone: guide?.phone ?? "", payoutAccount: guide?.payoutAccount ?? "", userId: guide?.userId ?? "" },
    action: (values) => saveGuide(values, guide?.id),
    onSuccess: close,
  });
  const { register, formState } = form;

  return (
    <DialogForm
      onSubmit={onSubmit}
      onCancel={close}
      pending={pending}
      formError={formError}
      submitLabel={guide ? "Guardar cambios" : "Agregar guía"}
    >
      <TextField label="Nombre y apellido" autoComplete="off" error={formState.errors.fullName?.message} {...register("fullName")} />
      <TextField
        label="Teléfono"
        type="tel"
        inputMode="tel"
        autoComplete="off"
        hint="Con código de área, por ejemplo 261 555 0101."
        error={formState.errors.phone?.message}
        {...register("phone")}
      />
      <TextField
        label="Alias o CBU"
        autoComplete="off"
        autoCapitalize="none"
        hint="A dónde se le transfiere el pago."
        error={formState.errors.payoutAccount?.message}
        {...register("payoutAccount")}
      />
      <Controller
        control={form.control}
        name="userId"
        render={({ field, fieldState }) => (
          <FormField
            label="Usuario del sistema (opcional)"
            hint="Si la persona va a ingresar al sistema, elegí su usuario. Solo se ofrecen usuarios con rol guía o jefe de guías."
            error={fieldState.error?.message}
          >
            {(control) => (
              <Select items={items} value={field.value || NO_USER} onValueChange={(v) => field.onChange(v === NO_USER ? "" : v)}>
                <SelectTrigger {...control} className="w-full" onBlur={field.onBlur}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {items.map(({ value, label }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </FormField>
        )}
      />
    </DialogForm>
  );
}

/** Alta (sin `guide`) o edición. */
export function GuideDialog({ guide, linkableUsers }: { guide?: GuideWithUser; linkableUsers: LinkableUser[] }) {
  return (
    <FormDialog
      trigger={
        guide ? (
          <Button variant="outline" aria-label={`Editar a ${guide.fullName}`}>
            Editar
          </Button>
        ) : (
          <Button size="lg">
            <Plus aria-hidden />
            Agregar guía
          </Button>
        )
      }
      title={guide ? `Editar a ${guide.fullName}` : "Agregar guía"}
      description="El teléfono es solo para llamarlo: el sistema no le manda nada."
    >
      {(close) => <GuideForm guide={guide} linkableUsers={linkableUsers} close={close} />}
    </FormDialog>
  );
}
