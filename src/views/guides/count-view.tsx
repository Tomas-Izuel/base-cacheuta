import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { addDays, formatDayLong } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { GuideCount } from "@/models/types";
import { EmptyState } from "@/views/shared/empty-state";
import { HolderAvatar } from "@/views/shared/holder-avatars";
import { Money } from "@/views/shared/money";
import { PageContainer } from "@/views/shared/page-container";
import { AddCountForm } from "./add-count-form";
import { CountRow } from "./count-row";
import { GuidesNav } from "./guides-nav";

export type CountViewData = {
  date: string;
  today: string;
  counts: (GuideCount & { guideName: string })[];
  guides: { id: number; fullName: string }[];
  totals: { guideId: number; runs: number; subtotalCents: number }[];
  activities: { id: number; name: string; guideRateCents: number }[];
};

const dayButton = cn(buttonVariants({ variant: "outline", size: "icon" }));

/** El cuaderno del día: se anota guía, actividad y bajadas, y abajo queda lo cargado agrupado por guía. */
export function CountView({ data }: { data: CountViewData }) {
  const { date, today, counts, guides, totals, activities } = data;
  const isToday = date === today;

  // Los renglones llegan ordenados por carga; se agrupan por guía conservando ese orden.
  const groups = new Map<number, { name: string; rows: typeof counts }>();
  for (const count of counts) {
    const group = groups.get(count.guideId) ?? { name: count.guideName, rows: [] };
    group.rows.push(count);
    groups.set(count.guideId, group);
  }
  const sorted = [...groups.entries()].sort((a, b) => a[1].name.localeCompare(b[1].name, "es"));

  return (
    <PageContainer>
      <GuidesNav current="count" today={today} />

      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div>
          <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance first-letter:uppercase sm:text-[2.25rem]">
            {formatDayLong(date)}
          </h1>
          <p className="text-muted-foreground">Al cerrar el día, anotá cuántas bajadas hizo cada guía. Lo anotado es lo que se liquida.</p>
        </div>
        <nav aria-label="Cambiar de día" className="flex items-center gap-1.5">
          <Link href={`/guias/conteo/${addDays(date, -1)}`} aria-label="Día anterior" className={dayButton}>
            <ChevronLeft aria-hidden />
          </Link>
          <Link
            href={`/guias/conteo/${today}`}
            aria-current={isToday ? "date" : undefined}
            className={cn(buttonVariants({ variant: "outline" }), "px-5 aria-[current=date]:bg-chrome")}
          >
            Hoy
          </Link>
          {isToday ? (
            <span aria-hidden className={cn(dayButton, "pointer-events-none opacity-50")}>
              <ChevronRight />
            </span>
          ) : (
            <Link href={`/guias/conteo/${addDays(date, 1)}`} aria-label="Día siguiente" className={dayButton}>
              <ChevronRight aria-hidden />
            </Link>
          )}
        </nav>
      </header>

      {guides.length === 0 ? (
        <EmptyState action={<Link href="/ajustes/guias" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>Ir a Guías</Link>}>
          No hay guías activos para anotarles bajadas. Cargalos en Ajustes y volvé.
        </EmptyState>
      ) : activities.length === 0 ? (
        <EmptyState action={<Link href="/ajustes/actividades" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>Ir a Actividades</Link>}>
          Ninguna actividad tiene tarifa por bajada. Cargala en Ajustes, en la actividad, y volvé.
        </EmptyState>
      ) : (
        <AddCountForm date={date} guides={guides} activities={activities} />
      )}

      <section aria-label="Lo anotado este día" className="flex flex-col gap-4">
        {sorted.length === 0 ? (
          <EmptyState>Todavía no anotaste bajadas este día. Usá la barra de arriba.</EmptyState>
        ) : (
          sorted.map(([guideId, group]) => {
            const inactive = !guides.some((g) => g.id === guideId);
            const total = totals.find((t) => t.guideId === guideId);
            return (
              <article key={guideId} aria-label={group.name} className="surface overflow-hidden rounded-2xl">
                <header className="flex items-center gap-3 border-b border-line bg-chrome/60 p-4">
                  <HolderAvatar name={group.name} activityId={guideId} />
                  <div className="min-w-0 flex-1">
                    <h2 className="flex flex-wrap items-center gap-2 text-[1.0625rem] leading-snug font-semibold">
                      {group.name}
                      {inactive && <Badge variant="muted">Desactivado</Badge>}
                    </h2>
                    {total && (
                      <p className="text-muted-foreground tabular-nums">
                        {total.runs === 1 ? "1 bajada" : `${total.runs} bajadas`} · <Money cents={total.subtotalCents} />
                      </p>
                    )}
                  </div>
                </header>
                <ul className="divide-y divide-line">
                  {group.rows.map((row) => (
                    <CountRow key={row.id} count={row} />
                  ))}
                </ul>
              </article>
            );
          })
        )}
      </section>
    </PageContainer>
  );
}
