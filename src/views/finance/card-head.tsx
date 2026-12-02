import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** La cifra grande de cada tarjeta: 28 px semibold tabular. */
export const FIGURE = "text-[1.75rem] leading-tight font-semibold tracking-[-0.02em]";

/** Cabecera de las tarjetas de cifras de Hoy: ícono redondo en cromo y la etiqueta en gris; `aside` a la derecha. */
export function CardHead({ icon: Icon, children, aside }: { icon: LucideIcon; children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-center gap-2.5">
      <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-chrome text-ink">
        <Icon className="size-5" />
      </span>
      <p className="min-w-0 flex-1 leading-snug text-muted-foreground">{children}</p>
      {aside}
    </div>
  );
}
