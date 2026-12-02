import type { ReactNode } from "react";

/** Caja punteada con una frase que dice qué pasa y qué hacer. Nunca un "no hay nada" a secas. */
export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed border-input/60 bg-chrome p-5 text-muted-foreground">
      <p>{children}</p>
      {action}
    </div>
  );
}
