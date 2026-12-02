import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { listActiveHolidays, listActivities, listSeasons } from "@/controllers/settings.controller";
import { requireSession } from "@/controllers/session.controller";
import { ActivityFilterList } from "@/views/panel/activity-filter";
import { AppShell } from "@/views/panel/app-shell";
import { SeasonsSetter } from "@/views/panel/booking-counts";

// La sesión se lee acá adentro y no en el layout: así el marco sale de inmediato y el nombre llega después.
async function UserName() {
  const user = await requireSession();
  return user.fullName;
}

// Solo Administración tiene agenda. Para otro rol, listActivities lo mandaría a /sin-acceso, que cuelga de este
// mismo layout: un bucle. Por eso se mira el rol antes.
async function Activities() {
  const user = await requireSession();
  if (user.role !== "admin") return null;
  const activities = await listActivities();
  return <ActivityFilterList activities={activities.filter((a) => a.active).map(({ id, name }) => ({ id, name }))} />;
}

// Las temporadas y los feriados son un puñado de filas: se leen una vez para todo el marco (banda y marcas del calendario, aviso de la agenda).
async function Seasons() {
  const user = await requireSession();
  if (user.role !== "admin") return null;
  const [seasons, holidays] = await Promise.all([listSeasons(), listActiveHolidays()]);
  return (
    <SeasonsSetter
      seasons={seasons.map(({ name, startsOn, endsOn, slots }) => ({
        name,
        startsOn,
        endsOn,
        times: [...new Set(slots.map((s) => s.startTime))].sort(),
      }))}
      holidays={Object.fromEntries(holidays.map((h) => [h.date, h.name]))}
    />
  );
}

export default function PanelLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      userName={
        <Suspense fallback={<Skeleton className="h-6 w-28" />}>
          <UserName />
        </Suspense>
      }
      activities={
        <Suspense fallback={<Skeleton className="h-40 w-full" />}>
          <Activities />
        </Suspense>
      }
      seasons={
        <Suspense fallback={null}>
          <Seasons />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
