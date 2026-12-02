import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Control segmentado de pantallas hermanas (Día / Mes, Anotar / Liquidación, Resultados / Ingresos / Egresos).
 * Vive en un encabezado o layout que no se vuelve a montar al navegar, así la píldora blanca es un solo elemento
 * que se desliza de un segmento al otro. Los segmentos reparten el ancho por igual.
 */
export function SegmentedNav<K extends string>({
  label,
  items,
  current,
  itemClassName,
}: {
  label: string;
  items: readonly { key: K; href: string; label: string }[];
  current: K;
  itemClassName?: string;
}) {
  const index = Math.max(0, items.findIndex((item) => item.key === current));
  return (
    <nav aria-label={label} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }} className="relative grid w-fit max-w-full rounded-full bg-chrome p-1">
      <span
        aria-hidden
        style={{ width: `calc((100% - 0.5rem) / ${items.length})`, transform: `translateX(${index * 100}%)` }}
        className="absolute inset-y-1 left-1 rounded-full bg-white shadow-[0_1px_3px_rgb(31_35_40/0.18)] transition-transform duration-200 ease-out motion-reduce:transition-none"
      />
      {items.map(({ key, href, label: text }) => (
        <Link
          key={key}
          href={href}
          aria-current={key === current ? "page" : undefined}
          className={cn(
            "relative flex h-11 min-w-16 items-center justify-center rounded-full px-3 font-medium whitespace-nowrap text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground",
            itemClassName,
          )}
        >
          {text}
        </Link>
      ))}
    </nav>
  );
}
