import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

/** La lista de cada pantalla de Ajustes: una sola superficie con divisores finos, sin tarjetas anidadas. */
export function SettingsList({ children }: { children: ReactNode }) {
  return <ul className="surface divide-y divide-line overflow-hidden rounded-2xl">{children}</ul>;
}

/**
 * Una fila: nombre y datos en gris a la izquierda, `aside` (la plata) alineado a la derecha, y al final
 * las acciones. Lo inactivo no se aclara con opacidad (bajaría el contraste): va en gris y con su etiqueta.
 */
export function SettingsRow({
  title,
  active = true,
  inactiveLabel = "Inactiva",
  aside,
  actions,
  children,
}: {
  title: string;
  active?: boolean;
  inactiveLabel?: string;
  aside?: ReactNode;
  actions: ReactNode;
  children?: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-4 sm:px-5">
      <div className="min-w-0 flex-1 basis-60">
        <div className="flex flex-wrap items-center gap-2">
          <p className={cn("text-[1.0625rem] font-semibold", !active && "text-muted-foreground")}>{title}</p>
          {!active && <Badge variant="muted">{inactiveLabel}</Badge>}
        </div>
        {children}
      </div>
      {aside}
      <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">{actions}</div>
    </li>
  );
}

/** Dato secundario de la fila, en gris. */
export function RowDetail({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-muted-foreground", className)}>{children}</p>;
}

/** Cifra a la derecha de la fila ("$ 29.400" y debajo, en gris, "por persona"). */
export function RowAmount({ children, label }: { children: ReactNode; label: string }) {
  return (
    <p className="text-[1.0625rem] sm:text-right leading-snug font-semibold tabular-nums">
      {children}
      <span className="block text-base font-normal text-muted-foreground">{label}</span>
    </p>
  );
}
