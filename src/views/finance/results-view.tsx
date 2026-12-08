import Link from "next/link";
import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_LABELS } from "@/models/finance.schema";
import type { FinanceSummary } from "@/models/types";
import { ActivityPill, activityTone } from "@/views/shared/activity-pill";
import { PageContainer } from "@/views/shared/page-container";
import { EmptyState } from "@/views/shared/empty-state";
import { FormAlert } from "@/views/shared/form-alert";
import { Money } from "@/views/shared/money";
import { CATEGORY_STYLE } from "./categories";
import { DailyChart } from "./daily-chart";
import { Donut, type DonutSegment } from "./donut";
import { FilterSelect } from "./filter-select";
import { balanceHref } from "./hrefs";
import { IncomeMethods } from "./income-methods";
import { periodText } from "./period-text";

const BUCKET_WORD = { day: "cada día", week: "cada semana", month: "cada mes" } as const;

function Card({ title, subtitle, aside, children }: { title: string; subtitle: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section aria-label={title} className="surface rounded-2xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div>
          <h2 className="text-[1.25rem] leading-snug font-semibold">{title}</h2>
          <p className="text-muted-foreground">{subtitle}</p>
        </div>
        {aside}
      </div>
      {children}
    </section>
  );
}

const resultTone = (cents: number) => (cents < 0 ? "text-danger" : "text-ok");

/**
 * La barra partida del veredicto y su leyenda (Balance y la tarjeta Mes de Hoy). Los pesos son porcentajes enteros que
 * da la base, así no se restan centavos acá: coral salió, gris lo que falta pagar a guías y folleteros (todavía no es egreso) y
 * verde lo que quedaría. En pérdida no hay "partes de lo que entró": coral y gris se pesan por sus centavos.
 * Sin ingresos no hay margen ni barra: solo se gastó. `showKept={false}` omite el "Quedó X%" cuando ya está escrito al lado.
 */
export function VerdictBar({ summary, className, showKept = true }: { summary: FinanceSummary; className?: string; showKept?: boolean }) {
  const { incomeCents, expenseCents, resultCents, marginPercent, pendingCents, pendingPercent } = summary;
  if (incomeCents === 0) return null;
  const loss = resultCents < 0;
  const kept = marginPercent ?? 0;
  const pending = pendingPercent ?? 0;
  const hasPending = loss ? pendingCents > 0 : pending > 0;
  const quedaria = kept - pending;
  const dot = "size-3 rounded-full";

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div aria-hidden className="flex h-3.5 gap-[3px]">
        <span className="rounded-full bg-chart-expense" style={{ flex: loss ? expenseCents : 100 - kept }} />
        {hasPending && <span className="rounded-full bg-chart-pending" style={{ flex: loss ? pendingCents : pending }} />}
        {!loss && quedaria > 0 && <span className="rounded-full bg-chart-income" style={{ flex: quedaria }} />}
      </div>
      <p className="flex flex-wrap gap-x-5 text-muted-foreground">
        <span className="inline-flex items-center gap-2">
          <span aria-hidden className={cn(dot, "bg-chart-expense")} />
          {loss ? "Salió más de lo que entró" : `Salió ${100 - kept}%`}
        </span>
        {hasPending && (
          <span className="inline-flex items-center gap-2">
            <span aria-hidden className={cn(dot, "bg-chart-pending")} />
            Por pagar a guías y folleteros {loss ? <Money cents={pendingCents} /> : `${pending}%`}
          </span>
        )}
        {!loss && (showKept || hasPending) && (
          <span className="inline-flex items-center gap-2">
            <span aria-hidden className={cn(dot, "bg-chart-income")} />
            {hasPending ? "Quedaría" : "Quedó"} {quedaria}%
          </span>
        )}
      </p>
    </div>
  );
}

/** "De cada $ 100 que entraron, quedaron $ 82.": el margen en pesos de cada $ 100, igual en Balance y en la tarjeta de Hoy. */
export function MarginSentence({ marginPercent }: { marginPercent: number }) {
  return (
    <>
      {marginPercent < 0 ? "De cada $ 100 que entraron, se perdieron" : "De cada $ 100 que entraron, quedaron"} <Money cents={Math.abs(marginPercent) * 100} className="font-semibold" />.
    </>
  );
}

/** Ganancia / Pérdida / Resultado en el tono de la plata (la cifra va aparte, en tinta). */
export function ResultWord({ cents, className }: { cents: number; className?: string }) {
  return (
    <span className={cn("font-semibold", cents === 0 ? "text-ink" : cents < 0 ? "text-danger" : "text-ok", className)}>
      {cents === 0 ? "Resultado" : cents < 0 ? "Pérdida" : "Ganancia"}
    </span>
  );
}

type Activity = { id: number; name: string };

function Verdict({ summary, activity }: { summary: FinanceSummary; activity: Activity | null }) {
  const { incomeCents, expenseCents, resultCents, marginPercent } = summary;

  return (
    <section aria-label="Resultado del período" className="flex flex-col gap-2 border-b border-line pb-6">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[1.25rem] text-muted-foreground">
        {periodText({ from: summary.from, to: summary.to })}
        {activity && <ActivityPill activityId={activity.id} name={activity.name} />}
      </p>
      <p className="flex flex-wrap items-baseline gap-x-3.5">
        <ResultWord cents={resultCents} className="text-[1.5rem]" />
        <Money cents={Math.abs(resultCents)} className="text-[2rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[3rem]" />
      </p>
      <p className="max-w-[62ch] text-[1.125rem]">
        Entraron <Money cents={incomeCents} className="font-semibold" /> y salieron <Money cents={expenseCents} className="font-semibold" />.
        {marginPercent !== null && (
          <>
            {" "}
            <MarginSentence marginPercent={marginPercent} />
          </>
        )}
      </p>
      <VerdictBar summary={summary} className="mt-2 max-w-xl" />
      {activity && (
        <p className="mt-1 max-w-[62ch] text-muted-foreground">
          Solo lo de {activity.name}. No cuenta los gastos generales (alquiler, servicios…), que no son de ninguna actividad.{" "}
          <Link href={balanceHref("/balance/egresos", summary, { actividad: 0 })} className="font-semibold text-ink underline">
            Ver los gastos generales
          </Link>
        </p>
      )}
    </section>
  );
}

function categorySegments(summary: FinanceSummary, activityId: number | null): DonutSegment[] {
  const withMoney = new Map(summary.byCategory.map((c) => [c.category, c.amountCents]));
  const segment = (key: (typeof EXPENSE_CATEGORIES)[number]): DonutSegment => ({
    key,
    kind: "category",
    name: EXPENSE_CATEGORY_LABELS[key],
    cents: withMoney.get(key) ?? 0,
    color: CATEGORY_STYLE[key].color,
    href: balanceHref("/balance/egresos", { from: summary.from, to: summary.to }, { categoria: key, actividad: activityId }),
  });
  // Las que tuvieron movimiento, de mayor a menor como llegan; las de $ 0 al final, en gris.
  return [...summary.byCategory.map((c) => segment(c.category)), ...EXPENSE_CATEGORIES.filter((c) => !withMoney.has(c)).map(segment)];
}

function activitySegments(summary: FinanceSummary): DonutSegment[] {
  return summary.byActivity
    .filter((a) => a.activityId !== null && a.incomeCents > 0)
    .sort((a, b) => b.incomeCents - a.incomeCents)
    .map((a) => ({
      key: String(a.activityId),
      kind: "activity",
      name: a.activityName ?? "",
      cents: a.incomeCents,
      color: activityTone(a.activityId!).dot,
      href: balanceHref("/balance/ingresos", { from: summary.from, to: summary.to }, { actividad: a.activityId }),
    }));
}

/** El margen, entero y sin espacio como el resto de la pantalla ("Salió 18%"). En pérdida va en rojo, como el "Quedó". */
function Margin({ percent, className }: { percent: number | null; className?: string }) {
  if (percent === null) return <span className={cn("text-muted-foreground", className)}>–</span>;
  return <span className={cn("font-semibold tabular-nums", percent !== 0 && resultTone(percent), className)}>{percent}%</span>;
}

function Quedo({ cents }: { cents: number }) {
  return <Money cents={cents} className={cn("font-semibold", cents !== 0 && resultTone(cents))} />;
}

/** Una cifra de la tabla que lleva a la lista ya filtrada. */
function Figure({ href, cents }: { href: string; cents: number }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center underline decoration-transparent hover:decoration-current">
      <Money cents={cents} />
    </Link>
  );
}

function Profitability({ summary }: { summary: FinanceSummary }) {
  const period = { from: summary.from, to: summary.to };
  // "General" (sin actividad) va al final.
  const rows = [...summary.byActivity].sort((a, b) => Number(a.activityId === null) - Number(b.activityId === null));
  const incomeHref = (id: number) => balanceHref("/balance/ingresos", period, { actividad: id });
  const expenseHref = (id: number | null) => balanceHref("/balance/egresos", period, { actividad: id ?? 0 });
  const label = (r: (typeof rows)[number]) =>
    r.activityId === null ? (
      <span className="inline-flex items-center gap-2 font-semibold text-muted-foreground">
        <span aria-hidden className="size-2.5 rounded-full bg-category-otros" />
        General
      </span>
    ) : (
      // Entrada a Resultados de esa sola actividad; el área de toque es de 44 px aunque la pastilla sea más baja.
      <Link href={balanceHref("/balance", period, { actividad: r.activityId })} className="inline-flex min-h-11 items-center rounded-full hover:opacity-75">
        <ActivityPill activityId={r.activityId} name={r.activityName ?? ""} />
      </Link>
    );

  return (
    <Card title="Rentabilidad por actividad" subtitle="Cuánto deja cada una: lo que entró, lo que salió, lo que quedó y el margen (lo que queda de lo que entró). Tocá una actividad para ver solo sus números.">
      <Table className="mt-3 hidden md:table">
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="h-11">Actividad</TableHead>
            <TableHead className="h-11 text-right">Entró</TableHead>
            <TableHead className="h-11 text-right">Salió</TableHead>
            <TableHead className="h-11 text-right">Quedó</TableHead>
            <TableHead className="h-11 text-right">Margen</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={r.activityId ?? "general"}>
              <TableCell>{label(r)}</TableCell>
              <TableCell className="text-right">{r.activityId === null ? "–" : <Figure href={incomeHref(r.activityId)} cents={r.incomeCents} />}</TableCell>
              <TableCell className="text-right">
                <Figure href={expenseHref(r.activityId)} cents={r.expenseCents} />
              </TableCell>
              <TableCell className="text-right">
                <Quedo cents={r.resultCents} />
              </TableCell>
              <TableCell className="text-right">
                <Margin percent={r.marginPercent} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
        <TableFooter className="bg-transparent">
          <TableRow className="border-t-2 border-ink hover:bg-transparent">
            <TableCell className="font-semibold">Total</TableCell>
            <TableCell className="text-right font-semibold">
              <Money cents={summary.incomeCents} />
            </TableCell>
            <TableCell className="text-right font-semibold">
              <Money cents={summary.expenseCents} />
            </TableCell>
            <TableCell className="text-right">
              <Quedo cents={summary.resultCents} />
            </TableCell>
            <TableCell className="text-right">
              <Margin percent={summary.marginPercent} />
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>

      <ul className="mt-3 md:hidden">
        {rows.map((r) => (
          <li key={r.activityId ?? "general"} className="flex flex-col gap-0.5 border-t border-line py-2">
            <p className="flex items-center justify-between gap-3">
              {label(r)}
              <span className="flex items-baseline gap-2">
                <Quedo cents={r.resultCents} />
                {r.marginPercent !== null && (
                  <span className="text-muted-foreground">
                    · <Margin percent={r.marginPercent} />
                    <span className="sr-only"> de margen</span>
                  </span>
                )}
              </span>
            </p>
            <p className="flex flex-wrap gap-x-4 text-muted-foreground">
              {r.activityId !== null && (
                <span>
                  Entró <Figure href={incomeHref(r.activityId)} cents={r.incomeCents} />
                </span>
              )}
              <span>
                Salió <Figure href={expenseHref(r.activityId)} cents={r.expenseCents} />
              </span>
            </p>
          </li>
        ))}
        <li className="flex flex-col gap-0.5 border-t-2 border-ink pt-2">
          <p className="flex items-center justify-between gap-3 font-semibold">
            Total
            <span className="flex items-baseline gap-2">
              <Quedo cents={summary.resultCents} />
              {summary.marginPercent !== null && (
                <span className="text-muted-foreground">
                  · <Margin percent={summary.marginPercent} />
                  <span className="sr-only"> de margen</span>
                </span>
              )}
            </span>
          </p>
          <p className="flex flex-wrap gap-x-4 text-muted-foreground">
            <span>
              Entró <Money cents={summary.incomeCents} />
            </span>
            <span>
              Salió <Money cents={summary.expenseCents} />
            </span>
          </p>
        </li>
      </ul>
      <p className="mt-2 text-muted-foreground">«General» son los gastos que no se cargaron a ninguna actividad, como el alquiler o los servicios.</p>
    </Card>
  );
}

/** Resultados: una frase con el resultado del período, dos donas (en qué se fue, de dónde entró), cómo entró, el día por día y la rentabilidad. Con una actividad elegida, todo es de ella. */
export function ResultsView({ summary, activityId, activities }: { summary: FinanceSummary; activityId: number | null; activities: Activity[] }) {
  const period = { from: summary.from, to: summary.to };
  const empty = summary.incomeCents === 0 && summary.expenseCents === 0;
  const filtered = activityId !== null;
  // Un id que no existe llega igual (la base da ceros): sin nombre, la pantalla dice "esa actividad".
  const activity = activities.find((a) => a.id === activityId) ?? null;
  const emptyAction = filtered && (
    <Link href={balanceHref("/balance", period)} className={buttonVariants({ variant: "outline" })}>
      Ver todas las actividades
    </Link>
  );

  const methodsCard = (
    <Card title="Cómo entró" subtitle="Lo cobrado por medio de pago y por cuenta. Tocá un medio para ver sus cobros.">
      <IncomeMethods summary={summary} activityId={activityId} />
    </Card>
  );

  return (
    <PageContainer className="pt-6 lg:pt-6">
      <div className="flex flex-wrap items-end gap-3">
        <FilterSelect
          label="Actividad"
          param="actividad"
          value={filtered ? String(activityId) : null}
          allLabel="Todas"
          options={activities.map((a) => ({ value: String(a.id), label: a.name }))}
          baseHref={balanceHref("/balance", period)}
        />
      </div>

      {empty ? (
        <EmptyState action={emptyAction}>
          {filtered
            ? `No hay movimientos de ${activity?.name ?? "esa actividad"} en este período. Probá con otro período o mirá todas las actividades.`
            : "No hay movimientos en este período. Los ingresos salen de los cobros de las reservas y los egresos de lo que cargues acá. Probá con otro período o cargá un egreso."}
        </EmptyState>
      ) : (
        <Verdict summary={summary} activity={activity} />
      )}

      {summary.pendingCents > 0 && (
        <FormAlert
          tone="warn"
          message={
            <p className="text-ink">
              Sin pagar en este período:
              {summary.pendingGuideCents > 0 && (
                <>
                  {" "}
                  <Money cents={summary.pendingGuideCents} className="font-semibold" /> de bajadas {filtered ? `de ${activity?.name ?? "esa actividad"}` : "de guías"}
                </>
              )}
              {summary.pendingGuideCents > 0 && summary.pendingPromoterCents > 0 && " y"}
              {summary.pendingPromoterCents > 0 && (
                <>
                  {" "}
                  <Money cents={summary.pendingPromoterCents} className="font-semibold" /> de comisiones de folleteros
                </>
              )}
              . Todavía no cuentan como egreso.{" "}
              <Link href={`/guias/liquidacion?hasta=${summary.to}`} className="font-semibold text-warn underline">
                Ir a Liquidación
              </Link>
            </p>
          }
        />
      )}

      {!empty && (
        <>
          <div className="grid gap-5 lg:grid-cols-2">
            <Card title="En qué se fue" subtitle="Egresos por categoría. Tocá una para verla sola.">
              <Donut
                segments={categorySegments(summary, activityId)}
                totalCents={summary.expenseCents}
                totalLabel="salieron"
                summary={`Salieron ${formatMoney(summary.expenseCents)}. El detalle por categoría está en la lista de abajo.`}
                emptyLabel="Sin gastos en el período"
                moreLabel="Ver los egresos"
                moreHref={balanceHref("/balance/egresos", period, { actividad: activityId })}
              />
            </Card>
            {/* Con una actividad, "De dónde entró" sería un solo segmento: su lugar lo toma "Cómo entró". */}
            {filtered ? (
              methodsCard
            ) : (
              <Card title="De dónde entró" subtitle="Ingresos por actividad, con sus adicionales.">
                <Donut
                  segments={activitySegments(summary)}
                  totalCents={summary.incomeCents}
                  totalLabel="entraron"
                  summary={`Entraron ${formatMoney(summary.incomeCents)}. El detalle por actividad está en la lista de abajo.`}
                  emptyLabel="Sin cobros en el período"
                  moreLabel="Ver los ingresos"
                  moreHref={balanceHref("/balance/ingresos", period)}
                />
              </Card>
            )}
          </div>

          {!filtered && methodsCard}

          <Card
            title="Día por día"
            subtitle={`Lo que entró y lo que salió ${BUCKET_WORD[summary.bucket]}.`}
          >
            <div className="mt-4">
              <DailyChart
                series={summary.series}
                bucket={summary.bucket}
                description={`Entraron ${formatMoney(summary.incomeCents)} y salieron ${formatMoney(summary.expenseCents)} en el período. El detalle está en las pestañas Ingresos y Egresos.`}
              />
            </div>
          </Card>

          {!filtered && <Profitability summary={summary} />}
        </>
      )}
    </PageContainer>
  );
}
