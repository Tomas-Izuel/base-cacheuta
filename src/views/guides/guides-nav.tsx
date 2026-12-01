import Link from "next/link";
import { cn } from "@/lib/utils";

/** Las dos pantallas del cuaderno de guías, una al lado de la otra: anotar bajadas y liquidar. */
export function GuidesNav({ current, today }: { current: "count" | "settlement"; today: string }) {
  const items = [
    { key: "count", href: `/guias/conteo/${today}`, label: "Anotar bajadas" },
    { key: "settlement", href: "/guias/liquidacion", label: "Liquidación" },
  ] as const;

  return (
    <nav aria-label="Guías">
      <ul className="flex gap-2">
        {items.map(({ key, href, label }) => (
          <li key={key}>
            <Link
              href={href}
              aria-current={key === current ? "page" : undefined}
              className={cn(
                "flex h-11 items-center rounded-xl px-4 font-medium whitespace-nowrap transition-colors hover:bg-muted",
                key === current && "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent",
              )}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
