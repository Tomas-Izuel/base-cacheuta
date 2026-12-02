"use client";

import { Plus } from "lucide-react";
import { Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { addScheduleSlot } from "@/controllers/settings.actions";
import { scheduleSlotSchema } from "@/models/settings.schema";
import { TimeField } from "@/views/shared/time-field";
import { useActionForm } from "@/views/shared/use-action-form";
import { DialogForm, FormDialog } from "@/views/shared/form-dialog";

type Target = { seasonId: number; seasonName: string; activityId: number; activityName: string };

function SlotForm({ target, close }: { target: Target; close: () => void }) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: scheduleSlotSchema,
    defaultValues: { seasonId: target.seasonId, activityId: target.activityId, startTime: "" },
    action: addScheduleSlot,
    onSuccess: close,
  });
  const { control, formState } = form;
  const { errors } = formState;

  return (
    <DialogForm
      onSubmit={onSubmit}
      onCancel={close}
      pending={pending}
      // La temporada y la actividad no son campos: si una ya no existe, el aviso va arriba.
      formError={formError ?? errors.seasonId?.message ?? errors.activityId?.message ?? null}
      submitLabel="Agregar horario"
    >
      <Controller
        control={control}
        name="startTime"
        render={({ field }) => <TimeField label="Hora de salida" value={field.value} error={errors.startTime?.message} onChange={field.onChange} />}
      />
    </DialogForm>
  );
}

export function SlotDialog({ target }: { target: Target }) {
  return (
    <FormDialog
      trigger={
        <Button variant="outline" aria-label={`Agregar horario a ${target.activityName}`}>
          <Plus aria-hidden />
          Agregar horario
        </Button>
      }
      title={`Nuevo horario de ${target.activityName}`}
      description={`Se suma a la temporada ${target.seasonName}.`}
    >
      {(close) => <SlotForm target={target} close={close} />}
    </FormDialog>
  );
}
