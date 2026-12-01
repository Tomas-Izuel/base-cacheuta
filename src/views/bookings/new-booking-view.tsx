import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import type { ComponentProps } from "react";
import { EmptyState } from "@/views/shared/empty-state";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
import { NewBookingForm } from "./new-booking-form";

export function NewBookingView({ date, ...form }: ComponentProps<typeof NewBookingForm>) {
  return (
    <PageContainer className="max-w-3xl">
      <Link href={`/dia/${date}`} className="inline-flex min-h-11 items-center gap-1 self-start font-medium text-primary">
        <ChevronLeft className="size-5" aria-hidden />
        Volver al día
      </Link>
      <PageHeader title="Nueva reserva" description="Cargá quién reserva, para qué salida y cuántas personas van." />
      {form.activities.length === 0 ? (
        <EmptyState>
          No hay actividades activas para reservar. Cargalas o activalas en Ajustes, Actividades.
        </EmptyState>
      ) : (
        <NewBookingForm date={date} {...form} />
      )}
    </PageContainer>
  );
}
