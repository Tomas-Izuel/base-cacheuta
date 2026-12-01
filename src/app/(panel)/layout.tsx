import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { requireSession } from "@/controllers/session.controller";
import { AppShell } from "@/views/panel/app-shell";

// La sesión se lee acá adentro y no en el layout: así el marco sale de inmediato y el nombre llega después.
async function UserName() {
  const user = await requireSession();
  return user.fullName;
}

export default function PanelLayout({ children }: LayoutProps<"/">) {
  return (
    <AppShell
      userName={
        <Suspense fallback={<Skeleton className="h-6 w-28" />}>
          <UserName />
        </Suspense>
      }
    >
      {children}
    </AppShell>
  );
}
