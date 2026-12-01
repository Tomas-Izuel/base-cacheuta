import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";

/** Monto en pesos con números tabulares, para que las columnas alineen. */
export function Money({ cents, className }: { cents: number; className?: string }) {
  return <span className={cn("tabular-nums whitespace-nowrap", className)}>{formatMoney(cents)}</span>;
}
