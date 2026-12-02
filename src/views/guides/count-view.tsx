import Link from "next/link";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { addDays, formatDayLong } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { GuideDay } from "@/models/types";
import { ActivityPill } from "@/views/shared/activity-pill";
import { EmptyState } from "@/views/shared/empty-state";
import { HolderAvatar } from "@/views/shared/holder-avatars";
import { Money } from "@/views/shared/money";
import { PageContainer } from "@/views/shared/page-container";
import { DayCountsDialog } from "./day-counts-dialog";
import { GuidesNav } from "./guides-nav";

export type CountViewData = {
  date: string;
  today: string;
  guides: GuideDay[];
  activities: { id: number; name: string; guideRateCents: number }[];
};

const dayButton = cn(buttonVariants({ variant: "outline", size: "icon" }));

/** El cuaderno del día: una tarjeta por guía con lo anotado, y un solo diálogo para cargar o corregir todas sus bajadas. */
export function CountView({ data }: { data: CountViewData }) {
  const { date, today, guides, activities } = data;
  const isToday = date === today;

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
      ) : (
        <>
          {activities.length === 0 && (
            <EmptyState action={<Link href="/ajustes/actividades" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>Ir a Actividades</Link>}>
              Ninguna actividad tiene tarifa por bajada. Cargala en Ajustes, en la actividad, y volvé.
            </EmptyState>
          )}
          <section aria-label="Bajadas de cada guía" className="flex flex-col gap-4">
            {guides.map((guide) => (
              <article key={guide.guideId} aria-label={guide.fullName} className="surface overflow-hidden rounded-2xl">
                <header className="flex flex-wrap items-center gap-x-3 gap-y-3 p-4">
                  <HolderAvatar name={guide.fullName} activityId={guide.guideId} />
                  <div className="min-w-0 flex-1 basis-40">
                    <h2 className="flex flex-wrap items-center gap-2 text-[1.0625rem] leading-snug font-semibold">
                      {guide.fullName}
                      {!guide.active && <Badge variant="muted">Desactivado</Badge>}
                    </h2>
                    <p className="text-muted-foreground tabular-nums">
                      {guide.lines.length === 0 ? (
                        "Sin bajadas anotadas"
                      ) : (
                        <>
                          {guide.runs === 1 ? "1 bajada" : `${guide.runs} bajadas`} · <Money cents={guide.subtotalCents} />
                        </>
                      )}
                    </p>
                  </div>
                  <DayCountsDialog guide={guide} date={date} activities={activities} />
                </header>
                {guide.lines.length > 0 && (
                  <ul className="divide-y divide-line border-t border-line bg-chrome/60">
                    {guide.lines.map((line) => (
                      <li key={line.activityId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-4">
                        <div className="flex min-w-0 flex-col items-start gap-1">
                          <ActivityPill activityId={line.activityId} name={line.activityName} />
                          <p className="text-muted-foreground tabular-nums">{line.runs === 1 ? "1 bajada" : `${line.runs} bajadas`}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <Money cents={line.subtotalCents} className="text-[1.0625rem] font-semibold" />
                          {line.paidRuns === line.runs ? (
                            <Badge variant="ok">
                              <Check aria-hidden strokeWidth={3} />
                              Pagado
                            </Badge>
                          ) : (
                            line.paidRuns > 0 && <Badge variant="muted">{line.paidRuns === 1 ? "1 pagada" : `${line.paidRuns} pagadas`}</Badge>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </section>
        </>
      )}
    </PageContainer>
  );
}
