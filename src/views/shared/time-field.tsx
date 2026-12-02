"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormField } from "./form-field";

const pad = (n: number) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 24 }, (_, i) => pad(i));
const MINUTES = Array.from({ length: 12 }, (_, i) => pad(i * 5));

/**
 * Hora de 24 h sin el reloj del navegador: dos listas, hora y minutos de a 5. Valor "HH:MM", o "" sin elegir.
 * Los minutos esperan a la hora; al elegir la hora quedan en 00.
 */
export function TimeField({
  label,
  value,
  onChange,
  error,
  hint,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  className?: string;
}) {
  const [hour, minute] = value ? value.split(":") : [null, null];
  // Una hora guardada con minutos fuera de los de a 5 (13:17) tiene que poder mostrarse.
  const minutes = minute && !MINUTES.includes(minute) ? [...MINUTES, minute].sort() : MINUTES;

  return (
    <FormField label={label} error={error} hint={hint} className={className}>
      {({ id, ...control }) => (
        <div role="group" aria-label={label} className="flex items-center gap-2">
          <Select value={hour} onValueChange={(h) => onChange(`${h}:${minute ?? "00"}`)}>
            <SelectTrigger id={id} {...control} aria-label="Hora" className="w-24">
              <SelectValue placeholder="--" />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} className="min-w-24">
              {HOURS.map((h) => (
                <SelectItem key={h} value={h} className="tabular-nums">
                  {h}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span aria-hidden className="font-semibold">
            :
          </span>
          <Select value={minute} disabled={!hour} onValueChange={(m) => onChange(`${hour}:${m}`)}>
            <SelectTrigger {...control} aria-label="Minutos" className="w-24">
              <SelectValue placeholder="--" />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} className="min-w-24">
              {minutes.map((m) => (
                <SelectItem key={m} value={m} className="tabular-nums">
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </FormField>
  );
}
