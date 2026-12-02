"use client";

import { usePathname, useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";

export const BOOKING_TITLE_ID = "booking-title";

/** La reserva en un panel lateral sobre el día: se cobra y se cancela sin salir de la agenda. Cerrarlo es volver atrás. */
export function BookingDrawer({ children }: { children: ReactNode }) {
  const router = useRouter();
  // El carril conserva el último contenido al navegar a otra ruta: el panel se abre solo mientras la URL sea la de una reserva.
  const open = /^\/reservas\/\d+$/.test(usePathname());
  return (
    <Sheet open={open} onOpenChange={(open) => !open && router.back()}>
      <SheetContent
        side="right"
        // El foco entra por el título (lo pone la vista, que lo conoce): se anuncia el diálogo sin marcar ningún botón.
        initialFocus={() => document.getElementById(BOOKING_TITLE_ID)}
        className="gap-0 overflow-hidden p-0 max-sm:rounded-none data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-dvh data-[side=right]:w-full data-[side=right]:sm:inset-y-3 data-[side=right]:sm:right-3 data-[side=right]:sm:h-[calc(100dvh-1.5rem)] data-[side=right]:sm:max-w-[35rem]"
      >
        <div className="flex flex-col gap-5 overflow-y-auto p-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
