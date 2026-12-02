"use client";

import { Controller } from "react-hook-form";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { addGuideCount } from "@/controllers/guides.actions";
import { formatMoney } from "@/lib/money";
import { guideCountSchema } from "@/models/guides.schema";
import { FormAlert } from "@/views/shared/form-alert";
import { FormField } from "@/views/shared/form-field";
import { QuantityStepper } from "@/views/shared/quantity-stepper";
import { SubmitButton } from "@/views/shared/submit-button";
import { useActionForm } from "@/views/shared/use-action-form";
import type { CountViewData } from "./count-view";

/** Carga rápida de un renglón. Al agregar queda el mismo guía y la misma actividad: solo se vuelve a escribir las bajadas. */
export function AddCountForm({ date, guides, activities }: Pick<CountViewData, "date" | "guides" | "activities">) {
  const guideItems = guides.map((g) => ({ value: String(g.id), label: g.fullName }));
  const activityItems = activities.map((a) => ({
    value: String(a.id),
    label: `${a.name} · ${formatMoney(a.guideRateCents)} por bajada`,
  }));

  const { form, onSubmit, pending, formError } = useActionForm({
    schema: guideCountSchema,
    defaultValues: { guideId: "", workDate: date, activityId: "", runs: "" },
    action: (values) => addGuideCount({ ...values, workDate: date }),
    onSuccess: () => {
      toast.success("Bajadas anotadas.");
      form.resetField("runs");
      // Para anotar la siguiente solo falta escribir las bajadas.
      form.setFocus("runs");
    },
  });
  const { formState } = form;

  return (
    <form onSubmit={onSubmit} noValidate aria-label="Anotar bajadas" className="flex flex-col gap-3 rounded-2xl bg-chrome p-4">
      <FormAlert message={formError ?? formState.errors.workDate?.message} />
      <div className="grid items-start gap-4 md:grid-cols-[1fr_1.2fr_auto_auto]">
        <Controller
          control={form.control}
          name="guideId"
          render={({ field, fieldState }) => (
            <FormField label="Guía" error={fieldState.error?.message}>
              {(control) => (
                <Select items={guideItems} value={field.value ? String(field.value) : null} onValueChange={field.onChange}>
                  <SelectTrigger {...control} className="w-full" onBlur={field.onBlur}>
                    <SelectValue placeholder="Elegí el guía" />
                  </SelectTrigger>
                  <SelectContent>
                    {guideItems.map(({ value, label }) => (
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
        <Controller
          control={form.control}
          name="activityId"
          render={({ field, fieldState }) => (
            <FormField label="Actividad" error={fieldState.error?.message}>
              {(control) => (
                <Select items={activityItems} value={field.value ? String(field.value) : null} onValueChange={field.onChange}>
                  <SelectTrigger {...control} className="w-full" onBlur={field.onBlur}>
                    <SelectValue placeholder="Elegí la actividad" />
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
        <Controller
          control={form.control}
          name="runs"
          render={({ field, fieldState }) => (
            <FormField label="Bajadas" error={fieldState.error?.message}>
              {(control) => <QuantityStepper {...control} {...field} value={String(field.value ?? "")} max={50} />}
            </FormField>
          )}
        />
        {/* Alinea el botón con los campos: baja lo que ocupa la etiqueta. */}
        <SubmitButton pending={pending} pendingLabel="Agregando…" className="md:mt-8">
          <Plus aria-hidden />
          Agregar
        </SubmitButton>
      </div>
    </form>
  );
}
