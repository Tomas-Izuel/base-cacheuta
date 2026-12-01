"use client";

import { Controller, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { registerPayment } from "@/controllers/payments.actions";
import { todayInArgentina } from "@/lib/dates";
import { discountCents, formatMoney, moneyInputText, parseMoneyCents } from "@/lib/money";
import { paymentSchema, PAYMENT_METHOD_LABELS, RECEIPT_TYPES } from "@/models/payments.schema";
import type { Account, PaymentMethod } from "@/models/types";
import { FormAlert } from "@/views/shared/form-alert";
import { FormField, TextField } from "@/views/shared/form-field";
import { MoneyField } from "@/views/shared/money-field";
import { Money } from "@/views/shared/money";
import { SubmitButton } from "@/views/shared/submit-button";
import { useActionForm } from "@/views/shared/use-action-form";

const NO_ACCOUNT = "0";

/**
 * Cargar un pago. El padre lo remonta (`key`) cuando cambian el saldo o los pagos, así el
 * "cuánto cubre" vuelve a quedar precargado con el saldo nuevo.
 */
export function PaymentForm({ bookingId, balanceCents, accounts }: { bookingId: number; balanceCents: number; accounts: Account[] }) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: paymentSchema,
    defaultValues: {
      paidOn: todayInArgentina(),
      method: undefined,
      accountId: "",
      covered: moneyInputText(balanceCents),
      hasDiscount: false,
      discountPercent: "",
      receipt: null,
      notes: "",
    },
    action: (v) => {
      // Pasarse del saldo es la falla previsible: se corta antes de subir el comprobante (si no, queda huérfano).
      const coveredCents = parseMoneyCents(String(v.covered));
      if (coveredCents !== null && coveredCents > balanceCents) {
        const message = `El saldo es ${formatMoney(balanceCents)}. Cargá un monto igual o menor.`;
        return Promise.resolve({ ok: false as const, message, fieldErrors: { covered: [message] } });
      }
      const data = new FormData();
      data.set("paidOn", v.paidOn);
      data.set("method", v.method);
      data.set("accountId", v.method !== "cash" && Number(v.accountId) ? String(v.accountId) : "");
      data.set("covered", v.covered);
      data.set("hasDiscount", String(v.hasDiscount));
      data.set("discountPercent", String(v.discountPercent ?? ""));
      if (v.receipt) data.set("receipt", v.receipt);
      data.set("notes", v.notes);
      return registerPayment(bookingId, data);
    },
    onSuccess: () => toast.success("El pago quedó cargado."),
  });
  const { control, register, setValue, trigger, formState } = form;
  const { errors } = formState;

  const method = useWatch({ control, name: "method" }) as PaymentMethod | undefined;
  const hasDiscount = useWatch({ control, name: "hasDiscount" });
  const covered = parseMoneyCents(String(useWatch({ control, name: "covered" }) ?? ""));
  const percent = Number(useWatch({ control, name: "discountPercent" }));

  // Única aritmética en el cliente, con las funciones de money.ts: el servidor recalcula todo.
  const validPercent = hasDiscount && Number.isInteger(percent) && percent >= 1 && percent <= 100;
  const discount = covered && validPercent ? discountCents(covered, percent) : 0;

  const accountOptions = [
    ...(method === "card" ? [{ value: NO_ACCOUNT, label: "Sin cuenta" }] : []),
    ...accounts.map((a) => ({ value: String(a.id), label: a.label })),
  ];

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <FormAlert message={formError} />

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Día del pago" type="date" max={todayInArgentina()} error={errors.paidOn?.message} {...register("paidOn")} />
        <MoneyField
          label="Cuánto cubre este pago"
          // El error del servidor ya repite el saldo: sin el aviso duplicado.
          hint={errors.covered ? undefined : `El saldo es ${formatMoney(balanceCents)}.`}
          error={errors.covered?.message}
          {...register("covered")}
        />
      </div>

      <div role="group" aria-labelledby="method-legend" className="flex flex-col gap-2">
        <p id="method-legend" className="font-medium">
          Cómo pagó
        </p>
        <Controller
          control={control}
          name="method"
          render={({ field }) => (
            <div className="flex flex-wrap gap-2">
              {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => (
                <Button
                  key={m}
                  type="button"
                  variant={field.value === m ? "default" : "outline"}
                  aria-pressed={field.value === m}
                  className="h-auto min-h-14 flex-1 px-5 sm:flex-none"
                  onClick={() => {
                    field.onChange(m);
                    // Efectivo no lleva cuenta; al cambiar de medio se vuelve a elegir.
                    setValue("accountId", "");
                  }}
                >
                  {PAYMENT_METHOD_LABELS[m]}
                </Button>
              ))}
            </div>
          )}
        />
        {errors.method && <FieldError>{errors.method.message}</FieldError>}
      </div>

      {(method === "transfer" || method === "card") && (
        <Controller
          control={control}
          name="accountId"
          render={({ field, fieldState }) => (
            <FormField
              label={method === "transfer" ? "Cuenta a la que llegó" : "Cuenta de destino (opcional)"}
              hint={accounts.length === 0 ? "No hay cuentas activas. Cargalas en Ajustes, en Cuentas." : undefined}
              error={fieldState.error?.message}
            >
              {(c) => (
                <Select
                  items={accountOptions}
                  value={field.value === "" || field.value == null ? null : String(field.value)}
                  onValueChange={(v) => field.onChange(v)}
                >
                  <SelectTrigger {...c} className="w-full" onBlur={field.onBlur}>
                    <SelectValue placeholder="Elegí la cuenta" />
                  </SelectTrigger>
                  <SelectContent>
                    {accountOptions.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </FormField>
          )}
        />
      )}

      <div className="flex flex-col gap-3">
        <Controller
          control={control}
          name="hasDiscount"
          render={({ field }) => (
            <Label htmlFor="has-discount" className="min-h-11 w-fit cursor-pointer gap-3 text-base">
              <Checkbox id="has-discount" checked={field.value} onCheckedChange={(on) => field.onChange(on)} />
              Aplicar un descuento a este pago
            </Label>
          )}
        />
        {hasDiscount && (
          <TextField
            label="Descuento en porcentaje"
            type="number"
            inputMode="numeric"
            min={1}
            max={100}
            autoComplete="off"
            className="sm:max-w-40"
            hint="Un número entero de 1 a 100."
            error={errors.discountPercent?.message}
            {...register("discountPercent")}
          />
        )}
      </div>

      <Controller
        control={control}
        name="receipt"
        render={({ field, fieldState }) => (
          <FormField
            label="Comprobante (opcional)"
            hint="Foto (JPG, PNG o WEBP) o PDF, de hasta 3 MB."
            error={fieldState.error?.message}
          >
            {(c) => (
              <Input
                {...c}
                type="file"
                accept={RECEIPT_TYPES.join(",")}
                onBlur={field.onBlur}
                onChange={(e) => {
                  field.onChange(e.target.files?.[0] ?? null);
                  // Se avisa apenas se elige el archivo, no recién al guardar.
                  void trigger("receipt");
                }}
              />
            )}
          </FormField>
        )}
      />

      <FormField label="Notas (opcional)" error={errors.notes?.message}>
        {(c) => <Textarea {...c} {...register("notes")} />}
      </FormField>

      <div className="flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p aria-live="polite" className="flex flex-col gap-1 text-lg">
          {covered ? (
            <>
              {hasDiscount && (
                <span>
                  <span className="text-muted-foreground">Descuento: </span>
                  <Money cents={discount} className="font-medium" />
                </span>
              )}
              <span>
                <span className="text-muted-foreground">A cobrar: </span>
                <Money cents={covered - discount} className="text-2xl font-semibold" />
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">Escribí cuánto cubre el pago y te mostramos cuánto hay que cobrar.</span>
          )}
        </p>
        <SubmitButton size="lg" pending={pending} pendingLabel="Guardando…">
          Cargar pago
        </SubmitButton>
      </div>
    </form>
  );
}
