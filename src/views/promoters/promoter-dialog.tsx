"use client";

import { useWatch } from "react-hook-form";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { savePromoter } from "@/controllers/promoters.actions";
import { moneyInputText } from "@/lib/money";
import { COMMISSION_MODE_LABELS, promoterSchema } from "@/models/promoters.schema";
import type { Promoter } from "@/models/types";
import { DialogForm, FormDialog } from "@/views/shared/form-dialog";
import { TextField } from "@/views/shared/form-field";
import { MoneyField } from "@/views/shared/money-field";
import { useActionForm } from "@/views/shared/use-action-form";


function PromoterForm({ promoter, close }: { promoter?: Promoter; close: () => void }) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: promoterSchema,
    defaultValues: {
      fullName: promoter?.fullName ?? "",
      phone: promoter?.phone ?? "",
      payoutAccount: promoter?.payoutAccount ?? "",
      commissionMode: promoter?.commissionMode ?? "fixed",
      commissionValue: !promoter ? "" : promoter.commissionMode === "fixed" ? moneyInputText(promoter.commissionValue) : String(promoter.commissionValue),
    },
    action: (values) => savePromoter(values, promoter?.id),
    onSuccess: close,
  });
  const { register, control, setValue, clearErrors, formState } = form;
  const { errors } = formState;
  const mode = useWatch({ control, name: "commissionMode" });

  return (
    <DialogForm
      onSubmit={onSubmit}
      onCancel={close}
      pending={pending}
      formError={formError}
      submitLabel={promoter ? "Guardar cambios" : "Agregar folletero"}
    >
      <TextField label="Nombre y apellido" autoComplete="off" error={errors.fullName?.message} {...register("fullName")} />
      <TextField
        label="Teléfono"
        type="tel"
        inputMode="tel"
        autoComplete="off"
        hint="Con código de área, por ejemplo 261 555 0101."
        error={errors.phone?.message}
        {...register("phone")}
      />
      <TextField
        label="Alias o CBU"
        autoComplete="off"
        autoCapitalize="none"
        hint="A dónde se le transfiere el pago."
        error={errors.payoutAccount?.message}
        {...register("payoutAccount")}
      />

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">¿Cómo cobra?</legend>
        <div className="grid gap-2">
          {Object.entries(COMMISSION_MODE_LABELS).map(([value, label]) => (
            <label
              key={value}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-input bg-white px-4 font-medium transition-colors hover:bg-chrome has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                value={value}
                className="sr-only"
                {...register("commissionMode", {
                  // Cada modo tiene su unidad: el número escrito para uno no sirve para el otro.
                  onChange: () => {
                    setValue("commissionValue", "");
                    clearErrors("commissionValue");
                  },
                })}
              />
              {label}
            </label>
          ))}
        </div>
        {errors.commissionMode && <p className="text-destructive">{errors.commissionMode.message}</p>}
      </fieldset>

      {mode === "percent" ? (
        <TextField
          key="percent"
          label="Porcentaje"
          type="number"
          inputMode="numeric"
          min={1}
          max={100}
          autoComplete="off"
          hint="Sobre el precio de la actividad por la cantidad de personas, sin adicionales ni descuentos. Entero, de 1 a 100."
          error={errors.commissionValue?.message}
          {...register("commissionValue")}
        />
      ) : (
        <MoneyField
          key="fixed"
          label="Monto por reserva"
          hint="Lo que cobra por cada reserva que trae."
          error={errors.commissionValue?.message}
          {...register("commissionValue")}
        />
      )}
    </DialogForm>
  );
}

/** Alta (sin `promoter`) o edición. Cambiar la regla no toca las comisiones ya cargadas: cada reserva guarda la suya. */
export function PromoterDialog({ promoter }: { promoter?: Promoter }) {
  return (
    <FormDialog
      trigger={
        promoter ? (
          <Button variant="outline" aria-label={`Editar a ${promoter.fullName}`}>
            Editar
          </Button>
        ) : (
          <Button size="lg">
            <Plus aria-hidden />
            Agregar folletero
          </Button>
        )
      }
      title={promoter ? `Editar a ${promoter.fullName}` : "Agregar folletero"}
      description={
        promoter
          ? "Si cambiás cómo cobra, las comisiones ya cargadas no cambian: solo las que se marquen desde ahora."
          : "El teléfono es solo para llamarlo: el sistema no le manda nada."
      }
    >
      {(close) => <PromoterForm promoter={promoter} close={close} />}
    </FormDialog>
  );
}
