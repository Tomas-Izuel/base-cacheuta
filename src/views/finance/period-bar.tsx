"use client";

import Form from "next/form";
import Link from "next/link";
import { useState } from "react";
import { CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PeriodPreset } from "@/lib/period";
import { cn } from "@/lib/utils";
import type { Period } from "@/models/types";
import { DateField } from "@/views/shared/date-field";
import { balanceHref } from "./hrefs";

const chip =
  "inline-flex h-11 items-center gap-2 rounded-full border border-border px-4 font-medium whitespace-nowrap hover:bg-chrome aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-white aria-[current=true]:border-ink aria-[current=true]:bg-ink aria-[current=true]:text-white";

/**
 * Los atajos de período como enlaces y, con "Elegir fechas", dos días en un formulario GET. El período vive en la
 * dirección, así se comparte y se recarga. `keep` son los filtros de la pantalla, que sobreviven al cambio.
 */
export function PeriodBar({
  path,
  period,
  presets,
  today,
  keep,
}: {
  path: string;
  period: Period;
  presets: PeriodPreset[];
  today: string;
  keep: Record<string, string | number | null>;
}) {
  // Si dos atajos dan el mismo rango (el 1 de diciembre abre el mes y la temporada), se marca el primero.
  const selected = presets.findIndex((p) => p.from === period.from && p.to === period.to);
  const matching = selected !== -1;
  // Un rango armado a mano abre el formulario: es la forma de ver cuál es.
  const [open, setOpen] = useState(!matching);
  const [from, setFrom] = useState(period.from);
  const [to, setTo] = useState(period.to);
  // El encabezado no se vuelve a montar al cambiar de período: los dos días siguen a la dirección.
  const [seen, setSeen] = useState(period);
  if (seen.from !== period.from || seen.to !== period.to) {
    setSeen(period);
    setFrom(period.from);
    setTo(period.to);
  }

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Período" className="flex flex-wrap gap-2">
        {presets.map((p, i) => (
          <Link
            key={p.label}
            href={balanceHref(path, { from: p.from, to: p.to }, keep)}
            aria-current={i === selected ? "true" : undefined}
            className={chip}
          >
            {p.label}
          </Link>
        ))}
        <button type="button" aria-pressed={open} aria-controls="period-dates" onClick={() => setOpen((v) => !v)} className={cn(chip, "cursor-pointer")}>
          <CalendarDays className="size-5" aria-hidden />
          Elegir fechas
        </button>
      </div>

      {open && (
        <Form id="period-dates" action={path} className="flex flex-wrap items-end gap-3">
          {Object.entries(keep).map(([name, value]) => value !== null && <input key={name} type="hidden" name={name} value={value} />)}
          <div className="w-60 max-w-[calc(50vw-1.5rem)] min-w-40">
            <DateField
              label="Desde"
              name="desde"
              value={from}
              max={today}
              onChange={(v) => {
                setFrom(v);
                if (v > to) setTo(v);
              }}
            />
          </div>
          <div className="w-60 max-w-[calc(50vw-1.5rem)] min-w-40">
            <DateField label="Hasta" name="hasta" value={to} min={from} max={today} onChange={setTo} />
          </div>
          <Button type="submit" variant="outline" size="lg">
            Ver
          </Button>
        </Form>
      )}
    </div>
  );
}
