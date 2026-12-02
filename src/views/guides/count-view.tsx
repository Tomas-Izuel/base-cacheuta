import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { addDays, formatDayLong } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { GuideDay, GuideDayLine } from "@/models/types";
import { ActivityPill, activityTone } from "@/views/shared/activity-pill";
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

// Más palitos que esto no suman: el número siempre está al lado.
const MAX_STICKS = 20;

// El violeta de la primera actividad: el ejemplo de la leyenda nunca se parece al verde de "pagada".
const LEGEND_PENDING = activityTone(1).dot;

const plural = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

function Stick({ paid, color }: { paid: boolean; color?: string }) {
  return <span aria-hidden className={cn("h-5 w-1 shrink-0 rounded-full", paid && "bg-ok")} style={paid ? undefined : { background: color }} />;
}

/** El cuaderno: un palito por bajada, de a cinco. Los primeros `paidRuns` van en verde. Decorativo: el número dice lo mismo. */
function Tally({ activityId, runs, paidRuns }: { activityId: number; runs: number; paidRuns: number }) {
  const color = activityTone(activityId).dot;
  const shown = Math.min(runs, MAX_STICKS);
  const groups = Array.from({ length: Math.ceil(shown / 5) }, (_, g) => Array.from({ length: Math.min(5, shown - g * 5) }, (_, i) => g * 5 + i));
  return (
    <span aria-hidden className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
      {groups.map((group) => (
        <span key={group[0]} className="flex gap-1">
          {group.map((n) => (
            <Stick key={n} paid={n < paidRuns} color={color} />
          ))}
        </span>
      ))}
      {runs > MAX_STICKS && <span className="font-semibold text-muted-foreground">+</span>}
    </span>
  );
}

function PaidNote({ line }: { line: GuideDayLine }) {
  if (line.paidRuns === 0) return null;
  if (line.paidRuns < line.runs) return <span className="text-ok">{line.paidRuns} de {line.runs} pagadas</span>;
  return <span className="text-ok">{line.runs === 1 ? "Pagada" : "Pagadas"}</span>;
}

/** El cuaderno del día: una tarjeta por guía con lo anotado, y un solo diálogo para cargar o corregir todas sus bajadas. */
export function CountView({ data }: { data: CountViewData }) {
  const { date, today, guides, activities } = data;
  const isToday = date === today;
  const hasLines = guides.some((g) => g.lines.length > 0);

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
          <section aria-label="Bajadas de cada guía" className="grid items-start gap-4 xl:grid-cols-2">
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
                          {plural(guide.runs, "bajada", "bajadas")} · <Money cents={guide.subtotalCents} />
                        </>
                      )}
                    </p>
                  </div>
                  <DayCountsDialog guide={guide} date={date} activities={activities} />
                </header>
                {guide.lines.length > 0 && (
                  <ul className="divide-y divide-line border-t border-line bg-chrome/60">
                    {guide.lines.map((line) => (
                      <li key={line.activityId} className="flex flex-wrap items-center gap-x-3 gap-y-2 p-4">
                        <ActivityPill activityId={line.activityId} name={line.activityName} />
                        <div className="flex items-center gap-3">
                          <Tally activityId={line.activityId} runs={line.runs} paidRuns={line.paidRuns} />
                          <span className="text-[1.25rem] leading-none font-bold tabular-nums">
                            {line.runs}
                            <span className="sr-only"> {line.runs === 1 ? "bajada" : "bajadas"}</span>
                          </span>
                        </div>
                        <div className="ml-auto flex shrink-0 flex-col items-end text-right tabular-nums">
                          <Money cents={line.subtotalCents} className="text-[1.0625rem] font-semibold" />
                          <PaidNote line={line} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </article>
            ))}
          </section>
          {hasLines && (
            <p className="flex flex-wrap items-center gap-x-6 gap-y-2 text-muted-foreground">
              <span className="flex items-center gap-2">
                <Stick paid={false} color={LEGEND_PENDING} />
                <span>Una bajada pendiente, en el color de la actividad</span>
              </span>
              <span className="flex items-center gap-2">
                <Stick paid />
                <span>Una bajada ya pagada</span>
              </span>
            </p>
          )}
        </>
      )}
    </PageContainer>
  );
}
