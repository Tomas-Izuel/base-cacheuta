import Link from "next/link";
import { ChevronLeft, Plus, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { formatDayLong } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { PAYMENT_METHOD_LABELS } from "@/models/payments.schema";
import type { DayBooking, DaySlot } from "@/models/types";
import { ActivityTag } from "@/views/shared/activity-pill";
import { EmptyState } from "@/views/shared/empty-state";
import { HolderAvatar } from "@/views/shared/holder-avatars";
import { Money } from "@/views/shared/money";
import { Owed } from "@/views/shared/owed";
import { BookingStatusBadge } from "@/views/shared/status-badge";
import { bookingWhatsAppText, WhatsAppLink } from "@/views/shared/whatsapp-link";
import { isLive, newBookingHref } from "./departure-card";
import { PanelFrame } from "./panel-frame";

/**
 * Las reservas de una salida como una conversación de WhatsApp: iniciales, nombre, personas y, a la derecha,
 * lo que debe. Escritorio: columna al costado. Celular: pantalla completa. La salida elegida viene en la URL
 * (`?salida=<id>`), que no lleva ningún dato personal.
 */
export function DeparturePanel({ slot: s, date, time }: { slot: DaySlot; date: string; time: string }) {
  const over = s.occupied - s.capacity;
  return (
    <PanelFrame closeHref={`/dia/${date}`}>
      <header className="sticky top-0 z-10 flex flex-col gap-3 border-b border-line bg-white px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-4">
        <Link
          href={`/dia/${date}`}
          scroll={false}
          className="-ml-2 flex h-11 w-fit items-center gap-1.5 rounded-full px-3 font-medium hover:bg-chrome lg:ml-auto lg:-mr-2"
        >
          <ChevronLeft className="size-5 lg:hidden" aria-hidden />
          <X className="hidden size-5 lg:block" aria-hidden />
          <span className="lg:hidden">Volver al día</span>
          <span className="hidden lg:inline">Cerrar</span>
        </Link>
        <div className="flex flex-col gap-1.5">
          <ActivityTag activityId={s.activityId} name={s.activityName} />
          <h2 id="panel-title" className="text-2xl leading-tight font-semibold tracking-[-0.01em] tabular-nums">
            {s.occupied} de {s.capacity} personas
          </h2>
          <p className="text-muted-foreground first-letter:uppercase">
            {formatDayLong(date)}, {time}
          </p>
          {over > 0 && <Badge variant="danger" className="w-fit">Excedido por {over}</Badge>}
        </div>
        <p className="text-lg">
          {s.owedCents > 0 ? (
            <>
              <span className="text-muted-foreground">Falta cobrar </span>
              <Money cents={s.owedCents} className="font-semibold text-danger" />
            </>
          ) : (
            <Owed cents={0} paidLabel="Todo cobrado" />
          )}
        </p>
        <Link href={newBookingHref(date, time, s)} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "w-full")}>
          <Plus aria-hidden />
          Agregar reserva
        </Link>
      </header>

      {s.bookings.length === 0 ? (
        <div className="p-4">
          <EmptyState>Esta salida todavía no tiene reservas. Tocá “Agregar reserva” para cargar la primera.</EmptyState>
        </div>
      ) : (
        <ul className="divide-y divide-line pb-[env(safe-area-inset-bottom)]">
          {/* Las que ya no cuentan van al final y en gris. sort es estable: el resto del orden se mantiene. */}
          {[...s.bookings].sort((a, b) => Number(isLive(b)) - Number(isLive(a))).map((b) => (
            <BookingRow key={b.id} booking={b} activityId={s.activityId} whatsAppText={bookingWhatsAppText(s.activityName, formatDayLong(date), time)} />
          ))}
        </ul>
      )}
    </PanelFrame>
  );
}

function BookingRow({ booking: b, activityId, whatsAppText }: { booking: DayBooking; activityId: number; whatsAppText: string }) {
  const live = isLive(b);
  const methods = b.paymentMethods.map((m) => PAYMENT_METHOD_LABELS[m]).join(", ");
  const detail = [
    `${b.passengers} ${b.passengers === 1 ? "persona" : "personas"}${b.extras.length > 0 ? ` + ${b.extras.join(", ")}` : ""}`,
    methods,
  ].filter(Boolean);
  return (
    // El nombre es un enlace estirado a toda la fila; el WhatsApp queda por encima para poder tocarlo aparte.
    <li className="relative flex items-start gap-3 px-4 py-3 transition-colors hover:bg-chrome">
      <HolderAvatar name={b.holderName} activityId={activityId} muted={!live} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p className={cn("flex min-w-0 items-center gap-2 text-[1.0625rem] font-semibold", !live && "text-muted-foreground")}>
            <Link href={`/reservas/${b.id}`} className="truncate after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-3 focus-visible:after:ring-ink">
              {b.holderName}
            </Link>
            {b.promoName && (
              <Badge variant="info" className="shrink-0">
                Promo<span className="sr-only"> {b.promoName}</span>
              </Badge>
            )}
          </p>
          {live && <Owed cents={b.balanceCents} className="shrink-0 text-[1.0625rem]" />}
        </div>
        <div className="flex items-center justify-between gap-3">
          <WhatsAppLink
            phone={b.holderPhone}
            text={whatsAppText}
            className="relative z-10 my-1"
          />
          {b.effectiveStatus !== "confirmed" && <BookingStatusBadge status={b.effectiveStatus} />}
        </div>
        <p className="text-muted-foreground">{detail.join(" · ")}</p>
      </div>
    </li>
  );
}
