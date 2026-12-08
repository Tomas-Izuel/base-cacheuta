import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDayLong, formatDayParts } from "@/lib/dates";
import type { GuidePaymentRow, GuideSettlement, GuideSettlementTotals, PromoterPaymentRow, PromoterSettlement, PromoterSettlementTotals } from "@/models/types";
import { ActivityPill, activityTone } from "@/views/shared/activity-pill";
import { EmptyState } from "@/views/shared/empty-state";
import { Money } from "@/views/shared/money";
import { PageContainer } from "@/views/shared/page-container";
import { SettlementTable } from "./settlement-table";
import { type SettlementKind, type SettlementPayment, type SettlementRow } from "./settlement-kind";
import { UntilForm } from "./until-form";
import { VoidPaymentButton } from "./void-payment-dialog";

const METHOD_LABELS = { cash: "Efectivo", transfer: "Transferencia" } as const;

export type SettlementViewData = {
  until: string;
  today: string;
  guides: { settlement: GuideSettlement[]; totals: GuideSettlementTotals; payments: Record<number, GuidePaymentRow[]> };
  /** Sin folleteros cargados, la pantalla se ve igual que antes. */
  promoters: { settlement: PromoterSettlement[]; totals: PromoterSettlementTotals; payments: Record<number, PromoterPaymentRow[]> };
};

// Primero a quienes hay que pagarles; el resto conserva su orden.
const owedFirst = (rows: SettlementRow[]) => [...rows].sort((a, b) => Number(b.pendingCents > 0) - Number(a.pendingCents > 0));

/** Cuánto hay que pagarle a cada guía y a cada folletero hasta la fecha elegida, y el historial de lo que ya se les pagó. */
export function SettlementView({ data }: { data: SettlementViewData }) {
  const { until, today, guides, promoters } = data;
  const hasPromoters = promoters.settlement.length > 0;

  const guideRows = owedFirst(
    guides.settlement.map((g) => ({
      id: g.guideId,
      name: g.guideName,
      active: g.active,
      pendingCents: g.pendingCents,
      lastPaidOn: g.lastPaidOn,
      count: g.runsByActivity.reduce((n, a) => n + a.runs, 0),
      payoutAccount: g.payoutAccount,
    })),
  );
  const promoterRows = owedFirst(
    promoters.settlement.map((p) => ({
      id: p.promoterId,
      name: p.promoterName,
      active: p.active,
      pendingCents: p.pendingCents,
      lastPaidOn: p.lastPaidOn,
      count: p.bookings,
      payoutAccount: p.payoutAccount,
    })),
  );
  // Se arma acá, en el servidor, y la tabla (cliente) lo muestra al abrir la fila: solo hay detalle si hay algo que ver.
  const guideDetails = detailsOf("guide", guideRows, guides.payments, (id) => {
    const g = guides.settlement.find((x) => x.guideId === id);
    return g && <NotebookSheet guide={g} />;
  });
  const promoterDetails = detailsOf("promoter", promoterRows, promoters.payments, (id) => {
    const p = promoters.settlement.find((x) => x.promoterId === id);
    return p && <CommissionSheet promoter={p} />;
  });

  return (
    <PageContainer className="max-w-7xl">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="max-w-prose">
          <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-[2.25rem]">Liquidación</h1>
          <p className="text-muted-foreground">
            {hasPromoters
              ? "Lo que se le debe a cada guía por las bajadas y a cada folletero por las comisiones que todavía no se pagaron."
              : "Lo que se le debe a cada guía por las bajadas que todavía no se pagaron."}
          </p>
        </div>
        <UntilForm until={until} today={today} />
      </header>

      {hasPromoters && <h2 className="text-[1.5rem] leading-tight font-semibold">Guías</h2>}
      {guideRows.length === 0 ? (
        <EmptyState>No hay guías para liquidar. Cargá los guías en Ajustes y anotá sus bajadas del día.</EmptyState>
      ) : (
        <SettlementTable
          kind="guide"
          rows={guideRows}
          totals={{ pendingCents: guides.totals.pendingCents, count: guides.totals.runs, owed: guides.totals.guidesOwed }}
          details={guideDetails}
          until={until}
          today={today}
        />
      )}

      {hasPromoters && (
        <>
          <h2 className="mt-4 text-[1.5rem] leading-tight font-semibold">Folleteros</h2>
          <SettlementTable
            kind="promoter"
            rows={promoterRows}
            totals={{ pendingCents: promoters.totals.pendingCents, count: promoters.totals.bookings, owed: promoters.totals.promotersOwed }}
            details={promoterDetails}
            until={until}
            today={today}
          />
        </>
      )}
    </PageContainer>
  );
}

/** El detalle de cada fila con algo para ver (pendiente o historial): la hoja de lo pendiente y el historial de pagos. */
function detailsOf(kind: SettlementKind, rows: SettlementRow[], payments: Record<number, SettlementPayment[]>, sheetOf: (id: number) => React.ReactNode) {
  return Object.fromEntries(
    rows
      .filter((r) => r.pendingCents > 0 || (payments[r.id]?.length ?? 0) > 0)
      .map((r) => [r.id, <Detail key={r.id} kind={kind} row={r} payments={payments[r.id] ?? []} sheet={sheetOf(r.id)} />]),
  );
}

function Disclosure({ summary, open, children }: { summary: string; open?: boolean; children: React.ReactNode }) {
  return (
    <details open={open} className="group">
      <summary className="flex min-h-11 w-fit cursor-pointer list-none items-center gap-1.5 rounded-lg font-medium text-ink [&::-webkit-details-marker]:hidden">
        {summary}
        <ChevronDown className="size-5 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
      </summary>
      {children}
    </details>
  );
}

/** Lo que se abre bajo una fila: la hoja de lo pendiente y el historial de pagos. */
function Detail({ kind, row, payments, sheet }: { kind: SettlementKind; row: SettlementRow; payments: SettlementPayment[]; sheet: React.ReactNode }) {
  const hasPending = row.pendingCents > 0;
  return (
    <div className="flex flex-col gap-2 p-4 md:pr-5 md:pl-20">
      {hasPending && sheet}
      {payments.length > 0 && (
        <div>
          <Disclosure summary={`Historial de pagos (${payments.length})`} open={!row.active && !hasPending}>
            <ul className="divide-y divide-line">
              {payments.map((p) => (
                <PaymentItem key={p.id} kind={kind} payment={p} />
              ))}
            </ul>
          </Disclosure>
        </div>
      )}
    </div>
  );
}

/** La hoja del cuaderno: un renglón por día, una columna por actividad. Lo de abajo es lo que se paga. */
function NotebookSheet({ guide }: { guide: GuideSettlement }) {
  const { runsByActivity: activities, days } = guide;
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-white">
      <table className="hidden w-full border-collapse xl:table">
        <caption className="sr-only">Bajadas pendientes de {guide.guideName}, día por día</caption>
        <thead>
          <tr className="bg-chrome text-left text-muted-foreground">
            <th scope="col" className="px-5 py-3 font-normal">Día</th>
            {activities.map((a) => (
              <th key={a.activityId} scope="col" className="px-2 py-3 text-center font-normal">
                <ActivityPill activityId={a.activityId} name={a.activityName} />
              </th>
            ))}
            <th scope="col" className="px-5 py-3 text-right font-normal">Del día</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {days.map((day) => {
            const parts = formatDayParts(day.workDate);
            return (
              <tr key={day.workDate}>
                <th scope="row" className="px-5 py-3 text-left font-normal">
                  {parts.top}
                  <span className="block text-muted-foreground">{parts.bottom}</span>
                </th>
                {activities.map((a) => {
                  const cell = day.activities.find((x) => x.activityId === a.activityId);
                  return (
                    <td key={a.activityId} className="px-2 py-3 text-center text-[1.25rem] tabular-nums">
                      {cell ? cell.runs : (
                        <>
                          <span aria-hidden className="text-muted-foreground">–</span>
                          <span className="sr-only">Sin bajadas</span>
                        </>
                      )}
                    </td>
                  );
                })}
                <td className="px-5 py-3 text-right font-semibold">
                  <Money cents={day.subtotalCents} />
                </td>
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-ink">
            <th scope="row" className="px-5 py-3 text-left font-semibold">Total</th>
            {activities.map((a) => (
              <td key={a.activityId} className="px-2 py-3 text-center tabular-nums">
                <span className="block text-[1.0625rem] font-semibold">{a.runs}</span>
                <Money cents={a.subtotalCents} className="block text-base text-muted-foreground" />
              </td>
            ))}
            <td className="px-5 py-3 text-right text-[1.25rem] font-semibold">
              <Money cents={guide.pendingCents} />
            </td>
          </tr>
        </tfoot>
      </table>

      <div className="xl:hidden">
        <ul className="divide-y divide-line">
          {days.map((day) => {
            const parts = formatDayParts(day.workDate);
            return (
              <li key={day.workDate} className="flex flex-col gap-1.5 px-4 py-3">
                <p className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold">{parts.top} {parts.bottom}</span>
                  <Money cents={day.subtotalCents} className="font-semibold" />
                </p>
                <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  {day.activities.map((a) => (
                    <span key={a.activityId} className="flex items-center gap-1.5 tabular-nums">
                      <span aria-hidden className="size-2.5 rounded-full" style={{ background: activityTone(a.activityId).dot }} />
                      {a.activityName} {a.runs}
                      <span className="sr-only"> {a.runs === 1 ? "bajada" : "bajadas"}</span>
                    </span>
                  ))}
                </p>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-col gap-1 border-t-2 border-ink px-4 py-3">
          <p className="flex items-baseline justify-between gap-3 font-semibold">
            Total
            <Money cents={guide.pendingCents} className="text-[1.25rem]" />
          </p>
          <p className="text-muted-foreground tabular-nums">
            {activities.map((a) => `${a.runs} de ${a.activityName.toLowerCase()}`).join(" · ")}
          </p>
        </div>
      </div>
    </div>
  );
}

function PaymentItem({ kind, payment: p }: { kind: SettlementKind; payment: SettlementPayment }) {
  const voided = p.voidedAt !== null;
  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <p className={voided ? "text-muted-foreground" : "font-semibold"}>
          {formatDayLong(p.paidOn)} · {METHOD_LABELS[p.method]}
          {p.payoutAccount && ` a ${p.payoutAccount}`} · hasta el {formatDayLong(p.periodTo)}
        </p>
        {p.createdByName && <p className="text-muted-foreground">Lo cargó {p.createdByName}</p>}
        {voided && (
          <p className="mt-1 flex flex-wrap items-center gap-2">
            <Badge variant="danger">Anulado</Badge>
            <span>
              {p.voidedByName ? `Por ${p.voidedByName}: ` : ""}
              {p.voidReason}
            </span>
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:justify-end">
        <Money cents={p.amountCents} className={voided ? "text-muted-foreground line-through" : "text-[1.0625rem] font-semibold"} />
        {!voided && <VoidPaymentButton kind={kind} paymentId={p.id} amountCents={p.amountCents} paidOn={p.paidOn} />}
      </div>
    </li>
  );
}

/** Las comisiones que se pagan: un renglón por reserva, sin el titular (no hace falta para pagar). Abajo, el total. */
function CommissionSheet({ promoter }: { promoter: PromoterSettlement }) {
  const { lines } = promoter;
  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white">
      <ul className="divide-y divide-line">
        {lines.map((l) => (
          <li key={l.bookingId} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-semibold">
                <span className="sr-only">Comisión del </span>
                {formatDayLong(l.commissionOn)}
              </span>
              <ActivityPill activityId={l.activityId} name={l.activityName} />
              <span className="text-muted-foreground">salida del {formatDayLong(l.date)}</span>
              <Link href={`/reservas/${l.bookingId}`} className="inline-flex min-h-11 items-center underline underline-offset-4">
                Reserva n.º {l.bookingId}
              </Link>
            </div>
            <Money cents={l.commissionCents} className="font-semibold" />
          </li>
        ))}
      </ul>
      {promoter.bookings > lines.length && (
        <p className="border-t border-line px-4 py-3 text-muted-foreground">
          Se muestran las primeras {lines.length} de {promoter.bookings} reservas. El total de abajo las suma a todas.
        </p>
      )}
      <p className="flex items-baseline justify-between gap-3 border-t-2 border-ink px-4 py-3 font-semibold">
        Total
        <Money cents={promoter.pendingCents} className="text-[1.25rem]" />
      </p>
    </div>
  );
}
