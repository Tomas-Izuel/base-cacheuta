import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** La lista de cada pantalla de Ajustes: una sola superficie de vidrio con divisores, sin tarjetas anidadas. */
export function SettingsList({ children }: { children: ReactNode }) {
  return <ul className="glass-flat divide-y divide-border overflow-hidden rounded-2xl">{children}</ul>;
}

/**
 * Una fila: nombre, datos y, a la derecha, las acciones. Lo inactivo no se aclara con opacidad
 * (bajaría el contraste): va en gris ciruela y con su etiqueta.
 */
export function SettingsRow({
  title,
  active = true,
  inactiveLabel = "Inactiva",
  actions,
  children,
}: {
  title: string;
  active?: boolean;
  inactiveLabel?: string;
  actions: ReactNode;
  children?: ReactNode;
}) {
  return (
    <li className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className={cn("text-[1.0625rem] font-semibold", !active && "text-muted-foreground")}>{title}</p>
          {!active && <Badge variant="muted">{inactiveLabel}</Badge>}
        </div>
        {children}
      </div>
      <div className="flex flex-wrap gap-2 lg:justify-end">{actions}</div>
    </li>
  );
}

/** Un dato rotulado de la fila ("Precio por persona", "$ 12.500"). */
export function RowFact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{children}</dd>
    </div>
  );
}

export function RowFacts({ children }: { children: ReactNode }) {
  return <dl className="mt-2 grid gap-x-8 gap-y-1 sm:grid-cols-3">{children}</dl>;
}
