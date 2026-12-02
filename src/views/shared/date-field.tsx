"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { CalendarDays } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { addDays, addMonths, formatDayLong, isCalendarDate, todayInArgentina } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { FormField } from "./form-field";
import { MonthGrid } from "./month-grid";

const KEY_STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

/**
 * Elegir un día sin el calendario del navegador: botón con el día en palabras y una grilla del mes.
 * Valor "YYYY-MM-DD". Con `name` también viaja en un input oculto, para los formularios GET comunes.
 */
export function DateField({
  label,
  value,
  onChange,
  error,
  hint,
  min,
  max,
  name,
  placeholder = "Elegí un día",
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  min?: string;
  max?: string;
  name?: string;
  placeholder?: string;
  className?: string;
}) {
  const today = todayInArgentina();
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(today.slice(0, 7));
  // Día con el foco del teclado dentro de la grilla (un solo tab stop; las flechas lo mueven).
  const [cursor, setCursor] = useState(today);
  const gridRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  const isDisabled = (date: string) => (!!min && date < min) || (!!max && date > max);
  const clamp = (date: string) => (min && date < min ? min : max && date > max ? max : date);
  const find = () => gridRef.current?.querySelector<HTMLElement>(`[data-date="${cursor}"]`);

  useEffect(() => {
    if (moved.current) find()?.focus();
    moved.current = false;
  });

  function onOpenChange(next: boolean) {
    if (next) {
      const start = clamp(isCalendarDate(value) ? value : today);
      setCursor(start);
      setMonth(start.slice(0, 7));
    }
    setOpen(next);
  }

  function changeMonth(next: string) {
    setMonth(next);
    if (cursor.slice(0, 7) !== next) setCursor(clamp(`${next}-01`));
  }

  function onKeyDown(e: KeyboardEvent) {
    const step = KEY_STEPS[e.key];
    // Solo cuando el foco está en un día: las flechas de los botones del mes no mueven el día.
    if (step === undefined || !(e.target as HTMLElement).dataset.date) return;
    e.preventDefault();
    const next = addDays(cursor, step);
    if (isDisabled(next)) return;
    moved.current = true;
    setCursor(next);
    setMonth(next.slice(0, 7));
  }

  const text = isCalendarDate(value) ? formatDayLong(value) : null;

  return (
    <FormField label={label} error={error} hint={hint} className={className}>
      {(control) => (
        <Popover open={open} onOpenChange={onOpenChange}>
          {name && <input type="hidden" name={name} value={value} />}
          <PopoverTrigger
            {...control}
            aria-label={`${label}: ${text ?? "sin elegir"}`}
            className={cn(
              "flex h-11 w-full items-center justify-between gap-2 rounded-xl border border-input bg-white px-3 text-left text-base transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20",
              !text && "text-muted-foreground",
            )}
          >
            <span className="truncate">{text ?? placeholder}</span>
            <CalendarDays className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </PopoverTrigger>
          <PopoverContent aria-label={label} align="start" className="w-[min(21rem,calc(100vw-1.5rem))] gap-0 rounded-2xl p-3" initialFocus={find}>
            <div ref={gridRef} onKeyDown={onKeyDown}>
              <MonthGrid
                month={month}
                onMonthChange={changeMonth}
                selected={value}
                today={today}
                isDisabled={isDisabled}
                prevDisabled={!!min && `${month}-01` <= min}
                nextDisabled={!!max && `${addMonths(month, 1)}-01` > max}
                cellClassName="h-11"
                renderDay={(date, circle, cellClass) => (
                  <button
                    type="button"
                    data-date={date}
                    disabled={isDisabled(date)}
                    tabIndex={date === cursor ? 0 : -1}
                    aria-label={formatDayLong(date)}
                    aria-pressed={date === value}
                    className={cn(cellClass, "outline-none focus-visible:[&>span]:ring-3 focus-visible:[&>span]:ring-ink/60")}
                    onClick={() => {
                      onChange(date);
                      setOpen(false);
                    }}
                  >
                    {circle}
                  </button>
                )}
              />
            </div>
          </PopoverContent>
        </Popover>
      )}
    </FormField>
  );
}
