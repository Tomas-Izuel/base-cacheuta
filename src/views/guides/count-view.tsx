import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { addDays, formatDayLong } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { GuideCount } from "@/models/types";
import { EmptyState } from "@/views/shared/empty-state";
import { Money } from "@/views/shared/money";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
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

/** El cuaderno del día: se anota guía, actividad y bajadas, y abajo queda lo cargado agrupado por guía. */
export function CountView({ data }: { data: CountViewData }) {
  const { date, today, counts, guides, totals, activities } = data;
  const isToday = date === today;
  const hasNext = date < today;

  // Los renglones llegan ordenados por carga; se agrupan por guía conservando ese orden.
  const groups = new Map<number, { name: string; rows: typeof counts }>();
  for (const count of counts) {
    const group = groups.get(count.guideId) ?? { name: count.guideName, rows: [] };
    group.rows.push(count);
    groups.set(count.guideId, group);
  }
  const sorted = [...groups.entries()].sort((a, b) => a[1].name.localeCompare(b[1].name, "es"));

  const dayButton = buttonVariants({ variant: "outline", size: "lg" });

  return (
    <PageContainer>
      <GuidesNav current="count" today={today} />
      <PageHeader
        title="Bajadas del día"
        description="Al cerrar el día, anotá cuántas bajadas hizo cada guía. Lo que cargues acá es lo que se liquida."
      />

      <section aria-labelledby="count-day" className="flex flex-col gap-3">
        <h2 id="count-day" className="text-[1.25rem] leading-snug font-semibold first-letter:uppercase">
          {formatDayLong(date)}
        </h2>
        <nav aria-label="Cambiar de día" className="flex flex-wrap gap-2">
          <Link href={`/guias/conteo/${addDays(date, -1)}`} className={dayButton}>
            <ChevronLeft aria-hidden />
            Día anterior
          </Link>
          <Link href={`/guias/conteo/${today}`} aria-current={isToday ? "date" : undefined} className={cn(dayButton, isToday && "bg-muted")}>
            Hoy
          </Link>
          {hasNext ? (
            <Link href={`/guias/conteo/${addDays(date, 1)}`} className={dayButton}>
              Día siguiente
              <ChevronRight aria-hidden />
            </Link>
          ) : (
            <span className={cn(dayButton, "pointer-events-none opacity-50")}>
              Día siguiente
              <ChevronRight aria-hidden />
            </span>
          )}
        </nav>
      </section>

      {guides.length === 0 ? (
        <EmptyState action={<Link href="/ajustes/guias" className={buttonVariants({ variant: "outline", size: "lg" })}>Ir a Guías</Link>}>
          No hay guías activos para anotarles bajadas. Cargalos en Ajustes y volvé.
        </EmptyState>
      ) : activities.length === 0 ? (
        <EmptyState action={<Link href="/ajustes/actividades" className={buttonVariants({ variant: "outline", size: "lg" })}>Ir a Actividades</Link>}>
          Ninguna actividad tiene tarifa por bajada. Cargala en Ajustes, en la actividad, y volvé.
        </EmptyState>
      ) : (
        <AddCountForm date={date} guides={guides} activities={activities} />
      )}

      <section aria-labelledby="count-rows" className="flex flex-col gap-3">
        <h2 id="count-rows" className="text-[1.25rem] leading-snug font-semibold">
          Lo anotado este día
        </h2>
        {sorted.length === 0 ? (
          <EmptyState>Todavía no anotaste bajadas este día. Usá el formulario de arriba.</EmptyState>
        ) : (
          <div className="flex flex-col gap-4">
            {sorted.map(([guideId, group]) => {
              const inactive = !guides.some((g) => g.id === guideId);
              const total = totals.find((t) => t.guideId === guideId);
              return (
                <article key={guideId} aria-label={group.name} className="glass-flat overflow-hidden rounded-2xl">
                  <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-border p-4">
                    <h3 className="flex flex-wrap items-center gap-2 text-[1.0625rem] font-semibold">
                      {group.name}
                      {inactive && <Badge variant="muted">Desactivado</Badge>}
                    </h3>
                    {total && (
                      <p className="tabular-nums text-muted-foreground">
                        {total.runs === 1 ? "1 bajada" : `${total.runs} bajadas`} · <Money cents={total.subtotalCents} />
                      </p>
                    )}
                  </header>
                  <ul className="divide-y divide-border">
                    {group.rows.map((row) => (
                      <CountRow key={row.id} count={row} />
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </PageContainer>
  );
}
