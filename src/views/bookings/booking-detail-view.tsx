import Link from "next/link";
import { CalendarDays, ChevronLeft, CircleAlert, CircleCheck, Mail, StickyNote, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SheetTitle } from "@/components/ui/sheet";
import { formatDayLong, formatTime } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { Account, BookingDetail, Promoter } from "@/models/types";
import { CollectPayment } from "@/views/payments/collect-payment";
import { PaymentList } from "@/views/payments/payment-list";
import { ActivityPill } from "@/views/shared/activity-pill";
import { EmptyState } from "@/views/shared/empty-state";
import { HolderAvatar } from "@/views/shared/holder-avatars";
import { Money } from "@/views/shared/money";
import { Owed } from "@/views/shared/owed";
import { PageContainer } from "@/views/shared/page-container";
import { BookingStatusBadge } from "@/views/shared/status-badge";
import { bookingWhatsAppText, WhatsAppLink } from "@/views/shared/whatsapp-link";
import { BookingActions } from "./booking-actions";
import { BookingCommission } from "./booking-commission";
import { BookingDrawer, BOOKING_TITLE_ID } from "./booking-drawer";
import { PackBlock } from "./pack-block";

function Fact({ icon: Icon, children }: { icon: typeof Users; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <Icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0">{children}</span>
    </li>
  );
}

/**
 * Una reserva contada como una conversación: quién es, la plata arriba de todo (cuánto falta y un solo botón para
 * cobrar), qué reservó, los pagos bajando como una línea de tiempo, y al final el estado. `inDrawer`: el mismo
 * contenido en el panel lateral sobre el día, para cobrar sin salir de la agenda.
 */
export function BookingDetailView({ booking: b, accounts, promoters, inDrawer }: { booking: BookingDetail; accounts: Account[]; promoters: Promoter[]; inDrawer?: boolean }) {
  const cancelled = b.effectiveStatus === "cancelled";
  // Un pack de varias reservas se cobra junto: los números grandes y el botón de cobrar son los de toda la promo.
  const pack = b.pack && b.pack.bookings.length > 1 ? b.pack : null;
  const m = pack ?? b;
  const ofPromo = pack ? " de la promo" : "";
  const depositOwed = pack ? pack.depositOwedCents : b.depositCents - b.coveredCents;
  const depositCovered = depositOwed <= 0;
  const titleClass = "text-[1.75rem] leading-tight font-semibold text-balance";
  const body = (
    <>
      <header className={cn("flex items-center gap-4", inDrawer && "pr-12")}>
        <HolderAvatar name={b.holderName} activityId={b.activityId} className="size-14 text-xl sm:size-16 sm:text-2xl" />
        <div className="flex min-w-0 flex-col">
          {inDrawer ? (
            <SheetTitle id={BOOKING_TITLE_ID} tabIndex={-1} className={cn(titleClass, "outline-none")}>
              {b.holderName}
            </SheetTitle>
          ) : (
            <h1 className={titleClass}>{b.holderName}</h1>
          )}
          <p className="text-muted-foreground tabular-nums">{b.holderPhone}</p>
          <WhatsAppLink
            phone={b.holderPhone}
            text={bookingWhatsAppText(b.activityName, formatDayLong(b.date), formatTime(b.startTime))}
            className="mt-2"
          />
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <ActivityPill activityId={b.activityId} name={b.activityName} />
        <BookingStatusBadge status={b.effectiveStatus} />
        {b.promoName && <Badge variant="info">Promo {b.promoName}</Badge>}
      </div>

      {cancelled && (
        <p className="rounded-2xl bg-chrome p-4">
          Reserva cancelada{b.cancelReason ? `: ${b.cancelReason}` : ""}. La seña cobrada no se devuelve.
        </p>
      )}

      <section aria-labelledby="money-title" className="surface flex flex-col gap-4 rounded-3xl p-5">
        <h2 id="money-title" className="sr-only">
          Plata
        </h2>
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-muted-foreground">Total{ofPromo}</dt>
            <dd className="text-xl font-semibold">
              <Money cents={m.totalCents} />
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Pagado{ofPromo}</dt>
            <dd className="text-xl font-semibold">
              <Money cents={m.coveredCents} />
            </dd>
          </div>
        </dl>
        {!cancelled && (
          <div className="border-t border-line pt-4">
            {m.balanceCents > 0 ? (
              <p className="flex flex-col">
                <span className="text-muted-foreground">Falta cobrar{ofPromo}</span>
                <Money cents={m.balanceCents} className="text-5xl leading-tight font-semibold tracking-[-0.02em] text-danger" />
              </p>
            ) : (
              <Owed cents={0} paidLabel="Todo cobrado" className="text-3xl [&_svg]:size-7" />
            )}
            <p className="mt-3 flex items-center gap-2">
              {depositCovered ? (
                <CircleCheck className="size-5 shrink-0 text-ok" aria-hidden />
              ) : (
                <CircleAlert className="size-5 shrink-0 text-warn" aria-hidden />
              )}
              {depositCovered ? (
                <strong className="text-ok">Seña{ofPromo} cubierta</strong>
              ) : (
                <strong className="text-warn">
                  Faltan <Money cents={depositOwed} /> para la seña{ofPromo}
                </strong>
              )}
            </p>
          </div>
        )}
        {m.collectedCents !== m.coveredCents && (
          <p className="text-muted-foreground">
            Cubierto <Money cents={m.coveredCents} /> · Cobrado <Money cents={m.collectedCents} /> (con descuentos)
          </p>
        )}
        {/* Sin cobro en reservas canceladas: el comprobante subido quedaría huérfano. */}
        {!cancelled && m.balanceCents > 0 && <CollectPayment bookingId={b.id} balanceCents={m.balanceCents} accounts={accounts} promoters={promoters} commission={b.commission} />}
      </section>

      <ul className="flex flex-col gap-3">
        <Fact icon={CalendarDays}>
          <span className="first-letter:uppercase">{formatDayLong(b.date)}</span>, <span className="font-semibold tabular-nums">{formatTime(b.startTime)}</span>
        </Fact>
        <Fact icon={Users}>
          <span className="tabular-nums">
            {b.passengers} {b.passengers === 1 ? "persona" : "personas"}
          </span>
          {/* Con promo el precio es del grupo: nunca "N × precio". */}
          {b.promoName ? (
            <span className="text-muted-foreground"> · <Money cents={b.activityCents} /> por la promo</span>
          ) : (
            <span className="text-muted-foreground"> × <Money cents={b.unitPriceCents} /></span>
          )}
          {b.extras.map((e) => (
            <span key={e.extraId} className="block text-muted-foreground">
              {e.fromPromo ? (
                <>
                  {e.name}: incluido en la promo <Money cents={e.unitPriceCents} />
                </>
              ) : (
                <>
                  {e.name}: <span className="tabular-nums">{e.quantity} ×</span> <Money cents={e.unitPriceCents} />
                </>
              )}
            </span>
          ))}
        </Fact>
        {b.holderEmail && (
          <Fact icon={Mail}>
            <span className="break-all">{b.holderEmail}</span>
          </Fact>
        )}
        {b.notes && <Fact icon={StickyNote}>{b.notes}</Fact>}
      </ul>

      {pack && <PackBlock pack={pack} currentId={b.id} />}

      <section aria-labelledby="payments-title" className="flex flex-col gap-4">
        <h2 id="payments-title" className="text-xl font-semibold">
          Pagos
        </h2>
        {b.payments.length === 0 ? (
          <EmptyState>Todavía no se cargó ningún pago de {pack ? "esta promo" : "esta reserva"}.</EmptyState>
        ) : (
          <PaymentList payments={b.payments} activityByBooking={pack ? Object.fromEntries(pack.bookings.map((x) => [x.id, x.activityName])) : undefined} />
        )}
        {/* Se ve también en reservas canceladas: la comisión sigue en pie y se le paga igual al folletero. */}
        <BookingCommission bookingId={b.id} commission={b.commission} promoters={promoters} hasPayments={b.payments.some((p) => p.voidedAt === null)} />
        {!cancelled && m.balanceCents === 0 && b.payments.length > 0 && (
          <p className="text-muted-foreground">Está paga completa. Si hubo un error, anulá el pago que corresponda y cobralo de nuevo.</p>
        )}
      </section>

      <section aria-labelledby="status-title" className="flex flex-col gap-3 border-t border-line pt-6">
        <h2 id="status-title" className="text-xl font-semibold">
          Estado de la reserva
        </h2>
        <BookingActions id={b.id} status={b.effectiveStatus} collectedCents={b.collectedCents} packBookings={pack?.bookings} />
      </section>
    </>
  );

  if (inDrawer) return <BookingDrawer>{body}</BookingDrawer>;
  return (
    <PageContainer className="max-w-2xl gap-5">
      <Link
        href={`/dia/${b.date}?salida=${b.departureId}`}
        className="-ml-2 inline-flex min-h-11 items-center gap-1 self-start rounded-full px-2 font-medium hover:bg-chrome"
      >
        <ChevronLeft className="size-5" aria-hidden />
        Volver a la salida
      </Link>
      {body}
    </PageContainer>
  );
}
