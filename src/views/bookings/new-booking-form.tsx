"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useWatch } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldError } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { createBooking } from "@/controllers/bookings.actions";
import { formatTime, isCalendarDate } from "@/lib/dates";
import { depositCents, formatMoney } from "@/lib/money";
import { bookingSchema } from "@/models/bookings.schema";
import type { Activity, DaySlot, Extra } from "@/models/types";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";
import { FormAlert } from "@/views/shared/form-alert";
import { FormField, TextField } from "@/views/shared/form-field";
import { Money } from "@/views/shared/money";
import { SubmitButton } from "@/views/shared/submit-button";
import { useActionForm } from "@/views/shared/use-action-form";

type Exceeded = { capacity: number; occupied: number; requested: number };

export function NewBookingForm({
  date,
  activities,
  extras,
  slots,
  initialActivityId,
  initialTime,
}: {
  date: string;
  activities: Activity[];
  extras: Extra[];
  slots: Pick<DaySlot, "activityId" | "startTime" | "capacity" | "occupied">[];
  initialActivityId: string;
  initialTime: string;
}) {
  const router = useRouter();
  const [exceeded, setExceeded] = useState<Exceeded | null>(null);
  const [forceError, setForceError] = useState<string | null>(null);
  const [forcing, startForcing] = useTransition();
  const [, startNavigation] = useTransition();

  const { form, onSubmit, pending, formError } = useActionForm({
    schema: bookingSchema,
    defaultValues: {
      activityId: initialActivityId,
      date,
      startTime: initialTime,
      holderName: "",
      holderPhone: "",
      holderEmail: "",
      passengers: "",
      extras: [],
      notes: "",
    },
    action: async (values) => {
      const result = await createBooking(values);
      if (!result.ok && result.code === "capacity_exceeded") {
        setExceeded(result.detail as Exceeded);
        // Mensaje vacío: el aviso de cupo lo muestra el diálogo, no el cartel del formulario.
        return { ok: false, message: "" };
      }
      return result;
    },
    onSuccess: ({ id }) => router.push(`/reservas/${id}`),
  });
  const { control, register, setValue, formState } = form;
  const { fields, append, remove } = useFieldArray({ control, name: "extras" });

  const activityId = Number(useWatch({ control, name: "activityId" }));
  const startTime = String(useWatch({ control, name: "startTime" }) ?? "");
  const passengers = Number(useWatch({ control, name: "passengers" }));
  const watchedExtras = useWatch({ control, name: "extras" }) ?? [];

  const activity = activities.find((a) => a.id === activityId);
  const activitySlots = slots.filter((s) => s.activityId === activityId);
  // Un horario que no está entre los de la actividad se escribe a mano.
  const [custom, setCustom] = useState(
    () => initialTime !== "" && !slots.some((s) => s.activityId === Number(initialActivityId) && formatTime(s.startTime) === initialTime),
  );
  const showCustom = custom || (activity !== undefined && activitySlots.length === 0);

  // Lugares libres de la salida elegida; sin salida creada, rige el cupo de la actividad.
  const slot = activitySlots.find((s) => formatTime(s.startTime) === startTime);
  const free = slot ? slot.capacity - slot.occupied : startTime && activity ? activity.capacity : null;
  const validPassengers = Number.isInteger(passengers) && passengers > 0;

  // Única aritmética en el cliente: la vista previa del total con los precios que dio el servidor.
  // La reserva congela sus precios en la base.
  const extrasTotal = watchedExtras.reduce((sum, e) => {
    const qty = Number(e.quantity);
    const price = extras.find((x) => x.id === Number(e.extraId))?.priceCents ?? 0;
    return sum + (Number.isInteger(qty) && qty > 0 ? qty * price : 0);
  }, 0);
  const total = activity && validPassengers ? passengers * activity.priceCents + extrasTotal : null;

  function changeDate(value: string) {
    // La ocupación de cada horario es del día: al cambiar de día se vuelve a pedir, sin perder lo escrito.
    if (isCalendarDate(value)) startNavigation(() => router.replace(`/reservas/nueva?fecha=${value}`, { scroll: false }));
  }

  function pickTime(time: string) {
    setCustom(false);
    setValue("startTime", time, { shouldDirty: true, shouldValidate: true });
  }

  function forceCreate() {
    setForceError(null);
    startForcing(async () => {
      const result = await createBooking(form.getValues(), true);
      if (result.ok) return router.push(`/reservas/${result.data.id}`);
      setExceeded(null);
      setForceError(result.message);
    });
  }

  const slotError = formState.errors.startTime?.message;

  return (
    <form onSubmit={onSubmit} noValidate className="glass-flat flex flex-col gap-8 rounded-2xl p-5 sm:p-6">
      <FormAlert message={formError || forceError} />

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 text-xl font-semibold">Salida</legend>
        <Controller
          control={control}
          name="activityId"
          render={({ field, fieldState }) => (
            <FormField label="Actividad" error={fieldState.error?.message}>
              {(c) => (
                <Select
                  items={activities.map((a) => ({ value: String(a.id), label: a.name }))}
                  value={field.value == null || field.value === "" ? null : String(field.value)}
                  onValueChange={(v) => {
                    field.onChange(v);
                    // Los horarios son por actividad: si el elegido no existe en la nueva, se vuelve a elegir.
                    const next = slots.filter((s) => s.activityId === Number(v));
                    if (!next.some((s) => formatTime(s.startTime) === startTime)) setValue("startTime", "");
                    setCustom(false);
                  }}
                >
                  <SelectTrigger {...c} className="w-full" onBlur={field.onBlur}>
                    <SelectValue placeholder="Elegí la actividad" />
                  </SelectTrigger>
                  <SelectContent>
                    {activities.map((a) => (
                      <SelectItem key={a.id} value={String(a.id)}>
                        {a.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </FormField>
          )}
        />

        <TextField
          label="Día"
          type="date"
          error={formState.errors.date?.message}
          {...register("date", { onChange: (e) => changeDate(e.target.value) })}
        />

        <div role="group" aria-labelledby="time-legend" className="flex flex-col gap-2">
          <p id="time-legend" className="font-medium">
            Horario
          </p>
          {activity === undefined ? (
            <p className="text-muted-foreground">Elegí primero la actividad para ver sus horarios.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {activitySlots.map((s) => {
                const time = formatTime(s.startTime);
                const left = s.capacity - s.occupied;
                const selected = !showCustom && startTime === time;
                return (
                  <Button
                    key={time}
                    type="button"
                    variant={selected ? "default" : "outline"}
                    aria-pressed={selected}
                    className="h-auto min-h-14 flex-col gap-0 px-5 py-2"
                    onClick={() => pickTime(time)}
                  >
                    <span className="text-lg font-semibold tabular-nums">{time}</span>
                    <span className="text-[1rem] font-normal tabular-nums">{left > 0 ? `quedan ${left}` : "completo"}</span>
                  </Button>
                );
              })}
              <Button
                type="button"
                variant={showCustom ? "default" : "outline"}
                aria-pressed={showCustom}
                className="h-auto min-h-14 px-5"
                onClick={() => {
                  setCustom(true);
                  setValue("startTime", "");
                }}
              >
                Otro horario
              </Button>
            </div>
          )}
          {showCustom ? (
            <TextField label="Hora de salida" type="time" error={slotError} {...register("startTime")} />
          ) : (
            slotError && <FieldError>{slotError}</FieldError>
          )}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 text-xl font-semibold">Titular</legend>
        <TextField label="Nombre y apellido" autoComplete="off" error={formState.errors.holderName?.message} {...register("holderName")} />
        <TextField
          label="Teléfono"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          hint="Con código de área, por ejemplo 261 555 0101."
          error={formState.errors.holderPhone?.message}
          {...register("holderPhone")}
        />
        <TextField
          label="Mail (opcional, pero conviene cargarlo)"
          type="email"
          inputMode="email"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          error={formState.errors.holderEmail?.message}
          {...register("holderEmail")}
        />
      </fieldset>

      <fieldset className="flex flex-col gap-5">
        <legend className="mb-4 text-xl font-semibold">Personas y adicionales</legend>
        <TextField
          label="Cantidad de personas"
          type="number"
          inputMode="numeric"
          min={1}
          autoComplete="off"
          hint={
            free === null
              ? undefined
              : passengers > free
                ? `Quedan ${Math.max(free, 0)} lugares en esta salida y estás cargando ${passengers}. Al guardar te pedimos confirmar.`
                : `Quedan ${free} lugares en esta salida.`
          }
          error={formState.errors.passengers?.message}
          {...register("passengers")}
        />

        {extras.length > 0 && (
          <div className="flex flex-col gap-2">
            <p className="font-medium">Adicionales</p>
            <ul className="divide-y divide-border rounded-xl border border-border">
              {extras.map((extra) => {
                const index = fields.findIndex((f) => Number(f.extraId) === extra.id);
                const checked = index >= 0;
                return (
                  <li key={extra.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-1">
                    <Label htmlFor={`extra-${extra.id}`} className="min-h-11 flex-1 cursor-pointer gap-3 py-2 text-base">
                      <Checkbox
                        id={`extra-${extra.id}`}
                        checked={checked}
                        onCheckedChange={(on) =>
                          on ? append({ extraId: String(extra.id), quantity: validPassengers ? String(passengers) : "1" }) : remove(index)
                        }
                      />
                      <span>{extra.name}</span>
                      <span className="text-muted-foreground tabular-nums">{formatMoney(extra.priceCents)} por persona</span>
                    </Label>
                    {checked && (
                      <div className="flex flex-col gap-1 pb-2 sm:w-44 sm:pb-0">
                        <TextField
                          label="Para cuántas personas"
                          type="number"
                          inputMode="numeric"
                          min={1}
                          error={formState.errors.extras?.[index]?.quantity?.message}
                          {...register(`extras.${index}.quantity`)}
                        />
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        <FormField label="Notas (opcional)" error={formState.errors.notes?.message}>
          {(c) => <Textarea {...c} {...register("notes")} />}
        </FormField>
      </fieldset>

      <div className="flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-lg">
          {total === null ? (
            <span className="text-muted-foreground">El total aparece cuando elegís la actividad y cuántas personas van.</span>
          ) : (
            <>
              <span className="text-muted-foreground">Total </span>
              <Money cents={total} className="text-2xl font-semibold" />
              <span className="ml-3 text-muted-foreground">
                Seña (30%) <Money cents={depositCents(total)} className="font-medium text-foreground" />
              </span>
            </>
          )}
        </p>
        <SubmitButton size="lg" pending={pending} pendingLabel="Guardando…">
          Guardar reserva
        </SubmitButton>
      </div>

      <ConfirmDialog
        open={exceeded !== null}
        onOpenChange={(open) => !open && setExceeded(null)}
        title="La salida no tiene lugar"
        description={
          exceeded
            ? `Quedan ${Math.max(exceeded.capacity - exceeded.occupied, 0)} lugares y estás cargando ${exceeded.requested}. ¿Cargar igual?`
            : ""
        }
        confirmLabel="Cargar igual"
        pending={forcing}
        onConfirm={forceCreate}
      />
    </form>
  );
}
