"use client";

import { useState, type ComponentProps } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Un dígito: al cambiar, el anterior sale y el nuevo entra, hacia arriba si el número sube y hacia abajo si baja. */
function Digit({ digit, roll, delay }: { digit: string; roll: 1 | -1; delay: number }) {
  const [seen, setSeen] = useState({ digit, from: digit, run: 0 });
  if (seen.digit !== digit) setSeen({ digit, from: seen.digit, run: seen.run + 1 });

  const style = { "--roll": roll, animationDelay: `${delay}ms` } as React.CSSProperties;
  const place = "col-start-1 row-start-1 grid place-items-center";
  return (
    <span className="inline-grid h-[1.25em] w-[1ch] overflow-hidden">
      {seen.run > 0 && (
        <span key={`out-${seen.run}`} className={cn(place, "animate-[roll-out_420ms_var(--ease-spring)_both] motion-reduce:hidden")} style={style}>
          {seen.from}
        </span>
      )}
      <span
        key={`in-${seen.run}`}
        className={cn(place, seen.run > 0 && "animate-[roll-in_420ms_var(--ease-spring)_both] motion-reduce:animate-none")}
        style={style}
      >
        {digit}
      </span>
    </span>
  );
}

type Props = Omit<ComponentProps<"input">, "value" | "onChange" | "min" | "max" | "type" | "role"> & {
  /** Texto crudo del campo: así encaja con react-hook-form y con el esquema, que lo convierte a número. */
  value: string;
  onChange: (value: string) => void;
  min?: number;
  max?: number;
};

/**
 * Cantidad con − y +, y los dígitos que ruedan al cambiar. El número también se escribe (un grupo de 30):
 * el input de verdad va encima de los dígitos, transparente, así conserva el foco, el nombre, el error y el teclado numérico.
 * Se usa dentro de `FormField`: `{(control) => <QuantityStepper {...control} value={…} onChange={…} />}`.
 */
export function QuantityStepper({ value, onChange, min = 1, max = 999, disabled, className, ...input }: Props) {
  const n = /^\d+$/.test(value) ? Number(value) : null;
  // Sentido del último cambio, para saber hacia dónde ruedan los dígitos.
  const [seen, setSeen] = useState({ n, roll: 1 as 1 | -1 });
  if (seen.n !== n) setSeen({ n, roll: (n ?? 0) >= (seen.n ?? 0) ? 1 : -1 });

  const step = (by: 1 | -1) => onChange(String(Math.min(max, Math.max(min, (n ?? 0) + by))));
  const canLess = n !== null && n > min;
  const canMore = n === null || n < max;
  const digits = String(n ?? 0);

  // aria-disabled y no `disabled`: al llegar al tope el botón no le saca el foco a quien navega con teclado.
  const stepButton = (by: 1 | -1, can: boolean) => (
    <Button
      type="button"
      variant="secondary"
      size="icon"
      disabled={disabled}
      aria-disabled={!can}
      aria-controls={input.id}
      aria-label={by === 1 ? "Sumar uno" : "Restar uno"}
      className="rounded-xl aria-disabled:pointer-events-none aria-disabled:opacity-50"
      onClick={() => can && step(by)}
    >
      {by === 1 ? <Plus aria-hidden /> : <Minus aria-hidden />}
    </Button>
  );

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 max-w-fit rounded-2xl border border-input bg-white p-1 has-[input[aria-invalid=true]]:border-destructive has-[input[aria-invalid=true]]:ring-3 has-[input[aria-invalid=true]]:ring-destructive/20",
        className,
      )}
    >
      {stepButton(-1, canLess)}
      <div className="relative h-11 w-16 text-[1.875rem] leading-none font-semibold tabular-nums">
        <div
          aria-hidden
          className={cn("flex size-full items-center justify-center", n === null && "text-muted-foreground")}
        >
          {[...digits].map((d, i) => (
            <Digit key={digits.length - 1 - i} digit={d} roll={seen.roll} delay={(digits.length - 1 - i) * 45} />
          ))}
        </div>
        <input
          {...input}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          role="spinbutton"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={n ?? undefined}
          disabled={disabled}
          value={value}
          onFocus={(e) => {
            input.onFocus?.(e);
            e.currentTarget.select();
          }}
          onChange={(e) => {
            const typed = e.target.value.replace(/\D/g, "").slice(0, String(max).length);
            onChange(typed === "" ? "" : String(Math.min(Number(typed), max)));
          }}
          onKeyDown={(e) => {
            input.onKeyDown?.(e);
            if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
            e.preventDefault();
            if (e.key === "ArrowUp" ? canMore : canLess) step(e.key === "ArrowUp" ? 1 : -1);
          }}
          className="absolute inset-0 size-full rounded-lg bg-transparent text-center text-transparent caret-ink outline-none selection:bg-ink/15 selection:text-transparent focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-ink"
        />
      </div>
      {stepButton(1, canMore)}
    </div>
  );
}
