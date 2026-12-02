"use client";

import { useTransition, type ReactNode } from "react";
import Link from "next/link";
import { ChevronsUpDown, CircleUser, KeyRound, LogOut } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { signOut } from "@/controllers/auth.actions";
import { cn } from "@/lib/utils";

/**
 * Cuenta de quien está usando el sistema: cambiar contraseña y salir. En el panel izquierdo es una fila con el
 * nombre; en la barra del celular, un botón redondo. `userName` ya llega envuelto en su Suspense.
 */
export function AccountMenu({ userName, variant }: { userName: ReactNode; variant: "side" | "top" }) {
  const [pending, startTransition] = useTransition();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={variant === "top" ? "Mi cuenta" : undefined}
        className={cn(
          "flex items-center rounded-xl font-medium outline-none hover:bg-sidebar-accent focus-visible:outline-3 focus-visible:outline-ink aria-expanded:bg-sidebar-accent",
          variant === "side" ? "h-12 w-full gap-3 px-2" : "size-11 justify-center rounded-full",
        )}
      >
        <CircleUser className="size-6 shrink-0" aria-hidden />
        {variant === "side" && (
          <>
            <span className="min-w-0 flex-1 truncate text-left">{userName}</span>
            <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent side={variant === "side" ? "top" : "bottom"} align={variant === "side" ? "start" : "end"} className="w-64">
        <DropdownMenuItem render={<Link href="/cambiar-contrasena" />}>
          <KeyRound aria-hidden />
          Cambiar contraseña
        </DropdownMenuItem>
        <DropdownMenuItem disabled={pending} onClick={() => startTransition(() => signOut())}>
          <LogOut aria-hidden />
          Salir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
