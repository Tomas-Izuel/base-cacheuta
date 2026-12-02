import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDayLong } from "@/lib/dates";
import type { GuidePaymentRow, GuideSettlement } from "@/models/types";
import { ActivityPill } from "@/views/shared/activity-pill";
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
            </p>
          </div>
        </div>
        {hasPending ? (
          <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:gap-2">
            <Money cents={guide.pendingCents} className="text-[2rem] leading-none font-semibold tracking-[-0.02em]" />
            <PayGuideButton
              guideId={guide.guideId}
              guideName={guide.guideName}
              until={until}
              today={today}
              pendingCents={guide.pendingCents}
            />
          </div>
        ) : (
          <p className="text-muted-foreground">
            {guide.active ? `Nada pendiente hasta el ${formatDayLong(until)}` : "Desactivado, sin nada para pagar"}
          </p>
        )}
      </div>

      {hasPending && (
        <>
          <ul className="flex flex-col gap-1 border-t border-line pt-3">
            {guide.runsByActivity.map((a) => (
              <li key={a.activityId} className="flex items-center justify-between gap-4 py-1">
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <ActivityPill activityId={a.activityId} name={a.activityName} />
                  <span className="text-muted-foreground tabular-nums">
                    {a.runs} {a.runs === 1 ? "bajada" : "bajadas"}
                  </span>
                </span>
                <Money cents={a.subtotalCents} className="font-semibold" />
              </li>
            ))}
          </ul>
          <Disclosure summary="Ver el detalle por día">
            <ul className="divide-y divide-line">
              {guide.counts.map((c) => (
                <li key={c.id} className="flex items-baseline justify-between gap-4 py-2">
                  <span>
                    <span className="first-letter:uppercase">{formatDayLong(c.workDate)}</span> · {c.activityName} ·{" "}
                    <span className="tabular-nums">{c.runs}</span>
                  </span>
                  <Money cents={c.subtotalCents} />
                </li>
              ))}
            </ul>
          </Disclosure>
        </>
      )}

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
