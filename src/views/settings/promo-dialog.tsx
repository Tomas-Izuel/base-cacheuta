"use client";

import { useId } from "react";
import { Controller, useWatch } from "react-hook-form";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldError } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { savePromo } from "@/controllers/settings.actions";
import { moneyInputText } from "@/lib/money";
import { promoSchema } from "@/models/settings.schema";
import type { Activity, Extra, Promo } from "@/models/types";
import { DialogForm, FormDialog } from "@/views/shared/form-dialog";
import { FormField, TextField } from "@/views/shared/form-field";
import { MoneyField } from "@/views/shared/money-field";
import { QuantityStepper } from "@/views/shared/quantity-stepper";
import { useActionForm } from "@/views/shared/use-action-form";

const PRICING_LABELS = { group: "Precio fijo para un grupo", person: "Precio por persona" } as const;

type Option = { id: number; name: string; active: boolean };

/** Casillas de lo que incluye la promo: sin precio por renglón, el reparto lo hace el sistema al reservar. */
function PickList({
  legend,
  options,
  selected,
  onChange,
  error,
}: {
  legend: string;
  options: Option[];
  selected: number[];
  onChange: (ids: number[]) => void;
  error?: string;
}) {
  const prefix = useId();
  const errorId = `${prefix}-error`;
  return (
    <fieldset aria-describedby={error ? errorId : undefined} className="flex flex-col gap-1">
      <legend className="mb-1 font-medium">{legend}</legend>
      {options.map((o) => {
        const checked = selected.includes(o.id);
        return (
          <Label key={o.id} htmlFor={`${prefix}-${o.id}`} className="min-h-11 cursor-pointer gap-3 py-2 text-base">
            <Checkbox
              id={`${prefix}-${o.id}`}
              checked={checked}
              aria-invalid={!!error}
              onCheckedChange={(on) => onChange(on ? [...selected, o.id] : selected.filter((id) => id !== o.id))}
            />
            <span>{o.name}</span>
            {!o.active && <span className="text-muted-foreground">(desactivada)</span>}
          </Label>
        );
      })}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </fieldset>
  );
}

function PromoForm({ promo, activities, extras, close }: { promo?: Promo; activities: Activity[]; extras: Extra[]; close: () => void }) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: promoSchema,
    defaultValues: {
      name: promo?.name ?? "",
      pricing: promo?.pricing ?? "group",
      maxPassengers: promo?.maxPassengers ?? "",
      price: promo ? moneyInputText(promo.priceCents) : "",
      activityIds: promo?.activities.map((a) => a.activityId) ?? [],
      extraIds: promo?.extras.map((e) => e.extraId) ?? [],
    },
    action: (values) => savePromo(values, promo?.id),
    onSuccess: close,
  });
  const { register, control, clearErrors, formState } = form;
  const { errors } = formState;
  const pricing = useWatch({ control, name: "pricing" });

  // Las activas, y las que la promo ya tiene aunque se hayan desactivado, para poder sacarlas.
  const inPromo = (ids: number[], id: number) => ids.includes(id);
  const options = (all: Option[], current: number[] | undefined) => all.filter((o) => o.active || inPromo(current ?? [], o.id));

  return (
    <DialogForm onSubmit={onSubmit} onCancel={close} pending={pending} formError={formError} submitLabel={promo ? "Guardar cambios" : "Agregar promo"}>
      <TextField label="Nombre" autoComplete="off" hint="Por ejemplo, Cabalgata con asado." error={errors.name?.message} {...register("name")} />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">¿Cómo se cobra?</legend>
        <div className="grid gap-2">
          {Object.entries(PRICING_LABELS).map(([value, label]) => (
            <label
              key={value}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-input bg-white px-4 font-medium transition-colors hover:bg-chrome has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                value={value}
                className="sr-only"
                // Cambia el rótulo del precio y aparece o no el tope: los errores viejos ya no valen.
                {...register("pricing", { onChange: () => clearErrors(["price", "maxPassengers"]) })}
              />
              {label}
            </label>
          ))}
        </div>
        {errors.pricing && <FieldError>{errors.pricing.message}</FieldError>}
      </fieldset>

      {pricing === "group" && (
        <Controller
          control={control}
          name="maxPassengers"
          render={({ field, fieldState }) => (
            <FormField label="¿Para hasta cuántas personas?" error={fieldState.error?.message}>
              {(c) => (
                <QuantityStepper {...c} {...field} value={String(field.value ?? "")} onChange={(v) => field.onChange(v === "" ? "" : Number(v))} />
              )}
            </FormField>
          )}
        />
      )}

      <MoneyField
        label={pricing === "group" ? "Precio de la promo, para todo el grupo" : "Precio de la promo, por persona"}
        hint="Al reservar, el sistema reparte este precio entre las actividades y los adicionales según sus precios de lista."
        error={errors.price?.message}
        {...register("price")}
      />

      <Controller
        control={control}
        name="activityIds"
        render={({ field, fieldState }) => {
          const selected = (field.value as unknown[]).map(Number);
          return (
            <PickList
              legend="Actividades"
              options={options(activities, selected)}
              selected={selected}
              onChange={field.onChange}
              error={fieldState.error?.message}
            />
          );
        }}
      />
      <Controller
        control={control}
        name="extraIds"
        render={({ field, fieldState }) => {
          const selected = (field.value as unknown[]).map(Number);
          const list = options(extras, selected);
          return list.length === 0 ? <></> : <PickList legend="Adicionales (opcional)" options={list} selected={selected} onChange={field.onChange} error={fieldState.error?.message} />;
        }}
      />
    </DialogForm>
  );
}

/** Alta (sin `promo`) o edición. Cambiar una promo no toca las reservas ya cargadas: cada una guarda su precio. */
export function PromoDialog({ promo, activities, extras }: { promo?: Promo; activities: Activity[]; extras: Extra[] }) {
  return (
    <FormDialog
      trigger={
        promo ? (
          <Button variant="outline" aria-label={`Editar ${promo.name}`}>
            Editar
          </Button>
        ) : (
          <Button size="lg">
            <Plus aria-hidden />
            Agregar promo
          </Button>
        )
      }
      title={promo ? `Editar ${promo.name}` : "Agregar promo"}
      description={promo ? "Los cambios valen para las reservas nuevas. Las ya cargadas conservan su precio." : undefined}
    >
      {(close) => <PromoForm promo={promo} activities={activities} extras={extras} close={close} />}
    </FormDialog>
  );
}
