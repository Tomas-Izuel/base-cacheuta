import { COMPACT_FROM_CENTS, formatMoney, formatMoneyCompact } from "@/lib/money";
import { cn } from "@/lib/utils";

/**
 * Monto en pesos con números tabulares, para que las columnas alineen. Con `compact`, desde 10 millones se
 * abrevia ("$ 183,7 M") y el monto exacto queda en `title` y para el lector de pantalla.
 */
export function Money({ cents, className, compact }: { cents: number; className?: string; compact?: boolean }) {
  const base = cn("tabular-nums whitespace-nowrap", className);
  if (!compact || Math.abs(cents) < COMPACT_FROM_CENTS) return <span className={base}>{formatMoney(cents)}</span>;
  return (
    <span className={base} title={formatMoney(cents)}>
      <span aria-hidden>{formatMoneyCompact(cents)}</span>
      <span className="sr-only">{formatMoney(cents)}</span>
    </span>
  );
}
