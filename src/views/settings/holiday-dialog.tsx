"use client";

import { Plus } from "lucide-react";
import { Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { saveHoliday } from "@/controllers/settings.actions";
import { formatDayLong } from "@/lib/dates";
import { holidaySchema } from "@/models/settings.schema";
import type { Holiday } from "@/models/types";
import { DateField } from "@/views/shared/date-field";
import { DialogForm, FormDialog } from "@/views/shared/form-dialog";
import { TextField } from "@/views/shared/form-field";
import { useActionForm } from "@/views/shared/use-action-form";

function HolidayForm({ holiday, year, close }: { holiday?: Holiday; year: number; close: () => void }) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: holidaySchema,
    defaultValues: { date: holiday?.date ?? "", name: holiday?.name ?? "" },
    action: (values) => saveHoliday(values, holiday?.id),
    onSuccess: close,
  });
  const { control, register, formState } = form;

  return (
    <DialogForm
      onSubmit={onSubmit}
      onCancel={close}
      pending={pending}
      formError={formError}
      submitLabel={holiday ? "Guardar cambios" : "Agregar feriado"}
    >
      {/* La fecha no se edita: para moverlo se oculta y se carga de nuevo. */}
      {holiday ? (
        <p className="text-muted-foreground">{formatDayLong(holiday.date)}</p>
      ) : (
        <Controller
          control={control}
          name="date"
          render={({ field }) => (
            <DateField
              label="Día"
              value={field.value}
              min={`${year}-01-01`}
              max={`${year}-12-31`}
              error={formState.errors.date?.message}
              onChange={field.onChange}
            />
          )}
        />
      )}
      <TextField
        label="Nombre"
        hint={holiday ? undefined : "Por ejemplo Día de la Vendimia."}
        autoComplete="off"
        error={formState.errors.name?.message}
        {...register("name")}
      />
    </DialogForm>
  );
}

export function HolidayDialog({ holiday, year }: { holiday?: Holiday; year: number }) {
  return (
    <FormDialog
      trigger={
        holiday ? (
          <Button variant="outline" aria-label={`Renombrar ${holiday.name}`}>
            Renombrar
          </Button>
        ) : (
          <Button size="lg">
            <Plus aria-hidden />
            Agregar feriado
          </Button>
        )
      }
      title={holiday ? `Renombrar ${holiday.name}` : "Agregar feriado"}
      description={holiday ? undefined : `Para los feriados provinciales y los puentes que no vienen en la lista oficial.`}
    >
      {(close) => <HolidayForm holiday={holiday} year={year} close={close} />}
    </FormDialog>
  );
}
