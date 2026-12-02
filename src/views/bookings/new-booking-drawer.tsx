"use client";

import { usePathname, useRouter } from "next/navigation";
import { useRef, type ComponentProps } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EmptyState } from "@/views/shared/empty-state";
import { NewBookingForm } from "./new-booking-form";
import { NO_ACTIVITIES } from "./new-booking-view";

/** La misma carga que la página, en un panel lateral sobre el día. Cerrarlo es volver atrás. */
export function NewBookingDrawer({ date, ...form }: ComponentProps<typeof NewBookingForm>) {
  const router = useRouter();
  // El foco entra por el título: se anuncia el diálogo sin dejar un anillo sobre la primera actividad.
  const titleRef = useRef<HTMLHeadingElement>(null);
  // El carril de Next conserva el último contenido al navegar suave a otra ruta (al guardar vamos al día): el panel
  // se abre solo mientras la URL sea la de "Nueva reserva".
  const open = usePathname() === "/reservas/nueva";
  return (
    <Sheet open={open} onOpenChange={(open) => !open && router.back()}>
      <SheetContent
        side="right"
        initialFocus={titleRef}
        className="gap-0 overflow-hidden p-0 max-sm:rounded-none data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-dvh data-[side=right]:w-full data-[side=right]:sm:inset-y-3 data-[side=right]:sm:right-3 data-[side=right]:sm:h-[calc(100dvh-1.5rem)] data-[side=right]:sm:max-w-[35rem]"
      >
        <SheetHeader className="p-5 pt-[max(1.25rem,env(safe-area-inset-top))] pr-16">
          <SheetTitle ref={titleRef} tabIndex={-1} className="text-2xl leading-tight font-semibold outline-none">Nueva reserva</SheetTitle>
          <SheetDescription>Cargá cuándo es, quién reserva y cuántas personas van.</SheetDescription>
        </SheetHeader>
        {form.activities.length === 0 ? (
          <div className="p-5">
            <EmptyState>{NO_ACTIVITIES}</EmptyState>
          </div>
        ) : (
          <NewBookingForm date={date} {...form} inDrawer />
        )}
      </SheetContent>
    </Sheet>
  );
}
