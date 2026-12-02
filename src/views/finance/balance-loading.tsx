import { Skeleton } from "@/components/ui/skeleton";
import { PageContainer } from "@/views/shared/page-container";

/** Mientras llegan los números, solo el cuerpo (el encabezado no se vuelve a montar): el resultado y las dos donas. */
export function BalanceLoading() {
  return (
    <PageContainer className="pt-6 lg:pt-6 motion-reduce:[&_[data-slot=skeleton]]:animate-none">
      <div role="status" aria-busy="true" className="flex flex-col gap-6">
        <span className="sr-only">Cargando el balance…</span>
        <Skeleton className="h-32 rounded-2xl" />
        <div className="grid gap-5 lg:grid-cols-2">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-96 rounded-2xl" />
        </div>
      </div>
    </PageContainer>
  );
}
