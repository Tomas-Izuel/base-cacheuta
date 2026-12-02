"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartPie, Settings, Sun, Users } from "lucide-react";
import { todayInArgentina } from "@/lib/dates";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/", match: null, label: "Hoy", icon: Sun },
  { href: "/guias/liquidacion", match: "/guias", label: "Guías", icon: Users },
  { href: "/balance", match: "/balance", label: "Balance", icon: ChartPie },
  { href: "/ajustes/actividades", match: "/ajustes", label: "Ajustes", icon: Settings },
] as const;

/** Lateral en escritorio y barra de abajo en celular (las mismas cuatro entradas). Siempre ícono y palabra. */
export function NavLinks({ variant }: { variant: "side" | "bottom" }) {
  const pathname = usePathname();

  return (
    <ul className={variant === "side" ? "flex flex-col gap-0.5" : "contents"}>
      {ITEMS.map(({ href, match, label, icon: Icon }) => {
        // "Hoy" se marca solo en el día de hoy, no en cualquier /dia/<fecha>.
        const active = match ? pathname.startsWith(match) : pathname === `/dia/${todayInArgentina()}`;
        return (
          <li key={href} className={variant === "bottom" ? "contents" : undefined}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center font-medium transition-colors",
                variant === "side"
                  ? "h-11 gap-3 rounded-xl px-2 hover:bg-sidebar-accent"
                  : "h-16 flex-col justify-center gap-0.5 text-muted-foreground",
                active && (variant === "side" ? "bg-sidebar-accent font-semibold" : "font-semibold text-ink"),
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
