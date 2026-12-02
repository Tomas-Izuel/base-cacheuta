"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldError } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createBooking } from "@/controllers/bookings.actions";
import { formatTime, isCalendarDate } from "@/lib/dates";
import { depositCents, formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { bookingSchema } from "@/models/bookings.schema";
import type { Activity, DaySlot, Extra } from "@/models/types";
import { ActivityIcon, activityTone } from "@/views/shared/activity-pill";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";
import { DateField } from "@/views/shared/date-field";
import { FormAlert } from "@/views/shared/form-alert";
import { FormField, TextField } from "@/views/shared/form-field";
import { Money } from "@/views/shared/money";
import { QuantityStepper } from "@/views/shared/quantity-stepper";
import { SubmitButton } from "@/views/shared/submit-button";
import { TimeField } from "@/views/shared/time-field";
import { useActionForm } from "@/views/shared/use-action-form";

type Exceeded = { capacity: number; occupied: number; requested: number };

export function NewBookingForm({
  date,
  activities,
  extras,
  slots,
  initialActivityId,
  initialTime,
  inDrawer = false,
}: {
  date: string;
  activities: Activity[];
  extras: Extra[];
  slots: Pick<DaySlot, "activityId" | "startTime" | "capacity" | "occupied">[];
  initialActivityId: string;
  initialTime: string;
  /** En el panel lateral el resumen es el pie fijo del panel; en la página, queda pegado abajo de la ventana. */
  inDrawer?: boolean;
}) {
  const router = useRouter();
  // El día desde el que se abrió el panel: Next no navega a la URL de la página que ya está debajo del panel,
  // así que ahí se cierra con "atrás"; si la reserva es de otro día, se va a ese día.
  const openedOn = useRef(date).current;
  // Se vuelve al día de la reserva y la reserva se abre desde el aviso.
  // shortcut: createBooking no devuelve la salida, así que "Ver reserva" abre la reserva y no el panel de la salida.
  function saved(id: number) {
    const day = form.getValues("date");
    if (inDrawer && day === openedOn) router.back();
    else router.replace(`/dia/${day}`);
    toast.success("Reserva guardada", { action: { label: "Ver reserva", onClick: () => router.push(`/reservas/${id}`) } });
  }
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
    onSuccess: ({ id }) => saved(id),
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
    () =>
      initialTime !== "" &&
      !slots.some(
        (s) =>
          s.activityId === Number(initialActivityId) &&
          formatTime(s.startTime) === initialTime,
      ),
  );
  const showCustom =
    custom || (activity !== undefined && activitySlots.length === 0);

  // Lugares libres de la salida elegida; sin salida creada, rige el cupo de la actividad.
  const slot = activitySlots.find((s) => formatTime(s.startTime) === startTime);
  const free = slot
    ? slot.capacity - slot.occupied
    : startTime && activity
      ? activity.capacity
      : null;
  const validPassengers = Number.isInteger(passengers) && passengers > 0;
  // Cuántas personas sobran respecto de los lugares libres (0 si entra).
  const overBy = free !== null && validPassengers ? Math.max(passengers - Math.max(free, 0), 0) : 0;

  // Única aritmética en el cliente: la vista previa del total con los precios que dio el servidor.
  // La reserva congela sus precios en la base.
  const extrasTotal = watchedExtras.reduce((sum, e) => {
    const qty = Number(e.quantity);
    const price =
      extras.find((x) => x.id === Number(e.extraId))?.priceCents ?? 0;
    return sum + (Number.isInteger(qty) && qty > 0 ? qty * price : 0);
  }, 0);
  const total =
    activity && validPassengers
      ? passengers * activity.priceCents + extrasTotal
      : null;

  function changeDate(value: string) {
    // La ocupación de cada horario es del día: al cambiar de día se vuelve a pedir, sin perder lo escrito.
    if (isCalendarDate(value))
      startNavigation(() =>
        router.replace(`/reservas/nueva?fecha=${value}`, { scroll: false }),
      );
  }

  function pickTime(time: string) {
    setCustom(false);
    setValue("startTime", time, { shouldDirty: true, shouldValidate: true });
  }

  function forceCreate() {
    setForceError(null);
    startForcing(async () => {
      const result = await createBooking(form.getValues(), true);
      if (result.ok) return saved(result.data.id);
      setExceeded(null);
      setForceError(result.message);
    });
  }

  const slotError = formState.errors.startTime?.message;
  const people = validPassengers
    ? `${passengers} ${passengers === 1 ? "persona" : "personas"}`
    : null;

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className={cn("flex flex-col", inDrawer && "min-h-0 flex-1")}
    >
      <div
        className={cn(
          "flex flex-col gap-8",
          inDrawer && "min-h-0 flex-1 overflow-y-auto px-5 pb-8",
        )}
      >
        <FormAlert message={formError || forceError} />

        <fieldset className="flex flex-col gap-5">
          <legend className="mb-4 text-xl font-semibold">Cuándo</legend>
          <Controller
            control={control}
            name="activityId"
            render={({ field, fieldState }) => (
              <div
                role="group"
                aria-labelledby="activity-legend"
                aria-describedby={fieldState.error ? "activity-error" : undefined}
                className="flex flex-col gap-2"
              >
                <p id="activity-legend" className="font-medium">
                  Actividad
                </p>
                <div className="flex flex-wrap gap-2">
                  {activities.map((a) => {
                    const tone = activityTone(a.id);
                    const selected = Number(field.value) === a.id;
                    return (
                      <button
                        key={a.id}
                        type="button"
                        aria-pressed={selected}
                        className={cn(
                          "inline-flex min-h-12 items-center gap-2 rounded-full border-2 px-4 text-[1.0625rem] font-semibold transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ink",
                          !selected &&
                            "border-line bg-white text-ink hover:bg-chrome",
                        )}
                        style={
                          selected
                            ? {
                                background: tone.bg,
                                color: tone.fg,
                                borderColor: tone.dot,
                              }
                            : undefined
                        }
                        onClick={() => {
                          field.onChange(String(a.id));
                          // Los horarios son por actividad: si el elegido no existe en la nueva, se vuelve a elegir.
                          const next = slots.filter(
                            (x) => x.activityId === a.id,
                          );
                          if (
                            !next.some(
                              (x) => formatTime(x.startTime) === startTime,
                            )
                          )
                            setValue("startTime", "");
                          setCustom(false);
                        }}
                      >
                        <ActivityIcon name={a.name} className="size-5" />
                        {a.name}
                      </button>
                    );
                  })}
                </div>
                {fieldState.error && (
                  <FieldError id="activity-error">{fieldState.error.message}</FieldError>
                )}
              </div>
            )}
          />

          <Controller
            control={control}
            name="date"
            render={({ field, fieldState }) => (
              <DateField
                label="Día"
                value={field.value}
                error={fieldState.error?.message}
                className="sm:max-w-80"
                onChange={(day) => {
                  field.onChange(day);
                  changeDate(day);
                }}
              />
            )}
          />

          <div
            role="group"
            aria-labelledby="time-legend"
            aria-describedby={slotError && !showCustom ? "time-error" : undefined}
            className="flex flex-col gap-2"
          >
            <p id="time-legend" className="font-medium">
              Horario
            </p>
            {activity === undefined ? (
              <p className="text-muted-foreground">
                Elegí primero la actividad para ver sus horarios.
              </p>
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
                      variant="outline"
                      aria-pressed={selected}
                      className={cn(
                        "h-auto min-h-16 min-w-28 flex-col gap-0 rounded-2xl px-5 py-2",
                        selected &&
                          "border-ink bg-ink text-white hover:bg-ink hover:text-white",
                      )}
                      onClick={() => pickTime(time)}
                    >
                      <span className="text-xl font-semibold tabular-nums">
                        {time}
                      </span>
                      <span className="text-base font-normal tabular-nums">
                        {left > 0 ? `quedan ${left}` : "completo"}
                      </span>
                    </Button>
                  );
                })}
                <Button
                  type="button"
                  variant="outline"
                  aria-pressed={showCustom}
                  className={cn(
                    "h-auto min-h-16 rounded-2xl px-5",
                    showCustom &&
                      "border-ink bg-ink text-white hover:bg-ink hover:text-white",
                  )}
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
              <Controller
                control={control}
                name="startTime"
                render={({ field }) => (
                  <TimeField label="Hora de salida" value={field.value} error={slotError} onChange={field.onChange} />
                )}
              />
            ) : (
              slotError && <FieldError id="time-error">{slotError}</FieldError>
            )}
          </div>
        </fieldset>

        <div className="border-t border-line pt-6">
          <fieldset className="flex flex-col gap-5">
            <legend className="mb-4 text-xl font-semibold">Quiénes</legend>
            <TextField
              label="Nombre y apellido de quien reserva"
              autoComplete="off"
              error={formState.errors.holderName?.message}
              {...register("holderName")}
            />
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
            <Controller
              control={control}
              name="passengers"
              render={({ field, fieldState }) => (
                <FormField
                  label="Cantidad de personas"
                  hint={free === null || overBy > 0 ? undefined : `Quedan ${free} ${free === 1 ? "lugar" : "lugares"} en esta salida.`}
                  error={fieldState.error?.message}
                >
                  {(c) => (
                    <QuantityStepper
                      {...c}
                      {...field}
                      value={String(field.value ?? "")}
                      className={cn(overBy > 0 && "border-warn ring-3 ring-warn/25")}
                    />
                  )}
                </FormField>
              )}
            />
            <FormAlert
              tone="warn"
              message={
                overBy > 0 && (
                  <>
                    <p className="text-lg font-semibold">
                      Te pasás del cupo por {overBy} {overBy === 1 ? "persona" : "personas"}
                    </p>
                    <p>
                      {free! > 0 ? `Quedan ${free} ${free === 1 ? "lugar" : "lugares"}` : "La salida ya está completa"} y estás
                      cargando {passengers}. Podés guardarla igual: te vamos a pedir que lo confirmes.
                    </p>
                  </>
                )
              }
            />
          </fieldset>
        </div>

        <div className="border-t border-line pt-6">
          <fieldset className="flex flex-col gap-5">
            <legend className="mb-4 text-xl font-semibold">Adicionales</legend>
            {extras.length > 0 && (
              <ul className="divide-y divide-line">
                {extras.map((extra) => {
                  const index = fields.findIndex(
                    (f) => Number(f.extraId) === extra.id,
                  );
                  const checked = index >= 0;
                  return (
                    <li
                      key={extra.id}
                      className="flex flex-wrap items-center gap-x-4 gap-y-2 py-1"
                    >
                      <Label
                        htmlFor={`extra-${extra.id}`}
                        className="min-h-11 flex-1 cursor-pointer gap-3 py-2 text-base"
                      >
                        <Checkbox
                          id={`extra-${extra.id}`}
                          checked={checked}
                          onCheckedChange={(on) =>
                            on
                              ? append({
                                  extraId: String(extra.id),
                                  quantity: validPassengers
                                    ? String(passengers)
                                    : "1",
                                })
                              : remove(index)
                          }
                        />
                        <span>{extra.name}</span>
                        <span className="text-muted-foreground tabular-nums">
                          {formatMoney(extra.priceCents)} por persona
                        </span>
                      </Label>
                      {checked && (
                        <div className="pb-2 sm:pb-0">
                          <Controller
                            control={control}
                            name={`extras.${index}.quantity`}
                            render={({ field, fieldState }) => (
                              <FormField label="Para cuántas personas" error={fieldState.error?.message}>
                                {(c) => <QuantityStepper {...c} {...field} value={String(field.value ?? "")} />}
                              </FormField>
                            )}
                          />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <FormField
              label="Notas (opcional)"
              error={formState.errors.notes?.message}
            >
              {(c) => <Textarea {...c} {...register("notes")} />}
            </FormField>
          </fieldset>
        </div>
      </div>

      {/* Resumen siempre a la vista: lo que se va a cobrar y el único botón de guardar. */}
      <div
        className={cn(
          "flex flex-col gap-3 border-t border-line bg-white p-4 sm:flex-row sm:items-center sm:justify-between",
          inDrawer
            ? "pb-[max(1rem,env(safe-area-inset-bottom))]"
            : "sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 mt-8 lg:bottom-0 lg:pb-4",
        )}
      >
        <div className="flex min-w-0 flex-col" aria-live="polite">
          {total === null ? (
            <span className="text-muted-foreground">
              Elegí la actividad y las personas para ver el total.
            </span>
          ) : (
            <>
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate text-muted-foreground">
                  {[activity?.name, startTime || null, people]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                {overBy > 0 && (
                  <span className="shrink-0 rounded-full bg-warn-soft px-2 py-0.5 font-semibold text-warn">
                    Se pasa del cupo por {overBy}
                  </span>
                )}
              </span>
              <span className="flex flex-wrap items-baseline gap-x-4">
                <span>
                  <span className="text-muted-foreground">Total </span>
                  <Money cents={total} className="text-2xl font-semibold" />
                </span>
                <span className="text-muted-foreground">
                  Seña (30%){" "}
                  <Money
                    cents={depositCents(total)}
                    className="font-semibold text-foreground"
                  />
                </span>
              </span>
            </>
          )}
        </div>
        <SubmitButton
          size="lg"
          pending={pending}
          pendingLabel="Guardando…"
          className="h-12 shrink-0 text-[1.0625rem]"
        >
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
