"use client";

import { useRouter } from "next/navigation";
import { Banknote, Landmark } from "lucide-react";
import { Controller } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { payGuide } from "@/controllers/guides.actions";
import { formatDayLong } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { payGuideSchema } from "@/models/guides.schema";
import { DialogForm, FormDialog } from "@/views/shared/form-dialog";
import { DateField } from "@/views/shared/date-field";
import { FormField } from "@/views/shared/form-field";
import { useActionForm } from "@/views/shared/use-action-form";

const METHODS = [
  { value: "cash", label: "Efectivo", icon: Banknote },
  { value: "transfer", label: "Transferencia", icon: Landmark },
] as const;

type Props = { guideId: number; guideName: string; until: string; today: string; pendingCents: number };

/** Un "Pagar $ X" por guía, con el monto a la vista; el diálogo lo repite y pide cómo se paga. */
export function PayGuideButton(props: Props) {
  return (
    <FormDialog
      trigger={
        <Button size="lg" aria-label={`Pagar ${formatMoney(props.pendingCents)} a ${props.guideName}`}>
          Pagar {formatMoney(props.pendingCents)}
        </Button>
      }
      title={`Pagar a ${props.guideName}`}
      description={`Bajadas hasta el ${formatDayLong(props.until)}. Al confirmar, esas bajadas quedan pagadas y ya no se pueden corregir.`}
    >
      {(close) => <PayForm {...props} close={close} />}
    </FormDialog>
  );
}

function PayForm({ guideId, until, today, pendingCents, close }: Props & { close: () => void }) {
  const router = useRouter();
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: payGuideSchema,
    defaultValues: { guideId, periodTo: until, paidOn: today, method: undefined, expectedCents: pendingCents, notes: "" },
    // El monto que viaja es el que se ve en pantalla (prop): si cambió, la base lo rechaza y no se paga nada.
    action: async (values) => {
      const result = await payGuide({ ...values, expectedCents: pendingCents });
      if (result.ok || result.code !== "amount_changed") return result;
      router.refresh();
      return { ok: false, message: "Se cargaron bajadas nuevas. Revisá el total antes de pagar." };
    },
    onSuccess: () => {
      toast.success(`Pago registrado: ${formatMoney(pendingCents)}.`);
      close();
    },
  });
  const { control, register, formState } = form;
  const methodError = formState.errors.method?.message;

  return (
    <DialogForm
      onSubmit={onSubmit}
      onCancel={close}
      pending={pending}
      formError={formError}
      submitLabel={`Confirmar pago de ${formatMoney(pendingCents)}`}
      pendingLabel="Pagando…"
    >
      <p className="rounded-xl bg-chrome p-4">
        Se le paga
        <span className="block text-[2rem] leading-tight font-semibold tracking-[-0.02em] tabular-nums">{formatMoney(pendingCents)}</span>
      </p>

      <fieldset aria-describedby={methodError ? "pay-method-error" : undefined} className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">Cómo se le paga</legend>
        <div className="grid grid-cols-2 gap-3">
          {METHODS.map(({ value, label, icon: Icon }) => (
            <label
              key={value}
              className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-input bg-white px-3 font-medium transition-colors hover:bg-chrome has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input type="radio" value={value} className="sr-only" {...register("method")} />
              <Icon aria-hidden />
              {label}
            </label>
          ))}
        </div>
        {methodError && (
          <p id="pay-method-error" className="text-destructive">
            {methodError}
          </p>
        )}
      </fieldset>

      <Controller
        control={control}
        name="paidOn"
        render={({ field }) => <DateField label="Fecha del pago" value={field.value} max={today} error={formState.errors.paidOn?.message} onChange={field.onChange} />}
      />

      <FormField label="Nota (opcional)" error={formState.errors.notes?.message}>
        {(control) => <Textarea {...control} maxLength={500} className="min-h-16" {...register("notes")} />}
      </FormField>
    </DialogForm>
  );
}
