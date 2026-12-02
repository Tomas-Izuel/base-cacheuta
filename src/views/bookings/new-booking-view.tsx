import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ComponentProps } from "react";
import { EmptyState } from "@/views/shared/empty-state";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
import { NewBookingForm } from "./new-booking-form";

export const NO_ACTIVITIES = "No hay actividades activas para reservar. Cargalas o activalas en Ajustes, Actividades.";

/** La carga a página completa: la que se ve al entrar directo o al recargar. Desde el panel se abre como panel lateral. */
export function NewBookingView({ date, ...form }: ComponentProps<typeof NewBookingForm>) {
  return (
    <PageContainer className="max-w-2xl">
      <Link href={`/dia/${date}`} className="-ml-2 inline-flex min-h-11 items-center gap-1 self-start rounded-full px-2 font-medium hover:bg-chrome">
        <ChevronLeft className="size-5" aria-hidden />
        Volver al día
      </Link>
      <PageHeader title="Nueva reserva" description="Cargá cuándo es, quién reserva y cuántas personas van." />
      {form.activities.length === 0 ? <EmptyState>{NO_ACTIVITIES}</EmptyState> : <NewBookingForm date={date} {...form} />}
    </PageContainer>
  );
}
