"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Settings, Sun, Users } from "lucide-react";
import { todayInArgentina } from "@/lib/dates";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", match: null, label: "Hoy", icon: Sun },
  { href: "/calendario", match: "/calendario", label: "Calendario", icon: CalendarDays },
  { href: "/guias/liquidacion", match: "/guias", label: "Guías", icon: Users },
  { href: "/ajustes/actividades", match: "/ajustes", label: "Ajustes", icon: Settings },
] as const;

/** Lateral en escritorio, barra de abajo en celular. Siempre ícono y palabra. */
export function NavLinks({ variant }: { variant: "side" | "bottom" }) {
  const pathname = usePathname();

  return (
    <ul className={variant === "side" ? "flex flex-col gap-1" : "grid grid-cols-4"}>
      {ITEMS.map(({ href, match, label, icon: Icon }) => {
        // "Hoy" se marca solo en el día de hoy, no en cualquier /dia/<fecha>.
        const active = match ? pathname.startsWith(match) : pathname === `/dia/${todayInArgentina()}`;
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center font-medium transition-colors",
                variant === "side"
                  ? "h-12 gap-3 rounded-xl px-4 text-[1.0625rem] text-foreground hover:bg-muted"
                  : "h-16 flex-col justify-center gap-1 text-base text-muted-foreground",
                active &&
                  (variant === "side"
                    ? "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent"
                    : "text-primary"),
              )}
            >
              <Icon className="size-5 shrink-0" aria-hidden strokeWidth={active ? 2.4 : 2} />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
