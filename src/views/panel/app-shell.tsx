import Image from "next/image";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { NavLinks } from "./nav-links";
import { SignOutButton } from "./sign-out-button";

/**
 * Marco del panel en Liquid Glass: el menú lateral es un panel de vidrio flotante a 12 px del borde en escritorio;
 * en celular, la barra de arriba y la de abajo son cápsulas flotantes (respetan el área segura del equipo).
 * `userName` llega ya envuelto en su propio Suspense desde el layout, así el marco no espera a la sesión.
 */
export function AppShell({ userName, children }: { userName: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17.25rem_1fr]">
      <aside className="hidden glass lg:sticky lg:top-3 lg:m-3 lg:mr-0 lg:flex lg:h-[calc(100dvh-1.5rem)] lg:flex-col lg:rounded-3xl lg:px-4 lg:py-6">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2" aria-label="Base Cacheuta, ir a hoy">
          <Image src="/brand/base-cacheuta.svg" alt="" width={46} height={48} priority />
          <span className="text-xl leading-tight font-semibold tracking-tight text-brand-plum">
            Base
            <br />
            Cacheuta
          </span>
        </Link>
        <nav aria-label="Principal" className="[&_a]:rounded-full">
          <NavLinks variant="side" />
        </nav>
        <div className="mt-auto border-t border-sidebar-border pt-4">
          <div className="truncate px-2 font-medium">{userName}</div>
          <Link
            href="/cambiar-contrasena"
            className="mt-1 flex h-11 items-center gap-3 rounded-full px-2 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <KeyRound className="size-5" aria-hidden />
            Cambiar contraseña
          </Link>
          <SignOutButton className="w-full text-muted-foreground hover:text-foreground" />
        </div>
      </aside>

      <header className="sticky top-[max(0.75rem,env(safe-area-inset-top))] z-20 mx-3 mt-[max(0.75rem,env(safe-area-inset-top))] flex h-16 items-center gap-3 rounded-full glass [--glass-bg:var(--glass-bg-strong)] pr-3 pl-4 lg:hidden">
        <Link href="/" aria-label="Base Cacheuta, ir a hoy" className="-ml-1.5 flex size-11 items-center justify-center rounded-full">
          <Image src="/brand/base-cacheuta.svg" alt="" width={34} height={36} />
        </Link>
        <div className="ml-auto min-w-0 truncate text-muted-foreground">{userName}</div>
        <SignOutButton className="gap-2 px-3" />
      </header>

      <main className="min-w-0 pb-[calc(6.75rem+env(safe-area-inset-bottom))] lg:pb-0">{children}</main>

      <nav
        aria-label="Principal"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 rounded-full glass [--glass-bg:var(--glass-bg-strong)] p-1.5 lg:hidden [&_a]:h-14 [&_a]:rounded-full [&_a[aria-current=page]]:bg-white [&_a[aria-current=page]]:shadow-[inset_0_1px_0_#fff,0_2px_8px_-2px_rgb(118_22_78/0.25)]"
      >
        <NavLinks variant="bottom" />
      </nav>
    </div>
  );
}
