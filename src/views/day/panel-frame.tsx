"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Sheet, SheetContent } from "@/components/ui/sheet";

const QUERY = "(min-width: 1024px)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/**
 * Marco del panel de la salida. Escritorio: columna al costado, sin bloquear la agenda. Celular: diálogo a pantalla
 * completa (foco adentro al abrir, fondo inerte, Escape y "Volver al día" lo cierran). El servidor arma el contenido
 * y el HTML inicial sale como columna; en celular se vuelve diálogo al hidratar.
 */
export function PanelFrame({ closeHref, children }: { closeHref: string; children: ReactNode }) {
  const router = useRouter();
  const desktop = useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => true);

  if (desktop) {
    return (
      <aside
        aria-labelledby="panel-title"
        className="w-88 shrink-0 rounded-tl-2xl border-t border-l border-line max-lg:fixed max-lg:inset-0 max-lg:z-40 max-lg:w-full max-lg:bg-white"
      >
        {/* La columna mide lo que el contenido de la agenda; solo el interior se pega arriba y desplaza. Con h-dvh en la
            columna el documento medía encabezado + 100dvh y, en un día corto, la página bajaba hasta el blanco. */}
        <div className="sticky top-0 max-h-dvh overflow-y-auto">{children}</div>
      </aside>
    );
  }
  return (
    <Sheet open onOpenChange={(open) => !open && router.push(closeHref, { scroll: false })}>
      <SheetContent
        side="right"
        showCloseButton={false}
        aria-labelledby="panel-title"
        className="gap-0 overflow-y-auto rounded-none border-0 p-0 data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-dvh data-[side=right]:w-full data-[side=right]:sm:max-w-none"
      >
        {children}
      </SheetContent>
    </Sheet>
  );
}
