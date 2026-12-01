import type { ReactNode } from "react";

/** Título de pantalla y, a la derecha, la única acción principal. En la vista del día esto lo hace la banda. */
export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-prose">
        <h1 className="text-[1.75rem] leading-tight font-semibold text-balance">{title}</h1>
        {description && <p className="mt-1 text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
