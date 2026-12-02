"use client";

import { useState } from "react";
import { ChevronDown, Paperclip, Plus } from "lucide-react";
import { Controller, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { registerPayment } from "@/controllers/payments.actions";
import { todayInArgentina } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { discountCents, formatMoney, moneyInputText, parseMoneyCents } from "@/lib/money";
import { paymentSchema, PAYMENT_METHOD_LABELS, RECEIPT_TYPES } from "@/models/payments.schema";
import type { Account, PaymentMethod } from "@/models/types";
import { FormAlert } from "@/views/shared/form-alert";
import { DateField } from "@/views/shared/date-field";
import { FormField, TextField } from "@/views/shared/form-field";
import { MoneyField } from "@/views/shared/money-field";
import { Money } from "@/views/shared/money";
import { SubmitButton } from "@/views/shared/submit-button";
import { useActionForm } from "@/views/shared/use-action-form";
import { METHOD_ICONS } from "./method-icons";

const NO_ACCOUNT = "0";

/**
 * Cuerpo del panel "Cobrar": el monto grande ya precargado con el saldo, tres medios de pago a la vista y
 * lo demás (descuento, día, notas) plegado hasta que se pida. El padre lo monta recién al abrir, así cada
 * cobro arranca con el saldo vigente.
 */
export function PaymentForm({
  bookingId,
  balanceCents,
  accounts,
  onDone,
}: {
  bookingId: number;
  balanceCents: number;
  accounts: Account[];
  onDone: () => void;
}) {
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
    onSuccess: () => {
      toast.success("El pago quedó cargado.");
      onDone();
    },
  });
  const { control, register, setValue, trigger, formState } = form;
  const { errors } = formState;
  const [moreOpen, setMoreOpen] = useState(false);
  // Un error en un campo plegado lo abre: nadie tiene que adivinar por qué no guarda.
  const showMore = moreOpen || !!errors.paidOn || !!errors.notes;

  const method = useWatch({ control, name: "method" }) as PaymentMethod | undefined;
  const hasDiscount = useWatch({ control, name: "hasDiscount" });
  const covered = parseMoneyCents(String(useWatch({ control, name: "covered" }) ?? ""));
  const percent = Number(useWatch({ control, name: "discountPercent" }));

  // Única aritmética en el cliente, con las funciones de money.ts: el servidor recalcula todo.
  const validPercent = hasDiscount && Number.isInteger(percent) && percent >= 1 && percent <= 100;
  const discount = covered && validPercent ? discountCents(covered, percent) : 0;
  const toCollect = covered ? covered - discount : null;

  const accountOptions = [
    ...(method === "card" ? [{ value: NO_ACCOUNT, label: "Sin cuenta" }] : []),
    ...accounts.map((a) => ({ value: String(a.id), label: a.label })),
  ];

  return (
    <form onSubmit={onSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-5 pb-6">
        <FormAlert message={formError} />

        <MoneyField
          label="¿Cuánto paga?"
          // El error del servidor ya repite el saldo: sin el aviso duplicado.
          hint={errors.covered ? undefined : `El saldo es ${formatMoney(balanceCents)}.`}
          error={errors.covered?.message}
          className="h-16 rounded-2xl pl-9 text-3xl font-semibold tabular-nums"
          {...register("covered")}
        />

        <div role="group" aria-labelledby="method-legend" className="flex flex-col gap-2">
          <p id="method-legend" className="font-medium">
            ¿Cómo pagó?
          </p>
          <Controller
            control={control}
            name="method"
            render={({ field }) => (
              <div className="grid gap-2 sm:grid-cols-3">
                {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => {
                  const Icon = METHOD_ICONS[m];
                  const selected = field.value === m;
                  return (
                    <Button
                      key={m}
                      type="button"
                      variant="outline"
                      aria-pressed={selected}
                      className={cn(
                        "h-auto min-h-14 justify-start gap-3 rounded-2xl px-4 py-3 sm:min-h-20 sm:flex-col sm:justify-center sm:gap-1.5 sm:px-1",
                        selected && "border-ink bg-ink text-white hover:bg-ink hover:text-white",
                      )}
                      onClick={() => {
                        field.onChange(m);
                        // Efectivo no lleva cuenta; con una sola cuenta activa no hay nada que elegir.
                        setValue("accountId", m !== "cash" && accounts.length === 1 ? String(accounts[0].id) : "");
                      }}
                    >
                      <Icon className="size-6" aria-hidden />
                      {PAYMENT_METHOD_LABELS[m]}
                    </Button>
                  );
                })}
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

        <Controller
          control={control}
          name="receipt"
          render={({ field, fieldState }) => (
            <FormField label="Comprobante (opcional)" hint="Foto (JPG, PNG o WEBP) o PDF, de hasta 3 MB." error={fieldState.error?.message}>
              {(c) => (
                <div className="flex flex-wrap items-center gap-3">
                  {/* El input real queda en sr-only: sigue enfocable y la etiqueta lo dispara; el anillo de foco lo muestra el botón. */}
                  <label
                    htmlFor={c.id}
                    className={cn(buttonVariants({ variant: "outline" }), "cursor-pointer has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50")}
                  >
                    <Paperclip aria-hidden />
                    {field.value ? "Cambiar comprobante" : "Adjuntar comprobante"}
                    <input
                      {...c}
                      type="file"
                      className="sr-only"
                      accept={RECEIPT_TYPES.join(",")}
                      onBlur={field.onBlur}
                      onChange={(e) => {
                        field.onChange(e.target.files?.[0] ?? null);
                        // Se avisa apenas se elige el archivo, no recién al guardar.
                        void trigger("receipt");
                      }}
                    />
                  </label>
                  {field.value && <span className="min-w-0 break-all font-medium">{field.value.name}</span>}
                </div>
              )}
            </FormField>
          )}
        />

        {hasDiscount ? (
          <div className="flex flex-col gap-3 rounded-2xl bg-chrome p-4">
            <div className="flex items-end gap-3">
              <div className="w-44 shrink-0">
                <TextField
                  label="Descuento, en %"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={100}
                  autoComplete="off"
                  autoFocus
                  hint="Entero, de 1 a 100."
                  error={errors.discountPercent?.message}
                  {...register("discountPercent")}
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                className="mb-6"
                onClick={() => {
                  setValue("hasDiscount", false);
                  setValue("discountPercent", "");
                }}
              >
                Quitar descuento
              </Button>
            </div>
            <p aria-live="polite" className="text-lg">
              {covered && validPercent ? (
                <>
                  Descuento <Money cents={discount} className="font-semibold" />
                  <span aria-hidden> · </span>
                  A cobrar <Money cents={covered - discount} className="font-semibold" />
                </>
              ) : (
                <span className="text-muted-foreground">Escribí el porcentaje y te mostramos cuánto hay que cobrar.</span>
              )}
            </p>
          </div>
        ) : (
          <Button type="button" variant="ghost" className="-ml-3 w-fit" onClick={() => setValue("hasDiscount", true)}>
            <Plus aria-hidden />
            Agregar descuento
          </Button>
        )}

        <div className="flex flex-col gap-4">
          <Button
            type="button"
            variant="ghost"
            className="-ml-3 w-fit"
            aria-expanded={showMore}
            onClick={() => setMoreOpen(!showMore)}
          >
            <ChevronDown className={cn("transition-transform motion-reduce:transition-none", showMore && "rotate-180")} aria-hidden />
            Cambiar el día o agregar notas
          </Button>
          {showMore && (
            <>
              <Controller
                control={control}
                name="paidOn"
                render={({ field }) => <DateField label="Día del pago" value={field.value} max={todayInArgentina()} error={errors.paidOn?.message} onChange={field.onChange} />}
              />
              <FormField label="Notas (opcional)" error={errors.notes?.message}>
                {(c) => <Textarea {...c} {...register("notes")} />}
              </FormField>
            </>
          )}
        </div>
      </div>

      <div className="border-t border-line bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <SubmitButton size="lg" pending={pending} pendingLabel="Guardando…" className="h-14 w-full text-lg">
          {toCollect ? `Registrar pago de ${formatMoney(toCollect)}` : "Registrar pago"}
        </SubmitButton>
      </div>
    </form>
  );
}
