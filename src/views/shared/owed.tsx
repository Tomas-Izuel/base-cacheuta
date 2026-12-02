import { Check } from "lucide-react";
import { Money } from "./money";
import { cn } from "@/lib/utils";

/** Lo que falta cobrar: "Debe $ X" en rojo o, si no falta nada, "Pagado" con tilde en verde. */
export function Owed({ cents, paidLabel = "Pagado", className }: { cents: number; paidLabel?: string; className?: string }) {
  return cents > 0 ? (
    <span className={cn("font-semibold text-danger", className)}>
      Debe <Money cents={cents} />
    </span>
  ) : (
    <span className={cn("inline-flex items-center gap-1 font-semibold text-ok", className)}>
      <Check className="size-4" strokeWidth={3} aria-hidden />
      {paidLabel}
    </span>
  );
}
