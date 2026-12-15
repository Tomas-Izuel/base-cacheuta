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

/**
 * Navegación de Ajustes. En celular, una fila que se desliza; en escritorio, una columna fija a la izquierda
 * del contenido, así las nueve pantallas entran sin deslizar.
 */
export function SettingsNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Ajustes"
      className="overflow-x-auto px-4 pt-4 sm:px-6 lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto lg:border-r lg:border-line lg:px-3 lg:py-6"
    >
      <p className="mb-2 hidden px-3 text-sm font-medium text-muted-foreground lg:block">Ajustes</p>
      <ul className="flex gap-2 lg:flex-col lg:gap-1">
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
