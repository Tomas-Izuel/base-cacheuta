"use client";

import { cn } from "@/lib/utils";
import type { Promo } from "@/models/types";
import { FieldError } from "@/components/ui/field";
import { promoPriceText } from "./promo-text";

const chip = "flex min-h-14 flex-col justify-center rounded-2xl border-2 px-4 py-2 text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ink";

/** "¿Es una promo?": "Sin promo" (por defecto) y una opción por promo con su precio corto. */
export function PromoPicker({ promos, value, onChange, error }: { promos: Promo[]; value: number | null; onChange: (id: number | null) => void; error?: string }) {
  const option = (selected: boolean) =>
    cn(chip, selected ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:bg-chrome");
  return (
    <div role="group" aria-labelledby="promo-legend" aria-describedby={error ? "promo-error" : undefined} className="flex flex-col gap-2">
      <p id="promo-legend" className="font-medium">
        ¿Es una promo?
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-pressed={value === null} className={option(value === null)} onClick={() => onChange(null)}>
          <span className="text-[1.0625rem] font-semibold">Sin promo</span>
        </button>
        {promos.map((p) => (
          <button key={p.id} type="button" aria-pressed={value === p.id} className={option(value === p.id)} onClick={() => onChange(p.id)}>
            <span className="text-[1.0625rem] font-semibold">{p.name}</span>
            <span className="tabular-nums">{promoPriceText(p)}</span>
          </button>
        ))}
      </div>
      {error && <FieldError id="promo-error">{error}</FieldError>}
    </div>
  );
}
