"use client";

import { useState } from "react";
import { ChevronDown, Paperclip, Plus } from "lucide-react";
import { Controller, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldError } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { registerPayment } from "@/controllers/payments.actions";
import { todayInArgentina } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { formatMoney, moneyInputText, parseMoneyCents, percentText } from "@/lib/money";
import { DISCOUNT_MODES, paymentSchema, PAYMENT_METHOD_LABELS, RECEIPT_TYPES, resolveDiscount } from "@/models/payments.schema";
import type { Account, BookingDetail, PaymentMethod, Promoter } from "@/models/types";
import { FormAlert } from "@/views/shared/form-alert";
import { DateField } from "@/views/shared/date-field";
import { FormField, TextField } from "@/views/shared/form-field";
import { MoneyField } from "@/views/shared/money-field";
import { Money } from "@/views/shared/money";
import { SubmitButton } from "@/views/shared/submit-button";
import { useActionForm } from "@/views/shared/use-action-form";
import { PromoterSelect } from "@/views/promoters/promoter-select";
import { METHOD_ICONS } from "./method-icons";

const NO_ACCOUNT = "0";

type DiscountMode = (typeof DISCOUNT_MODES)[number];

// Un solo campo que cambia de rótulo según cómo se carga el descuento.
const DISCOUNT_MODE_COPY: Record<DiscountMode, { button: string; label: string }> = {
  percent: { button: "Porcentaje", label: "Descuento, en %" },
  amount: { button: "Monto fijo", label: "Descuento, en pesos" },
  final: { button: "Valor final", label: "¿Cuánto paga al final?" },
};

/**
 * Cuerpo del panel "Cobrar": el monto grande ya precargado con el saldo, tres medios de pago a la vista y
 * lo demás (descuento, día, notas) plegado hasta que se pida. El padre lo monta recién al abrir, así cada
 * cobro arranca con el saldo vigente.
 */
export function PaymentForm({
  bookingId,
  balanceCents,
  accounts,
  promoters,
  commission,
  onDone,
}: {
  bookingId: number;
  balanceCents: number;
  accounts: Account[];
  /** Los folleteros activos que se pueden elegir. */
  promoters: Promoter[];
  /** La comisión que la reserva ya tiene: se ve, no se vuelve a marcar. */
  commission: BookingDetail["commission"];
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
      discountMode: "percent",
      discountValue: "",
      hasCommission: false,
      promoterId: "",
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
      data.set("discountMode", v.discountMode);
      data.set("discountValue", String(v.discountValue ?? ""));
      data.set("hasCommission", String(v.hasCommission));
      data.set("promoterId", String(v.promoterId ?? ""));
      if (v.receipt) data.set("receipt", v.receipt);
      data.set("notes", v.notes);
      return registerPayment(bookingId, data);
    },
    onSuccess: () => {
      toast.success("El pago quedó cargado.");
      onDone();
    },
  });
  const { control, register, setValue, clearErrors, trigger, formState } = form;
  const { errors } = formState;
  const [moreOpen, setMoreOpen] = useState(false);
  // Un error en un campo plegado lo abre: nadie tiene que adivinar por qué no guarda.
  const showMore = moreOpen || !!errors.paidOn || !!errors.notes;

  const method = useWatch({ control, name: "method" }) as PaymentMethod | undefined;
  const hasDiscount = useWatch({ control, name: "hasDiscount" });
  const covered = parseMoneyCents(String(useWatch({ control, name: "covered" }) ?? ""));
  const discountMode = useWatch({ control, name: "discountMode" }) as DiscountMode;
  const discountValue = String(useWatch({ control, name: "discountValue" }) ?? "");
  const hasCommission = useWatch({ control, name: "hasCommission" });

  // La cuenta del descuento es la del esquema (la misma que usa el servidor): acá solo se muestra.
  const resolved = hasDiscount && covered && discountValue.trim() ? resolveDiscount(discountMode, discountValue, covered) : null;
  const discount = resolved && "cents" in resolved ? resolved.cents : null;
  const toCollect = covered ? covered - (discount ?? 0) : null;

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
            <div role="group" aria-labelledby="discount-legend" className="flex flex-col gap-2">
              <p id="discount-legend" className="font-medium">
                ¿Cómo cargás el descuento?
              </p>
              <div className="grid grid-cols-3 gap-2">
                {DISCOUNT_MODES.map((m) => (
                  <Button
                    key={m}
                    type="button"
                    variant="outline"
                    aria-pressed={discountMode === m}
                    className={cn(
                      "h-auto min-h-12 px-2 py-2 whitespace-normal",
                      discountMode === m && "border-ink bg-ink text-white hover:bg-ink hover:text-white",
                    )}
                    onClick={() => {
                      // Cada modo tiene su unidad: lo escrito para uno no sirve para el otro.
                      setValue("discountMode", m);
                      setValue("discountValue", "");
                      clearErrors("discountValue");
                    }}
                  >
                    {DISCOUNT_MODE_COPY[m].button}
                  </Button>
                ))}
              </div>
            </div>
            {discountMode === "percent" ? (
              <TextField
                key="percent"
                label={DISCOUNT_MODE_COPY.percent.label}
                type="number"
                inputMode="numeric"
                min={1}
                max={100}
                autoComplete="off"
                hint="Entero, de 1 a 100."
                error={errors.discountValue?.message}
                {...register("discountValue")}
              />
            ) : (
              <MoneyField key={discountMode} label={DISCOUNT_MODE_COPY[discountMode].label} error={errors.discountValue?.message} {...register("discountValue")} />
            )}
            <p aria-live="polite" className="text-lg">
              {covered && discount !== null ? (
                <>
                  Descuento <Money cents={discount} className="font-semibold" /> ({percentText(discount, covered)})
                  <span aria-hidden> · </span>
                  A cobrar <Money cents={covered - discount} className="font-semibold" />
                </>
              ) : (
                <span className="text-muted-foreground">Escribí el valor y te mostramos el descuento y cuánto hay que cobrar.</span>
              )}
            </p>
            <Button
              type="button"
              variant="ghost"
              className="-ml-3 w-fit"
              onClick={() => {
                setValue("hasDiscount", false);
                setValue("discountMode", "percent");
                setValue("discountValue", "");
                clearErrors("discountValue");
              }}
            >
              Quitar descuento
            </Button>
          </div>
        ) : (
          <Button type="button" variant="ghost" className="-ml-3 w-fit" onClick={() => setValue("hasDiscount", true)}>
            <Plus aria-hidden />
            Agregar descuento
          </Button>
        )}

        {commission ? (
          <p>
            <span className="font-medium">Comisión:</span> {commission.promoterName} · <Money cents={commission.cents} className="font-semibold" />
          </p>
        ) : (
          promoters.length > 0 && (
            <div className="flex flex-col gap-3">
              <Controller
                control={control}
                name="hasCommission"
                render={({ field }) => (
                  <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border border-input bg-white px-4 font-medium">
                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                    Esta reserva vino por un folletero
                  </label>
                )}
              />
              {hasCommission && (
                <Controller
                  control={control}
                  name="promoterId"
                  render={({ field, fieldState }) => <PromoterSelect promoters={promoters} field={field} fieldState={fieldState} />}
                />
              )}
            </div>
          )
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
