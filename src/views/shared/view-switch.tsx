import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Control segmentado Día / Mes del encabezado de la agenda. Vive en un encabezado que no se vuelve a montar al
 * navegar, así que la píldora blanca es un solo elemento que se desliza de un segmento al otro.
 */
export function ViewSwitch({ dayHref, monthHref, current }: { dayHref: string; monthHref: string; current: "day" | "month" }) {
  return (
    <nav aria-label="Vista" className="relative grid grid-cols-2 rounded-full bg-chrome p-1">
      <span
        aria-hidden
        className={cn(
          "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-white shadow-[0_1px_3px_rgb(31_35_40/0.18)] transition-transform duration-200 ease-out motion-reduce:transition-none",
          current === "month" && "translate-x-full",
        )}
      />
      {[
        { label: "Día", href: dayHref, active: current === "day" },
        { label: "Mes", href: monthHref, active: current === "month" },
      ].map(({ label, href, active }) => (
        <Link
          key={label}
          href={href}
          aria-current={active ? "page" : undefined}
          className="relative flex h-11 min-w-16 items-center justify-center rounded-full px-3 font-medium text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
