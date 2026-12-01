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
      <Skeleton className="bg-white/55 h-44 rounded-3xl sm:h-48" />
      {[0, 1].map((slot) => (
        <div key={slot} className="flex flex-col gap-4">
          <Skeleton className="bg-white/55 h-8 w-24" />
          <div className="grid gap-4 lg:grid-cols-2">
            <Skeleton className="bg-white/55 h-48 rounded-2xl" />
            <Skeleton className="bg-white/55 h-48 rounded-2xl" />
          </div>
        </div>
      ))}
    </div>
  );
}
