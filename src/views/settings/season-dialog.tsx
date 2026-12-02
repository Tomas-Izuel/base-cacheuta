"use client";

import { Plus } from "lucide-react";
import { Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { saveSeason } from "@/controllers/settings.actions";
import { seasonSchema } from "@/models/settings.schema";
import type { Season } from "@/models/types";
import { DateField } from "@/views/shared/date-field";
import { TextField } from "@/views/shared/form-field";
import { useActionForm } from "@/views/shared/use-action-form";
import { DialogForm, FormDialog } from "@/views/shared/form-dialog";

function SeasonForm({ season, close }: { season?: Season; close: () => void }) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: seasonSchema,
    defaultValues: { name: season?.name ?? "", startsOn: season?.startsOn ?? "", endsOn: season?.endsOn ?? "" },
    action: (values) => saveSeason(values, season?.id),
    onSuccess: close,
  });
  const { control, register, formState } = form;

  return (
    <DialogForm
      onSubmit={onSubmit}
      onCancel={close}
      pending={pending}
      formError={formError}
      submitLabel={season ? "Guardar cambios" : "Agregar temporada"}
    >
      <TextField
        label="Nombre"
        hint="Por ejemplo Verano 2027."
        autoComplete="off"
        error={formState.errors.name?.message}
        {...register("name")}
      />
      <Controller
        control={control}
        name="startsOn"
        render={({ field }) => <DateField label="Empieza" value={field.value} error={formState.errors.startsOn?.message} onChange={field.onChange} />}
      />
      <Controller
        control={control}
        name="endsOn"
        render={({ field }) => <DateField label="Termina" value={field.value} error={formState.errors.endsOn?.message} onChange={field.onChange} />}
      />
    </DialogForm>
  );
}

export function SeasonDialog({ season }: { season?: Season }) {
  return (
    <FormDialog
      trigger={
        season ? (
          <Button variant="outline" aria-label={`Editar fechas de ${season.name}`}>
            Editar fechas
          </Button>
        ) : (
          <Button size="lg">
            <Plus aria-hidden />
            Agregar temporada
          </Button>
        )
      }
      title={season ? `Editar ${season.name}` : "Agregar temporada"}
      description={season ? undefined : "Las fechas de una temporada no pueden pisarse con las de otra."}
    >
      {(close) => <SeasonForm season={season} close={close} />}
    </FormDialog>
  );
}
