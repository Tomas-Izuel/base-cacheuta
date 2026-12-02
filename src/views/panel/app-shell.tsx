import Image from "next/image";
import Link from "next/link";
import { AccountMenu } from "./account-menu";
import { ActivityFilterProvider, AgendaOnly } from "./activity-filter";
import { CalendarProvider } from "./booking-counts";
import { MiniCalendar } from "./mini-calendar";
import { NavLinks } from "./nav-links";
import { NewBookingLink } from "./new-booking-link";
import { WeekStrip } from "./week-strip";

/**
 * Marco del panel: a la izquierda, en gris muy claro, el calendario del mes, las actividades y el menú;
 * a la derecha el área de trabajo, blanca. En celular, barra de arriba con la acción principal, la cuenta y la
 * semana, y menú de abajo. `userName`, `activities` y `seasons` llegan ya envueltos en su Suspense desde el layout, así el
 * marco sale sin esperar a la sesión ni a la base.
 */
export function AppShell({
  userName,
  activities,
  seasons,
  children,
}: {
  userName: React.ReactNode;
  activities: React.ReactNode;
  seasons: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <ActivityFilterProvider>
      <CalendarProvider>
        {seasons}
        <div className="min-h-dvh lg:grid lg:grid-cols-[20rem_minmax(0,1fr)]">
          <aside className="hidden bg-chrome lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
            {/* Lo de arriba se desliza si la pantalla es baja; el menú y la cuenta quedan siempre a la vista. */}
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-3 pt-4 pb-3">
              <Link href="/" className="flex items-center gap-3 px-2" aria-label="Base Cacheuta, ir a hoy">
                <Image src="/brand/base-cacheuta.svg" alt="" width={40} height={42} priority />
                <span className="text-xl font-semibold tracking-tight">Base Cacheuta</span>
              </Link>
              <NewBookingLink className="w-full" />
              <MiniCalendar />
              <AgendaOnly>{activities}</AgendaOnly>
            </div>
            <div className="shrink-0 border-t border-sidebar-border px-3 py-2">
              <nav aria-label="Principal">
                <NavLinks variant="side" />
              </nav>
              <div className="mt-2 border-t border-sidebar-border pt-2">
                <AccountMenu userName={userName} variant="side" />
              </div>
            </div>
          </aside>

          <header className="sticky top-0 z-20 border-b border-line bg-white pt-[env(safe-area-inset-top)] lg:hidden">
            <div className="flex h-14 items-center gap-2 px-3">
              <Link href="/" aria-label="Base Cacheuta, ir a hoy" className="flex shrink-0 items-center gap-2">
                <Image src="/brand/base-cacheuta.svg" alt="" width={32} height={34} />
                <span className="font-semibold max-sm:sr-only">Base Cacheuta</span>
              </Link>
              <NewBookingLink className="ml-auto h-11 px-4 text-base" />
              <AccountMenu userName={userName} variant="top" />
            </div>
            <WeekStrip />
          </header>

          <main className="min-w-0 pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0">{children}</main>

          <nav
            aria-label="Principal"
            className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden"
          >
            <NavLinks variant="bottom" />
          </nav>
        </div>
      </CalendarProvider>
    </ActivityFilterProvider>
  );
}
