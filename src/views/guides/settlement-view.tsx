import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDayLong } from "@/lib/dates";
import type { GuidePaymentRow } from "@/models/types";
import type { GuideSettlement } from "@/models/types";
import { EmptyState } from "@/views/shared/empty-state";
import { TextField } from "@/views/shared/form-field";
import { Money } from "@/views/shared/money";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
import { GuidesNav } from "./guides-nav";
import { PayGuideButton } from "./pay-guide-dialog";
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

  return (
    <PageContainer>
      <GuidesNav current="settlement" today={today} />
      <PageHeader
        title="Liquidación"
        description="Lo que se le debe a cada guía por las bajadas que todavía no se pagaron. Elegí hasta qué día querés pagar."
      />

      {/* GET común: funciona sin JavaScript y la fecha queda en la dirección, sin datos de nadie. */}
      <form method="get" action="/guias/liquidacion" className="glass-flat flex flex-wrap items-end gap-3 rounded-2xl p-4">
        <div className="w-48">
          <TextField label="Hasta" name="hasta" type="date" defaultValue={until} max={today} required />
        </div>
        <Button type="submit" variant="outline" size="lg">
          Ver liquidación
        </Button>
      </form>

      {settlement.length === 0 ? (
        <EmptyState>
          No hay guías para liquidar. Cargá los guías en Ajustes y anotá sus bajadas del día.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-4">
          {settlement.map((guide) => (
            <GuideCard key={guide.guideId} guide={guide} until={until} today={today} payments={payments[guide.guideId] ?? []} />
          ))}
        </ul>
      )}
    </PageContainer>
  );
}

const summary =
  "flex min-h-11 cursor-pointer items-center font-medium text-primary underline underline-offset-4 marker:text-primary";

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
    <li className="glass-flat flex flex-col gap-4 rounded-2xl p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="flex flex-wrap items-center gap-2 text-[1.25rem] leading-snug font-semibold">
            {guide.guideName}
            {!guide.active && <Badge variant="muted">Desactivado</Badge>}
          </h2>
          <p className="text-muted-foreground">
            {guide.lastPaidOn ? `Último pago: ${formatDayLong(guide.lastPaidOn)}.` : "Todavía no se le pagó."}
          </p>
        </div>
        {hasPending && (
          <div className="flex flex-col gap-3 sm:items-end">
            <p className="text-[1.75rem] leading-tight font-semibold sm:text-right">
              <Money cents={guide.pendingCents} />
            </p>
            <PayGuideButton
              guideId={guide.guideId}
              guideName={guide.guideName}
              until={until}
              today={today}
              pendingCents={guide.pendingCents}
            />
          </div>
        )}
      </div>

      {hasPending ? (
        <>
          <ul className="divide-y divide-border">
            {guide.runsByActivity.map((a) => (
              <li key={a.activityId} className="flex items-baseline justify-between gap-4 py-2">
                <span>
                  {a.activityName} · <span className="tabular-nums">{a.runs}</span> {a.runs === 1 ? "bajada" : "bajadas"}
                </span>
                <Money cents={a.subtotalCents} className="text-right font-semibold" />
              </li>
            ))}
          </ul>
          <details>
            <summary className={summary}>Ver el detalle por día</summary>
            <ul className="divide-y divide-border">
              {guide.counts.map((c) => (
                <li key={c.id} className="flex items-baseline justify-between gap-4 py-2">
                  <span>
                    <span className="first-letter:uppercase">{formatDayLong(c.workDate)}</span> · {c.activityName} ·{" "}
                    <span className="tabular-nums">{c.runs}</span>
                  </span>
                  <Money cents={c.subtotalCents} className="text-right" />
                </li>
              ))}
            </ul>
          </details>
        </>
      ) : guide.active ? (
        <p className="text-muted-foreground">No tiene nada pendiente hasta el {formatDayLong(until)}.</p>
      ) : (
        <p className="text-muted-foreground">Está desactivado y no tiene nada para pagar. Acá ves y podés anular sus pagos recientes.</p>
      )}

      {payments.length > 0 && (
        <details open={!guide.active && !hasPending}>
          <summary className={summary}>Historial de pagos ({payments.length})</summary>
          <ul className="divide-y divide-border">
            {payments.map((p) => (
              <PaymentItem key={p.id} payment={p} />
            ))}
          </ul>
        </details>
      )}
    </li>
  );
}

function PaymentItem({ payment: p }: { payment: GuidePaymentRow }) {
  const voided = p.voidedAt !== null;
  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <p className={voided ? "text-muted-foreground line-through" : "font-semibold"}>
          {formatDayLong(p.paidOn)} · {METHOD_LABELS[p.method]} · hasta el {formatDayLong(p.periodTo)}
        </p>
        {p.createdByName && <p className="text-muted-foreground">Lo cargó {p.createdByName}.</p>}
        {voided && (
          <p className="text-danger">
            <Badge variant="danger" className="mr-2">
              Anulado
            </Badge>
            {p.voidedByName ? `Por ${p.voidedByName}: ` : ""}
            {p.voidReason}
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3 sm:justify-end">
        <Money
          cents={p.amountCents}
          className={voided ? "text-right text-muted-foreground line-through" : "text-right text-[1.0625rem] font-semibold"}
        />
        {!voided && <VoidPaymentButton paymentId={p.id} amountCents={p.amountCents} paidOn={p.paidOn} />}
      </div>
    </li>
  );
}
