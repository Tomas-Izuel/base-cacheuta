import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { listActivities } from "@/controllers/settings.controller";
import { requireSession } from "@/controllers/session.controller";
import { ActivityFilterList } from "@/views/panel/activity-filter";
import { AppShell } from "@/views/panel/app-shell";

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
    >
      {children}
    </AppShell>
  );
}
