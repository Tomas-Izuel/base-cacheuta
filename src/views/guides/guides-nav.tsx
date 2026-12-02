import Link from "next/link";

/** Las dos pantallas del cuaderno de guías como el control Día / Mes de la agenda: anotar bajadas y liquidar. */
export function GuidesNav({ current, today }: { current: "count" | "settlement"; today: string }) {
  const items = [
    { key: "count", href: `/guias/conteo/${today}`, label: "Anotar bajadas" },
    { key: "settlement", href: "/guias/liquidacion", label: "Liquidación" },
  ] as const;

  return (
    <nav aria-label="Guías" className="flex w-fit rounded-full bg-chrome p-1">
      {items.map(({ key, href, label }) => (
        <Link
          key={key}
          href={href}
          aria-current={key === current ? "page" : undefined}
          className="flex h-11 items-center justify-center rounded-full px-5 font-medium whitespace-nowrap hover:bg-white aria-[current=page]:bg-ink aria-[current=page]:text-white"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
