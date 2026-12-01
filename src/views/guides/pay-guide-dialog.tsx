"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { payGuide } from "@/controllers/guides.actions";
import { formatDayLong } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { payGuideSchema } from "@/models/guides.schema";
import { DialogForm, FormDialog } from "@/views/shared/form-dialog";
import { TextField } from "@/views/shared/form-field";
import { useActionForm } from "@/views/shared/use-action-form";

const METHODS = [
  { value: "cash", label: "Efectivo" },
  { value: "transfer", label: "Transferencia" },
] as const;

type Props = { guideId: number; guideName: string; until: string; today: string; pendingCents: number };

/** Hay un Pagar por guía: el botón primario de la pantalla es el de confirmar dentro del diálogo. */
export function PayGuideButton(props: Props) {
  return (
    <FormDialog
      trigger={
        <Button variant="outline" size="lg">
          Pagar a {props.guideName}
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
  const { register, formState } = form;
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
      <p className="rounded-xl bg-accent p-4 text-accent-foreground">
        Se le paga
        <span className="block text-[1.75rem] leading-tight font-semibold tabular-nums">{formatMoney(pendingCents)}</span>
      </p>

      <TextField label="Fecha del pago" type="date" max={today} error={formState.errors.paidOn?.message} {...register("paidOn")} />

      <fieldset aria-describedby={methodError ? "pay-method-error" : undefined} className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">Cómo se le paga</legend>
        <div className="grid grid-cols-2 gap-3">
          {METHODS.map(({ value, label }) => (
            <label
              key={value}
              className="flex min-h-12 cursor-pointer items-center justify-center rounded-xl border border-input bg-background px-3 font-medium transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input type="radio" value={value} className="sr-only" {...register("method")} />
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
    </DialogForm>
  );
}
