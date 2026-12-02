import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Step = { href: string; label: string };

const arrow = buttonVariants({ variant: "outline", size: "icon" });

/** La fecha con las flechas a los costados: lo que se ve en el medio es siempre el día (o mes) en el que estás. `next: null` deja la flecha apagada. */
export function DateStepper({ label, prev, next, children }: { label: string; prev: Step; next: Step | null; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-2 sm:gap-3">
      <Link href={prev.href} aria-label={prev.label} className={cn(arrow, "shrink-0")}>
        <ChevronLeft aria-hidden />
      </Link>
      <div className="min-w-0">{children}</div>
      {next ? (
        <Link href={next.href} aria-label={next.label} className={cn(arrow, "shrink-0")}>
          <ChevronRight aria-hidden />
        </Link>
      ) : (
        <span aria-hidden className={cn(arrow, "pointer-events-none shrink-0 opacity-50")}>
          <ChevronRight />
        </span>
      )}
    </div>
  );
}

/**
 * "Volver a hoy": solo cuando no estás en hoy. Con `invisible` sigue ocupando su lugar, así el resto del encabezado no se
 * corre al cambiar de día, y sale del orden de tabulación y del lector de pantalla.
 */
export function BackToNow({ href, isNow, children }: { href: string; isNow: boolean; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn(buttonVariants({ variant: "outline" }), "px-5", isNow && "invisible")}>
      {children}
    </Link>
  );
}
