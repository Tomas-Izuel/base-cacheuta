import { Ellipsis, Fuel, HandCoins, Handshake, House, Bus, Utensils, Waves, Zap, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { EXPENSE_CATEGORY_LABELS } from "@/models/finance.schema";
import type { ExpenseCategory } from "@/models/types";

/**
 * Un pictograma y un color por categoría de gasto: la tercera familia de color del panel (DESIGN.md, The Three
 * Families Rule). Los usan la dona, su lista, la tabla de egresos y el selector del formulario.
 */
export const CATEGORY_STYLE: Record<ExpenseCategory, { icon: LucideIcon; color: string }> = {
  sueldos: { icon: HandCoins, color: "var(--category-sueldos)" },
  comisiones: { icon: Handshake, color: "var(--category-comisiones)" },
  termas: { icon: Waves, color: "var(--category-termas)" },
  comida: { icon: Utensils, color: "var(--category-comida)" },
  alquiler: { icon: House, color: "var(--category-alquiler)" },
  transporte: { icon: Bus, color: "var(--category-transporte)" },
  nafta: { icon: Fuel, color: "var(--category-nafta)" },
  servicios: { icon: Zap, color: "var(--category-servicios)" },
  otros: { icon: Ellipsis, color: "var(--category-otros)" },
};

/** El ícono en tinta sobre el color de la categoría (o en gris si está apagada). */
export function CategoryChip({ category, muted, className }: { category: ExpenseCategory; muted?: boolean; className?: string }) {
  const { icon: Icon, color } = CATEGORY_STYLE[category];
  return (
    <span
      aria-hidden
      className={cn("grid size-8 shrink-0 place-items-center rounded-full text-ink", muted && "bg-chrome text-muted-foreground", className)}
      style={muted ? undefined : { background: color }}
    >
      <Icon className="size-[1.125rem]" />
    </span>
  );
}

/** Chip y nombre juntos, para tablas y selectores. */
export function CategoryLabel({ category, className }: { category: ExpenseCategory; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <CategoryChip category={category} className="size-7" />
      {EXPENSE_CATEGORY_LABELS[category]}
    </span>
  );
}
