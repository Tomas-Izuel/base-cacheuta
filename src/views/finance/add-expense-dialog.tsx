"use client";

import { Plus } from "lucide-react";
import { Controller } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addExpense } from "@/controllers/finance.actions";
import { EXPENSE_CATEGORIES, expenseSchema } from "@/models/finance.schema";
import { DateField } from "@/views/shared/date-field";
import { DialogForm, FormDialog } from "@/views/shared/form-dialog";
import { FormField, TextField } from "@/views/shared/form-field";
import { MoneyField } from "@/views/shared/money-field";
import { useActionForm } from "@/views/shared/use-action-form";
import { CategoryLabel } from "./categories";

const GENERAL = "0";

function ExpenseForm({ activities, today, close }: { activities: { id: number; name: string }[]; today: string; close: () => void }) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: expenseSchema,
    defaultValues: { spentOn: today, category: undefined, amount: "", detail: "", activityId: GENERAL },
    action: addExpense,
    onSuccess: () => {
      toast.success("Egreso guardado.");
      close();
    },
  });
  const { control, register, watch, formState } = form;

  const categoryItems = EXPENSE_CATEGORIES.map((value) => ({ value, label: <CategoryLabel category={value} /> }));
  const activityItems = [{ value: GENERAL, label: "General (sin actividad)" }, ...activities.map((a) => ({ value: String(a.id), label: a.name }))];

  return (
    <DialogForm onSubmit={onSubmit} onCancel={close} pending={pending} formError={formError} submitLabel="Guardar egreso">
      <Controller
        control={control}
        name="spentOn"
        render={({ field }) => <DateField label="Día del gasto" value={field.value} max={today} error={formState.errors.spentOn?.message} onChange={field.onChange} />}
      />
      <Controller
        control={control}
        name="category"
        render={({ field, fieldState }) => (
          <FormField
            label="Categoría"
            error={fieldState.error?.message}
            hint={
              field.value === "sueldos"
                ? "Los pagos a guías ya se cuentan solos desde Liquidación: acá cargá otros sueldos."
                : field.value === "comisiones"
                  ? "Los pagos a folleteros ya se cuentan solos desde Liquidación: acá cargá otras comisiones."
                  : undefined
            }
          >
            {(control) => (
              <Select items={categoryItems} value={field.value ?? null} onValueChange={field.onChange}>
                <SelectTrigger {...control} className="w-full" onBlur={field.onBlur}>
                  <SelectValue placeholder="Elegí la categoría" />
                </SelectTrigger>
                <SelectContent>
                  {categoryItems.map(({ value, label }) => (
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
      <MoneyField label="Monto" error={formState.errors.amount?.message} {...register("amount")} />
      <TextField
        label="Detalle"
        autoComplete="off"
        // Con el error a la vista, la ayuda diría lo mismo dos veces.
        hint={formState.errors.detail ? undefined : watch("category") === "otros" ? "Con «Otros» hace falta contar qué fue." : "Opcional."}
        error={formState.errors.detail?.message}
        {...register("detail")}
      />
      <Controller
        control={control}
        name="activityId"
        render={({ field, fieldState }) => (
          <FormField label="Actividad" error={fieldState.error?.message}>
            {(control) => (
              <Select items={activityItems} value={String(field.value ?? GENERAL)} onValueChange={field.onChange}>
                <SelectTrigger {...control} className="w-full" onBlur={field.onBlur}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {activityItems.map(({ value, label }) => (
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

/** La acción principal de Balance: un diálogo y un envío. Se abre igual desde Resultados y desde Egresos. */
export function AddExpenseDialog({ activities, today }: { activities: { id: number; name: string }[]; today: string }) {
  return (
    <FormDialog
      trigger={
        <Button size="lg">
          <Plus aria-hidden />
          Cargar egreso
        </Button>
      }
      title="Cargar egreso"
      description="Un gasto de la base. Queda anotado con tu nombre y se resta del resultado."
    >
      {(close) => <ExpenseForm activities={activities} today={today} close={close} />}
    </FormDialog>
  );
}
