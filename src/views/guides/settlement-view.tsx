import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDayLong, formatDayParts } from "@/lib/dates";
import type { GuidePaymentRow, GuideSettlement } from "@/models/types";
import { ActivityPill, activityTone } from "@/views/shared/activity-pill";
import { EmptyState } from "@/views/shared/empty-state";
import { HolderAvatar } from "@/views/shared/holder-avatars";
import { Money } from "@/views/shared/money";
import { PageContainer } from "@/views/shared/page-container";
import { GuidesNav } from "./guides-nav";
import { PayGuideButton } from "./pay-guide-dialog";
import { UntilForm } from "./until-form";
import { VoidPaymentButton } from "./void-payment-dialog";

const METHOD_LABELS = { cash: "Efectivo", transfer: "Transferencia" } as const;

export type SettlementViewData = {
  until: string;
  today: string;
  settlement: GuideSettlement[];
  payments: Record<number, GuidePaymentRow[]>;
};

/** Cuánto hay que pagarle a cada guía hasta la fecha elegida, y el historial de lo que ya se le pagó. */
export function SettlementView({ data }: { data: SettlementViewData }) {
  const { until, today, settlement, payments } = data;
  // Primero a quienes hay que pagarles; el resto conserva su orden.
  const sorted = [...settlement].sort((a, b) => Number(b.pendingCents > 0) - Number(a.pendingCents > 0));

  return (
    <PageContainer>
      <GuidesNav current="settlement" today={today} />

      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="max-w-prose">
          <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-[2.25rem]">Liquidación</h1>
          <p className="text-muted-foreground">Lo que se le debe a cada guía por las bajadas que todavía no se pagaron.</p>
        </div>
        <UntilForm until={until} today={today} />
      </header>

      {sorted.length === 0 ? (
        <EmptyState>No hay guías para liquidar. Cargá los guías en Ajustes y anotá sus bajadas del día.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-4">
          {sorted.map((guide) => (
            <GuideCard key={guide.guideId} guide={guide} until={until} today={today} payments={payments[guide.guideId] ?? []} />
          ))}
        </ul>
      )}
    </PageContainer>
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

function GuideCard({
  guide,
  until,
  today,
  payments,
}: {
  guide: GuideSettlement;
  until: string;
  today: string;
  payments: GuidePaymentRow[];
}) {
  const hasPending = guide.pendingCents > 0;

  return (
    <li className="surface flex flex-col gap-4 rounded-2xl p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <HolderAvatar name={guide.guideName} activityId={guide.guideId} className="size-12" />
          <div className="min-w-0">
            <h2 className="flex flex-wrap items-center gap-2 text-[1.25rem] leading-snug font-semibold">
              {guide.guideName}
              {!guide.active && <Badge variant="muted">Desactivado</Badge>}
            </h2>
            <p className="text-muted-foreground">
              {guide.lastPaidOn ? `Último pago: ${formatDayLong(guide.lastPaidOn)}` : "Todavía no se le pagó"}
              {guide.days.length > 0 && ` · ${guide.days.length === 1 ? "1 día" : `${guide.days.length} días`} con bajadas`}
            </p>
          </div>
        </div>
        {hasPending ? (
          <div className="flex flex-col gap-3 sm:items-end sm:gap-2">
            <Money cents={guide.pendingCents} className="text-[2rem] leading-none font-semibold tracking-[-0.02em]" />
            <div className="flex flex-col *:w-full sm:*:w-auto">
              <PayGuideButton
                guideId={guide.guideId}
                guideName={guide.guideName}
                until={until}
                today={today}
                pendingCents={guide.pendingCents}
              />
            </div>
          </div>
        ) : (
          <p className="text-muted-foreground">
            {guide.active ? `Nada pendiente hasta el ${formatDayLong(until)}` : "Desactivado, sin nada para pagar"}
          </p>
        )}
      </div>

      {hasPending && <NotebookSheet guide={guide} />}

      {payments.length > 0 && (
        <Disclosure summary={`Historial de pagos (${payments.length})`} open={!guide.active && !hasPending}>
          <ul className="divide-y divide-line">
            {payments.map((p) => (
              <PaymentItem key={p.id} payment={p} />
            ))}
          </ul>
        </Disclosure>
      )}
    </li>
  );
}

/** La hoja del cuaderno: un renglón por día, una columna por actividad. Lo de abajo es lo que se paga. */
function NotebookSheet({ guide }: { guide: GuideSettlement }) {
  const { runsByActivity: activities, days } = guide;
  return (
    <div className="-mx-4 overflow-x-auto border-t border-line sm:-mx-5">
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

function PaymentItem({ payment: p }: { payment: GuidePaymentRow }) {
  const voided = p.voidedAt !== null;
  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <p className={voided ? "text-muted-foreground" : "font-semibold"}>
          {formatDayLong(p.paidOn)} · {METHOD_LABELS[p.method]} · hasta el {formatDayLong(p.periodTo)}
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
        {!voided && <VoidPaymentButton paymentId={p.id} amountCents={p.amountCents} paidOn={p.paidOn} />}
      </div>
    </li>
  );
}
