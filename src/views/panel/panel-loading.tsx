import { Skeleton } from "@/components/ui/skeleton";

/** Esqueleto del panel con la misma estructura que la vista final: banda arriba y tarjetas por horario. */
export function PanelLoading() {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex flex-col gap-8 px-4 py-4 sm:px-6 lg:px-8 lg:py-6 motion-reduce:[&_[data-slot=skeleton]]:animate-none"
    >
      <span className="sr-only">Cargando…</span>
      <Skeleton className="h-44 rounded-[1.5rem_4.5rem_1.5rem_1.5rem] sm:h-48" />
      {[0, 1].map((slot) => (
        <div key={slot} className="flex flex-col gap-4">
          <Skeleton className="h-8 w-24" />
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="h-48 rounded-2xl" />
            <Skeleton className="h-48 rounded-2xl" />
          </div>
        </div>
      ))}
    </div>
  );
}
