import Link from "next/link";
import { ChevronLeft, CircleAlert, CircleCheck, Phone } from "lucide-react";
import { formatDayLong, formatTime } from "@/lib/dates";
import type { Account, BookingDetail } from "@/models/types";
import { PaymentForm } from "@/views/payments/payment-form";
import { PaymentList } from "@/views/payments/payment-list";
import { ActivityPill } from "@/views/shared/activity-pill";
import { EmptyState } from "@/views/shared/empty-state";
import { Money } from "@/views/shared/money";
import { PageContainer } from "@/views/shared/page-container";
import { BookingStatusBadge, PaymentStatusBadge } from "@/views/shared/status-badge";
import { BookingActions } from "./booking-actions";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

export function BookingDetailView({ booking: b, accounts }: { booking: BookingDetail; accounts: Account[] }) {
  const cancelled = b.effectiveStatus === "cancelled";
  return (
    <PageContainer className="max-w-3xl">
      <Link href={`/dia/${b.date}`} className="inline-flex min-h-11 items-center gap-1 self-start font-medium text-primary">
        <ChevronLeft className="size-5" aria-hidden />
        Volver al día
      </Link>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-col gap-3">
          <h1 className="text-[1.75rem] leading-tight font-semibold text-balance">{b.holderName}</h1>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <ActivityPill activityId={b.activityId} name={b.activityName} />
            <span className="first-letter:uppercase">{formatDayLong(b.date)}</span>
            <span className="font-semibold tabular-nums">{formatTime(b.startTime)}</span>
          </p>
          <p className="flex flex-wrap gap-2">
            <BookingStatusBadge status={b.effectiveStatus} />
            {!cancelled && <PaymentStatusBadge status={b.paymentStatus} />}
          </p>
        </div>
        <BookingActions id={b.id} status={b.effectiveStatus} collectedCents={b.collectedCents} />
      </header>

      {cancelled && (
        <p className="glass-flat rounded-2xl p-4">
          Reserva cancelada{b.cancelReason ? `: ${b.cancelReason}` : ""}. La seña cobrada no se devuelve.
        </p>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section aria-labelledby="holder-title" className="glass-flat rounded-2xl p-5">
          <h2 id="holder-title" className="text-xl font-semibold">
            Datos
          </h2>
          <dl className="mt-2 divide-y divide-border">
            <Row label="Teléfono">
              <a href={`tel:${b.holderPhone}`} className="inline-flex min-h-11 items-center gap-1.5 underline-offset-4 hover:underline">
                <Phone className="size-4" aria-hidden />
                {b.holderPhone}
              </a>
            </Row>
            <Row label="Mail">
              {b.holderEmail ? <span className="break-all">{b.holderEmail}</span> : <span className="font-normal text-muted-foreground">Sin mail cargado</span>}
            </Row>
            <Row label="Personas">
              <span className="tabular-nums">{b.passengers}</span>
            </Row>
            <Row label="Precio por persona">
              <Money cents={b.unitPriceCents} />
            </Row>
            {b.extras.map((e) => (
              <Row key={e.extraId} label={e.name}>
                <span className="tabular-nums">{e.quantity} × </span>
                <Money cents={e.unitPriceCents} />
              </Row>
            ))}
            {b.notes && <Row label="Notas">{b.notes}</Row>}
          </dl>
        </section>

        <section aria-labelledby="money-title" className="glass-flat rounded-2xl p-5">
          <h2 id="money-title" className="text-xl font-semibold">
            Plata
          </h2>
          <dl className="mt-2 divide-y divide-border">
            <Row label="Total">
              <Money cents={b.totalCents} className="text-lg font-semibold" />
            </Row>
            <Row label="Cobrado">
              <Money cents={b.collectedCents} />
            </Row>
            {b.collectedCents !== b.coveredCents && (
              <Row label="Cubierto, con descuentos">
                <Money cents={b.coveredCents} />
              </Row>
            )}
            {!cancelled && (
              <Row label="Saldo">
                {b.balanceCents > 0 ? (
                  <Money cents={b.balanceCents} className="text-lg font-semibold text-danger" />
                ) : (
                  <span className="text-lg font-semibold text-ok">Pagado</span>
                )}
              </Row>
            )}
          </dl>
          {!cancelled && (
            <p className="mt-3 flex items-center gap-2 border-t border-border pt-3">
              {b.coveredCents >= b.depositCents ? (
                <CircleCheck className="size-5 shrink-0 text-ok" aria-hidden />
              ) : (
                <CircleAlert className="size-5 shrink-0 text-warn" aria-hidden />
              )}
              <span>
                Seña de <Money cents={b.depositCents} className="font-medium" />:{" "}
                {b.coveredCents >= b.depositCents ? (
                  <strong className="text-ok">cubierta</strong>
                ) : (
                  <strong className="text-warn">
                    faltan <Money cents={b.depositCents - b.coveredCents} />
                  </strong>
                )}
              </span>
            </p>
          )}
        </section>
      </div>

      <section aria-labelledby="payments-title" className="glass-flat flex flex-col gap-4 rounded-2xl p-5">
        <h2 id="payments-title" className="text-xl font-semibold">
          Pagos
        </h2>
        {b.payments.length === 0 ? (
          <EmptyState>Todavía no se cargó ningún pago de esta reserva.</EmptyState>
        ) : (
          <PaymentList payments={b.payments} />
        )}
      </section>

      {/* Sin formulario en reservas canceladas: el comprobante subido quedaría huérfano. */}
      {!cancelled && (
        <section aria-labelledby="new-payment-title" className="glass-flat flex flex-col gap-4 rounded-2xl p-5">
          <h2 id="new-payment-title" className="text-xl font-semibold">
            Cargar un pago
          </h2>
          {b.balanceCents > 0 ? (
            <PaymentForm
              key={`${b.balanceCents}-${b.payments.length}`}
              bookingId={b.id}
              balanceCents={b.balanceCents}
              accounts={accounts}
            />
          ) : (
            <p>Esta reserva está paga completa. Si hubo un error, anulá el pago de arriba y cargalo de nuevo.</p>
          )}
        </section>
      )}
    </PageContainer>
  );
}
