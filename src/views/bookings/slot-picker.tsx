"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { formatTime } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Activity, DaySlot } from "@/models/types";
import { TimeField } from "@/views/shared/time-field";

export type PickerSlot = Pick<DaySlot, "activityId" | "startTime" | "capacity" | "occupied">;

/** Lugares libres de la salida elegida; sin salida creada rige el cupo de la actividad; null sin horario o actividad. */
export function freeSeats(slots: PickerSlot[], activity: Activity | undefined, time: string): number | null {
  const slot = slots.find((s) => s.activityId === activity?.id && formatTime(s.startTime) === time);
  if (slot) return slot.capacity - slot.occupied;
  return time && activity ? activity.capacity : null;
}

/**
 * Los horarios de una actividad como botones grandes ("quedan N" / "completo") más "Otro horario". Lo usan la reserva
 * común (un bloque) y la de una promo (uno por actividad). El horario que no está entre los de la plantilla se escribe a mano.
 * Se monta una vez por actividad: al cambiar de actividad conviene remontarlo (`key`) para que "Otro horario" arranque limpio.
 */
export function SlotPicker({
  label,
  activity,
  slots,
  value,
  onChange,
  error,
}: {
  label: string;
  /** Sin actividad todavía: pide elegirla. */
  activity: Activity | undefined;
  /** Los horarios de esa actividad en el día. */
  slots: PickerSlot[];
  value: string;
  onChange: (time: string) => void;
  error?: string;
}) {
  const id = useId();
  const [custom, setCustom] = useState(() => value !== "" && !slots.some((s) => formatTime(s.startTime) === value));
  const showCustom = custom || (activity !== undefined && slots.length === 0);

  return (
    <div role="group" aria-labelledby={`${id}-legend`} aria-describedby={error && !showCustom ? `${id}-error` : undefined} className="flex flex-col gap-2">
      <p id={`${id}-legend`} className="font-medium">
        {label}
      </p>
      {activity === undefined ? (
        <p className="text-muted-foreground">Elegí primero la actividad para ver sus horarios.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {slots.map((s) => {
            const time = formatTime(s.startTime);
            const left = s.capacity - s.occupied;
            const selected = !showCustom && value === time;
            return (
              <Button
                key={time}
                type="button"
                variant="outline"
                aria-pressed={selected}
                className={cn("h-auto min-h-16 min-w-28 flex-col gap-0 rounded-2xl px-5 py-2", selected && "border-ink bg-ink text-white hover:bg-ink hover:text-white")}
                onClick={() => {
                  setCustom(false);
                  onChange(time);
                }}
              >
                <span className="text-xl font-semibold tabular-nums">{time}</span>
                <span className="text-base font-normal tabular-nums">{left > 0 ? `quedan ${left}` : "completo"}</span>
              </Button>
            );
          })}
          <Button
            type="button"
            variant="outline"
            aria-pressed={showCustom}
            className={cn("h-auto min-h-16 rounded-2xl px-5", showCustom && "border-ink bg-ink text-white hover:bg-ink hover:text-white")}
            onClick={() => {
              setCustom(true);
              onChange("");
            }}
          >
            Otro horario
          </Button>
        </div>
      )}
      {showCustom ? (
        <TimeField label="Hora de salida" value={value} error={error} onChange={onChange} />
      ) : (
        error && <FieldError id={`${id}-error`}>{error}</FieldError>
      )}
    </div>
  );
}
