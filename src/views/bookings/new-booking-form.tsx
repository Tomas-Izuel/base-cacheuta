"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { FieldError } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createBooking } from "@/controllers/bookings.actions";
import { formatTime, isCalendarDate } from "@/lib/dates";
import { depositCents, formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { bookingSchema } from "@/models/bookings.schema";
import type { Activity, Extra, Promo, Promoter } from "@/models/types";
import { PromoterSelect } from "@/views/promoters/promoter-select";
import { ActivityIcon, ActivityPill, activityTone } from "@/views/shared/activity-pill";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";
import { DateField } from "@/views/shared/date-field";
import { FormAlert } from "@/views/shared/form-alert";
import { FormField, TextField } from "@/views/shared/form-field";
import { Money } from "@/views/shared/money";
import { QuantityStepper } from "@/views/shared/quantity-stepper";
import { SubmitButton } from "@/views/shared/submit-button";
import { useActionForm } from "@/views/shared/use-action-form";
import { PromoPicker } from "./promo-picker";
import { freeSeats, SlotPicker, type PickerSlot } from "./slot-picker";

// Con promo, la base dice cuál de las salidas del pack no tiene lugar.
type Exceeded = { capacity: number; occupied: number; requested: number; activityId?: number; startTime?: string };

export function NewBookingForm({
  date,
  activities,
  extras,
  promos,
  promoters,
  slots,
  initialActivityId,
  initialTime,
  inDrawer = false,
}: {
  date: string;
  activities: Activity[];
  extras: Extra[];
  /** Las que se pueden reservar hoy; sin ninguna, el formulario es el de siempre. */
  promos: Promo[];
  /** Los folleteros activos que se pueden elegir. */
  promoters: Promoter[];
  slots: PickerSlot[];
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
      promoId: "",
      times: [],
      startTime: initialTime,
      holderName: "",
      holderPhone: "",
      holderEmail: "",
      passengers: "",
      extras: [],
      notes: "",
      hasCommission: false,
      promoterId: "",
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
  const { fields, append, remove, replace } = useFieldArray({ control, name: "extras" });

  const activityId = Number(useWatch({ control, name: "activityId" }));
  const startTime = String(useWatch({ control, name: "startTime" }) ?? "");
  const passengers = Number(useWatch({ control, name: "passengers" }));
  const watchedExtras = useWatch({ control, name: "extras" }) ?? [];
  const promoId = Number(useWatch({ control, name: "promoId" }));
  const promo = promos.find((p) => p.id === promoId);
  const times = useWatch({ control, name: "times" }) ?? [];
  const hasCommission = useWatch({ control, name: "hasCommission" });

  const activity = activities.find((a) => a.id === activityId);
  const activitySlots = slots.filter((s) => s.activityId === activityId);
  const validPassengers = Number.isInteger(passengers) && passengers > 0;
  // Cuántas personas sobran respecto de los lugares libres (0 si entra).
  const overBy = (free: number | null) => (free !== null && validPassengers ? Math.max(passengers - Math.max(free, 0), 0) : 0);

  // Las salidas que se piden: una con la reserva común, una por actividad con promo. Cada una con su cupo.
  const departures = promo
    ? promo.activities.map((pa, i) => ({ name: pa.name, free: freeSeats(slots, activities.find((a) => a.id === pa.activityId), times[i]?.startTime ?? "") }))
    : [{ name: activity?.name ?? "", free: freeSeats(slots, activity, startTime) }];
  const full = departures.map((d) => ({ ...d, over: overBy(d.free) })).filter((d) => d.over > 0);
  const [{ free }] = departures;
  const over = full.reduce((most, d) => Math.max(most, d.over), 0);

  // Única aritmética en el cliente: la vista previa del total con los precios que dio el servidor.
  // La reserva congela sus precios en la base, y con promo el reparto entre actividades también lo decide la base.
  const priceOf = (list: { id: number; priceCents: number }[], id: number) => list.find((x) => x.id === id)?.priceCents ?? 0;
  const extrasTotal = watchedExtras.reduce((sum, e) => {
    const qty = Number(e.quantity);
    return sum + (Number.isInteger(qty) && qty > 0 ? qty * priceOf(extras, Number(e.extraId)) : 0);
  }, 0);
  const total = promo
    ? validPassengers
      ? (promo.pricing === "group" ? promo.priceCents : promo.priceCents * passengers) + extrasTotal
      : null
    : activity && validPassengers
      ? passengers * activity.priceCents + extrasTotal
      : null;
  // Lo que saldría sin promo, a precio de lista: las actividades y los adicionales de la promo, por persona.
  const listTotal =
    promo && validPassengers
      ? promo.activities.reduce((sum, a) => sum + passengers * priceOf(activities, a.activityId), 0) +
        promo.extras.reduce((sum, e) => sum + passengers * priceOf(extras, e.extraId), 0) +
        extrasTotal
      : null;

  function changeDate(value: string) {
    // La ocupación de cada horario es del día: al cambiar de día se vuelve a pedir, sin perder lo escrito.
    if (isCalendarDate(value))
      startNavigation(() =>
        router.replace(`/reservas/nueva?fecha=${value}`, { scroll: false }),
      );
  }

  // Cambiar de promo (o volver a "sin promo") empieza de cero los horarios, sin errores viejos.
  function pickPromo(next: Promo | null) {
    setValue("promoId", next ? String(next.id) : "");
    setValue("times", next ? next.activities.map((a) => ({ activityId: String(a.activityId), startTime: "" })) : []);
    setValue("startTime", "");
    form.clearErrors(["promoId", "times", "activityId", "startTime", "passengers"]);
    // Un adicional que la promo ya incluye no se carga de nuevo como suelto.
    if (next) replace(watchedExtras.filter((e) => !next.extras.some((x) => x.extraId === Number(e.extraId))));
    if (next?.pricing === "group" && passengers > (next.maxPassengers ?? 0)) setValue("passengers", String(next.maxPassengers));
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

  const people = validPassengers
    ? `${passengers} ${passengers === 1 ? "persona" : "personas"}`
    : null;
  const looseExtras = promo ? extras.filter((e) => !promo.extras.some((x) => x.extraId === e.id)) : extras;
  const exceededName = activities.find((a) => a.id === exceeded?.activityId)?.name;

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
          {promos.length > 0 && (
            <PromoPicker promos={promos} value={promo?.id ?? null} onChange={(id) => pickPromo(promos.find((p) => p.id === id) ?? null)} error={formState.errors.promoId?.message} />
          )}
          {promo ? (
            <div className="flex flex-col gap-2">
              <p className="font-medium">Incluye</p>
              <div className="flex flex-wrap gap-2">
                {promo.activities.map((a) => (
                  <ActivityPill key={a.activityId} activityId={a.activityId} name={a.name} />
                ))}
              </div>
            </div>
          ) : (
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
          )}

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

          {promo ? (
            <div className="flex flex-col gap-6">
              {formState.errors.times?.message && <FieldError>{formState.errors.times.message}</FieldError>}
              {promo.activities.map((pa, i) => (
                <SlotPicker
                  key={`${promo.id}-${pa.activityId}`}
                  label={`Horario de ${pa.name}`}
                  activity={activities.find((a) => a.id === pa.activityId)}
                  slots={slots.filter((s) => s.activityId === pa.activityId)}
                  value={times[i]?.startTime ?? ""}
                  onChange={(time) => setValue(`times.${i}.startTime`, time, { shouldDirty: true, shouldValidate: true })}
                  error={formState.errors.times?.[i]?.startTime?.message}
                />
              ))}
            </div>
          ) : (
            <SlotPicker
              key={activityId}
              label="Horario"
              activity={activity}
              slots={activitySlots}
              value={startTime}
              onChange={(time) => setValue("startTime", time, { shouldDirty: true, shouldValidate: true })}
              error={formState.errors.startTime?.message}
            />
          )}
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
                  hint={
                    promo
                      ? promo.pricing === "group"
                        ? `Esta promo es para hasta ${promo.maxPassengers} personas.`
                        : undefined
                      : free === null || over > 0
                        ? undefined
                        : `Quedan ${free} ${free === 1 ? "lugar" : "lugares"} en esta salida.`
                  }
                  error={fieldState.error?.message}
                >
                  {(c) => (
                    <QuantityStepper
                      {...c}
                      {...field}
                      value={String(field.value ?? "")}
                      max={promo?.pricing === "group" ? (promo.maxPassengers ?? undefined) : undefined}
                      className={cn(over > 0 && "border-warn ring-3 ring-warn/25")}
                    />
                  )}
                </FormField>
              )}
            />
            <FormAlert
              tone="warn"
              message={
                over > 0 &&
                (promo ? (
                  <>
                    <p className="text-lg font-semibold">Te pasás del cupo en {full.map((d) => d.name).join(" y ")}</p>
                    {full.map((d) => (
                      <p key={d.name}>
                        {d.name}: {d.free! > 0 ? `quedan ${d.free} ${d.free === 1 ? "lugar" : "lugares"}` : "la salida ya está completa"} y estás cargando {passengers}.
                      </p>
                    ))}
                    <p>Podés guardarla igual: te vamos a pedir que lo confirmes.</p>
                  </>
                ) : (
                  <>
                    <p className="text-lg font-semibold">
                      Te pasás del cupo por {over} {over === 1 ? "persona" : "personas"}
                    </p>
                    <p>
                      {free! > 0 ? `Quedan ${free} ${free === 1 ? "lugar" : "lugares"}` : "La salida ya está completa"} y estás
                      cargando {passengers}. Podés guardarla igual: te vamos a pedir que lo confirmes.
                    </p>
                  </>
                ))
              }
            />
            {promoters.length > 0 && (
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
            )}
          </fieldset>
        </div>

        <div className="border-t border-line pt-6">
          <fieldset className="flex flex-col gap-5">
            <legend className="mb-4 text-xl font-semibold">Adicionales</legend>
            {promo && promo.extras.length > 0 && (
              <ul className="divide-y divide-line">
                {promo.extras.map((e) => (
                  <li key={e.extraId} className="flex min-h-11 flex-wrap items-center gap-x-3 py-2">
                    <span>{e.name}</span>
                    <span className="text-muted-foreground">Incluido en la promo</span>
                  </li>
                ))}
              </ul>
            )}
            {looseExtras.length > 0 && (
              <ul className="divide-y divide-line">
                {looseExtras.map((extra) => {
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
              {promo ? "Elegí las personas para ver el total." : "Elegí la actividad y las personas para ver el total."}
            </span>
          ) : (
            <>
              <span className="flex min-w-0 items-center gap-2">
                <span className="truncate text-muted-foreground">
                  {(promo ? [`Promo ${promo.name}`, people] : [activity?.name, startTime || null, people])
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                {over > 0 && (
                  <span className="shrink-0 rounded-full bg-warn-soft px-2 py-0.5 font-semibold text-warn">
                    Se pasa del cupo por {over}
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
              {listTotal !== null && (
                <span className={cn("text-base", total > listTotal ? "font-semibold text-warn" : "text-muted-foreground")}>
                  {total > listTotal ? "Con la promo sale más caro: sin promo saldría " : "Sin promo saldría "}
                  <Money cents={listTotal} />
                </span>
              )}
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
            ? `${exceededName ? `La salida de ${exceededName} de las ${formatTime(exceeded.startTime ?? "")} no tiene lugar. ` : ""}Quedan ${Math.max(exceeded.capacity - exceeded.occupied, 0)} lugares y estás cargando ${exceeded.requested}. ¿Cargar igual?`
            : ""
        }
        confirmLabel="Cargar igual"
        pending={forcing}
        onConfirm={forceCreate}
      />
    </form>
  );
}
