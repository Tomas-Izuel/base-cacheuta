"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// Una sola lista de las pantallas de Ajustes. Cada pantalla nueva de Ajustes se suma acá.
const ITEMS = [
  { href: "/ajustes/actividades", label: "Actividades" },
  { href: "/ajustes/adicionales", label: "Adicionales" },
  { href: "/ajustes/promos", label: "Promos" },
  { href: "/ajustes/temporadas", label: "Temporadas" },
  { href: "/ajustes/feriados", label: "Feriados" },
  { href: "/ajustes/cuentas", label: "Cuentas" },
  { href: "/ajustes/guias", label: "Guías" },
  { href: "/ajustes/folleteros", label: "Folleteros" },
  { href: "/ajustes/usuarios", label: "Usuarios" },
] as const;

/** Pestañas de Ajustes. Ocupan una fila que se desliza en celular, así no se amontonan. */
export function SettingsNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Ajustes" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex gap-2">
        {ITEMS.map(({ href, label }) => {
          const active = pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                // En celular la fila se desliza: que la pestaña elegida quede a la vista.
                ref={active ? (el) => el?.scrollIntoView({ block: "nearest", inline: "center" }) : undefined}
                className={cn(
                  "flex h-11 items-center rounded-xl px-4 font-medium whitespace-nowrap transition-colors hover:bg-muted",
                  active && "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent",
                )}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
