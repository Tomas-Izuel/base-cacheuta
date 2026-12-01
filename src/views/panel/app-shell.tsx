import Image from "next/image";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { NavLinks } from "./nav-links";

/**
 * Marco del panel: menú lateral claro en escritorio y barra inferior en celular.
 * `user` llega desde el layout; T6 lo conecta a la sesión dentro de su propio Suspense.
 */
export function AppShell({ user, children }: { user: { name: string }; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16.5rem_1fr]">
      <aside className="hidden border-r border-sidebar-border bg-sidebar lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:px-4 lg:py-6">
        <Link href="/" className="mb-8 flex items-center gap-3 px-2" aria-label="Base Cacheuta, ir a hoy">
          <Image src="/brand/base-cacheuta.svg" alt="" width={46} height={48} priority />
          <span className="font-display text-xl leading-tight text-brand-plum">
            Base
            <br />
            Cacheuta
          </span>
        </Link>
        <nav aria-label="Principal">
          <NavLinks variant="side" />
        </nav>
        <div className="mt-auto border-t border-sidebar-border pt-4">
          <p className="px-2 font-medium">{user.name}</p>
          <button
            type="button"
            className="mt-1 flex h-11 w-full items-center gap-3 rounded-xl px-2 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <LogOut className="size-5" aria-hidden />
            Salir
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-sidebar-border bg-sidebar/95 px-4 backdrop-blur lg:hidden">
        <Link href="/" aria-label="Base Cacheuta, ir a hoy" className="-ml-1.5 flex size-11 items-center justify-center rounded-xl">
          <Image src="/brand/base-cacheuta.svg" alt="" width={34} height={36} />
        </Link>
        <span className="ml-auto min-w-0 truncate text-muted-foreground">{user.name}</span>
        <button
          type="button"
          className="flex h-11 items-center gap-2 rounded-xl px-3 font-medium hover:bg-muted"
        >
          <LogOut className="size-5" aria-hidden />
          Salir
        </button>
      </header>

      <main className="min-w-0 pb-24 lg:pb-0">{children}</main>

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-sidebar-border bg-sidebar pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <NavLinks variant="bottom" />
      </nav>
    </div>
  );
}
