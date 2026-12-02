import { Skeleton } from "@/components/ui/skeleton";

const wrap = "motion-reduce:[&_[data-slot=skeleton]]:animate-none";

/** Solo el cuerpo de la agenda (sin encabezado, que no se vuelve a montar): una columna por horario, o la grilla del mes. */
export function AgendaBodySkeleton({ variant = "day" }: { variant?: "day" | "month" }) {
  return (
    <div role="status" aria-busy="true" className={`px-4 sm:px-6 ${wrap}`}>
      <span className="sr-only">Cargando…</span>
      <Skeleton className="mb-4 h-5 w-48" />
      {variant === "day" ? (
        <div className="grid divide-y divide-line border-t border-line md:grid-cols-3 md:divide-x md:divide-y-0">
          {[0, 1, 2].map((col) => (
            <div key={col} className="flex flex-col gap-3 py-4 md:px-4 md:first:pl-0 md:last:pr-0">
              <Skeleton className="h-8 w-40" />
              <Skeleton className="h-36 rounded-2xl" />
              <Skeleton className="h-24 rounded-2xl" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-7">
          {Array.from({ length: 14 }, (_, i) => (
            <Skeleton key={i} className="h-16 rounded-xl lg:h-32" />
          ))}
        </div>
      )}
    </div>
  );
}

/** Para cualquier pantalla del panel que todavía no tiene la suya: título y cuerpo con la forma de la agenda. */
export function PanelLoading() {
  return (
    <div className={`pt-5 lg:pt-6 ${wrap}`}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-2 sm:px-6">
        <Skeleton className="h-10 w-72 max-w-full" />
        <Skeleton className="h-11 w-64 rounded-full" />
      </div>
      <AgendaBodySkeleton />
    </div>
  );
}
