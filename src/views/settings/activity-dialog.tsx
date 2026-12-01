"use client";

import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { saveActivity } from "@/controllers/settings.actions";
import { activitySchema } from "@/models/settings.schema";
import type { Activity } from "@/models/types";
import { TextField } from "@/views/shared/form-field";
import { MoneyField } from "@/views/shared/money-field";
import { useActionForm } from "@/views/shared/use-action-form";
import { DialogForm, FormDialog } from "@/views/shared/form-dialog";
import { moneyInputText } from "@/lib/money";

function ActivityForm({ activity, close }: { activity?: Activity; close: () => void }) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: activitySchema,
    defaultValues: {
      name: activity?.name ?? "",
      price: activity ? moneyInputText(activity.priceCents) : "",
      capacity: activity ? String(activity.capacity) : "",
      guideRate: activity ? moneyInputText(activity.guideRateCents) : "",
    },
    action: (values) => saveActivity(values, activity?.id),
    onSuccess: close,
  });
  const { register, formState } = form;

  return (
    <DialogForm
      onSubmit={onSubmit}
      onCancel={close}
      pending={pending}
      formError={formError}
      submitLabel={activity ? "Guardar cambios" : "Agregar actividad"}
    >
      <TextField label="Nombre" autoComplete="off" error={formState.errors.name?.message} {...register("name")} />
      <MoneyField label="Precio por persona" error={formState.errors.price?.message} {...register("price")} />
      <TextField
        label="Cupo por salida"
        hint="Cuántas personas entran en cada salida."
        inputMode="numeric"
        autoComplete="off"
        error={formState.errors.capacity?.message}
        {...register("capacity")}
      />
      <MoneyField
        label="Pago al guía por bajada"
        hint="Lo que gana cada guía por cada bajada que hace. Se usa en la liquidación semanal."
        error={formState.errors.guideRate?.message}
        {...register("guideRate")}
      />
    </DialogForm>
  );
}

/** Alta (botón principal de la pantalla) o edición de una actividad, según venga `activity`. */
export function ActivityDialog({ activity }: { activity?: Activity }) {
  return (
    <FormDialog
      trigger={
        activity ? (
          <Button variant="outline" aria-label={`Editar ${activity.name}`}>
            Editar
          </Button>
        ) : (
          <Button size="lg">
            <Plus aria-hidden />
            Agregar actividad
          </Button>
        )
      }
      title={activity ? `Editar ${activity.name}` : "Agregar actividad"}
    >
      {(close) => <ActivityForm activity={activity} close={close} />}
    </FormDialog>
  );
}
