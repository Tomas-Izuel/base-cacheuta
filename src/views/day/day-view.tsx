import Link from "next/link";
import { AlertTriangle, ArrowRight, ChevronLeft, ChevronRight, Phone, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { addDays, formatDayLong } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Money } from "@/views/shared/money";
import type { EffectiveBookingStatus, PaymentStatus } from "@/models/types";
import { BookingStatusBadge, PaymentStatusBadge } from "@/views/shared/status-badge";

export type DayBooking = {
  id: number;
  holderName: string;
  holderPhone: string;
  passengers: number;
  extras: string[];
  status: EffectiveBookingStatus;
  paymentStatus: PaymentStatus;
  balanceCents: number;
};

export type DayDeparture = {
  activityId: number;
  activityName: string;
  capacity: number;
  occupied: number;
  bookings: DayBooking[];
};

export type DaySlot = { time: string; departures: DayDeparture[] };

export type DayAttention = { id: string; title: string; detail: string; href: string };

export type DayViewData = {
  date: string;
  today: string;
  slots: DaySlot[];
  totals: { departures: number; passengers: number; toCollectCents: number; toReview: number };
  attention: DayAttention[];
};

// Color estable por actividad (por id). Familia aparte de los tonos de estado (azul, ámbar,
// verde, rojo), para que el color diga "actividad" y nunca se confunda con un estado. Todos AA.
const ACTIVITY_TONES = [
  { fg: "#0e6b66", bg: "#dcf2ef" },
  { fg: "#3f4ba8", bg: "#e7e9fa" },
  { fg: "#6b3fa0", bg: "#efe8f8" },
  { fg: "#5c4a3d", bg: "#ece6e0" },
  { fg: "#5b6611", bg: "#eef1d6" },
  { fg: "#3e5566", bg: "#e6ecf0" },
];
const toneFor = (activityId: number) => ACTIVITY_TONES[(activityId - 1) % ACTIVITY_TONES.length];

const bandButton =
  "inline-flex h-11 items-center gap-1.5 rounded-xl px-3.5 font-medium text-white ring-1 ring-white/35 transition-colors hover:bg-black/15 focus-visible:outline-white aria-[current=date]:bg-white aria-[current=date]:text-brand-plum aria-[current=date]:ring-white";

export function DayView({ data, sample = false }: { data: DayViewData; sample?: boolean }) {
  const isToday = data.date === data.today;
  const dayLabel = formatDayLong(data.date);

  return (
    <div className="px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
      <section
        aria-labelledby="day-title"
        className="relative overflow-hidden rounded-[1.5rem_4.5rem_1.5rem_1.5rem] text-white shadow-[0_18px_40px_-24px_rgb(118_22_78/0.7)]"
        style={{ background: "var(--brand-band)" }}
      >
        <div className="relative flex flex-col gap-6 p-5 sm:p-7 lg:p-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 id="day-title" className="font-display text-[2rem] leading-tight first-letter:uppercase sm:text-[2.5rem]">
                {dayLabel}
              </h1>
              <nav aria-label="Cambiar de día" className="mt-4 flex flex-wrap gap-2">
                <Link href={`/dia/${addDays(data.date, -1)}`} className={bandButton}>
                  <ChevronLeft className="size-5" aria-hidden />
                  Anterior
                </Link>
                <Link
                  href={`/dia/${data.today}`}
                  aria-current={isToday ? "date" : undefined}
                  className={bandButton}
                >
                  Hoy
                </Link>
                <Link href={`/dia/${addDays(data.date, 1)}`} className={bandButton}>
                  Siguiente
                  <ChevronRight className="size-5" aria-hidden />
                </Link>
              </nav>
            </div>
            <Link
              href={`/reservas/nueva?fecha=${data.date}`}
              className="inline-flex h-12 items-center justify-center gap-2 self-start rounded-xl bg-white px-5 text-[1.0625rem] font-semibold text-brand-plum shadow-[0_6px_16px_-8px_rgb(42_26_34/0.6)] transition-transform hover:-translate-y-px focus-visible:outline-white md:self-auto"
            >
              <Plus className="size-5" aria-hidden />
              Nueva reserva
            </Link>
          </div>

          <dl className="grid grid-cols-3 gap-3 lg:grid-cols-4">
            <BandFigure label="Salidas" value={String(data.totals.departures)} />
            <BandFigure label="Pasajeros" value={String(data.totals.passengers)} />
            <BandFigure label="Para revisar" value={String(data.totals.toReview)} />
            <BandFigure
              label="Falta cobrar"
              value={<Money cents={data.totals.toCollectCents} />}
              className="col-span-3 lg:col-span-1"
            />
          </dl>
        </div>
      </section>
      {sample && (
        <p className="mt-3 px-1 text-muted-foreground">
          Datos de ejemplo: esta pantalla todavía no está conectada a las reservas reales.
        </p>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_21rem] xl:items-start">
        <Attention items={data.attention} className="xl:sticky xl:top-6 xl:order-2" />

        <div className="flex flex-col gap-8 xl:order-1">
          {data.slots.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-input/50 bg-card p-8 text-center text-lg text-muted-foreground">
              No hay salidas este día. Para crear una, tocá <strong className="text-foreground">Nueva reserva</strong>.
            </p>
          ) : (
            data.slots.map((slot) => <SlotRow key={slot.time} slot={slot} date={data.date} />)
          )}
        </div>
      </div>
    </div>
  );
}

function BandFigure({ label, value, className }: { label: string; value: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col justify-between rounded-2xl bg-[rgb(42_10_28/0.22)] px-4 py-3 ring-1 ring-white/20", className)}>
      <dt className="text-[1rem] leading-snug text-white/90">{label}</dt>
      <dd className="mt-0.5 text-[1.75rem] font-semibold leading-tight tabular-nums">{value}</dd>
    </div>
  );
}

function SlotRow({ slot, date }: { slot: DaySlot; date: string }) {
  const passengers = slot.departures.reduce((n, d) => n + d.occupied, 0);
  return (
    <section aria-labelledby={`slot-${slot.time}`} className="grid gap-3 md:grid-cols-[7rem_minmax(0,1fr)] md:gap-5">
      <header className="flex items-baseline gap-3 md:flex-col md:gap-1 md:pt-3">
        <h2 id={`slot-${slot.time}`} className="font-display text-[2rem] leading-none text-brand-plum tabular-nums">
          {slot.time}
        </h2>
        <p className="text-muted-foreground">
          {passengers} {passengers === 1 ? "persona" : "personas"}
        </p>
      </header>
      <div className="grid gap-4 2xl:grid-cols-2">
        {slot.departures.map((d) => (
          <DepartureCard key={d.activityId} departure={d} date={date} time={slot.time} />
        ))}
      </div>
    </section>
  );
}

function DepartureCard({ departure: d, date, time }: { departure: DayDeparture; date: string; time: string }) {
  const tone = toneFor(d.activityId);
  const over = d.occupied - d.capacity;
  const fill = Math.min(100, Math.round((d.occupied / d.capacity) * 100));

  return (
    <article className="flex flex-col rounded-2xl border border-border bg-card shadow-[0_8px_24px_-18px_rgb(42_26_34/0.35)]">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 pt-4">
        <h3
          className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[1.0625rem] font-semibold"
          style={{ color: tone.fg, background: tone.bg }}
        >
          <span className="size-2.5 rounded-full" style={{ background: tone.fg }} aria-hidden />
          {d.activityName}
        </h3>
        <p className={cn("font-medium tabular-nums", over > 0 ? "text-danger" : "text-foreground")}>
          {d.occupied} de {d.capacity} lugares
          {over > 0 && <span className="ml-1.5">· excedido por {over}</span>}
        </p>
      </header>
      <div className="mx-5 mt-3 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div
          className="h-full rounded-full"
          style={{ width: `${fill}%`, background: over > 0 ? "var(--danger)" : tone.fg }}
        />
      </div>

      {d.bookings.length === 0 ? (
        <p className="px-5 py-5 text-muted-foreground">Sin reservas todavía.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {d.bookings.map((b) => (
            <BookingRow key={b.id} booking={b} />
          ))}
        </ul>
      )}

      <footer className="mt-auto border-t border-border px-3 py-2">
        <Link
          href={`/reservas/nueva?fecha=${date}&hora=${time}&actividad=${d.activityId}`}
          className={cn(buttonVariants({ variant: "ghost" }), "w-full justify-start text-primary hover:text-primary")}
        >
          <Plus aria-hidden />
          Agregar reserva a esta salida
        </Link>
      </footer>
    </article>
  );
}

function BookingRow({ booking: b }: { booking: DayBooking }) {
  const showStatus = b.status !== "confirmed";
  return (
    <li>
      <Link
        href={`/reservas/${b.id}`}
        className="grid gap-x-4 gap-y-1.5 px-5 py-3.5 transition-colors hover:bg-[#fbf7f6] sm:grid-cols-[minmax(0,1fr)_auto]"
      >
        <p className="text-[1.0625rem] font-semibold">{b.holderName}</p>
        <p className="text-[1.0625rem] sm:text-right">
          {b.balanceCents > 0 ? (
            <>
              <span className="text-muted-foreground">Debe </span>
              <Money cents={b.balanceCents} className="font-semibold text-danger" />
            </>
          ) : (
            <span className="font-semibold text-ok">Pagado</span>
          )}
        </p>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
          <span className="font-medium text-foreground">
            {b.passengers} {b.passengers === 1 ? "persona" : "personas"}
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <Phone className="size-4" aria-hidden />
            {b.holderPhone}
          </span>
          {b.extras.length > 0 && <span>+ {b.extras.join(", ")}</span>}
        </p>
        {(showStatus || b.balanceCents > 0) && (
          <p className="flex flex-wrap gap-1.5 sm:justify-end">
            {showStatus && <BookingStatusBadge status={b.status} />}
            {b.balanceCents > 0 && <PaymentStatusBadge status={b.paymentStatus} />}
          </p>
        )}
      </Link>
    </li>
  );
}

function Attention({ items, className }: { items: DayAttention[]; className?: string }) {
  return (
    <aside aria-labelledby="attention-title" className={cn("rounded-2xl border border-border bg-card", className)}>
      <h2 id="attention-title" className="px-5 pt-5 text-xl font-semibold">
        Para resolver
      </h2>
      {items.length === 0 ? (
        <p className="px-5 pb-5 pt-2 text-muted-foreground">Nada pendiente para este día.</p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="px-5 py-4">
              <p className="flex items-start gap-2 font-semibold text-warn">
                <AlertTriangle className="mt-0.5 size-5 shrink-0" aria-hidden />
                {item.title}
              </p>
              <p className="mt-1 pl-7">{item.detail}</p>
              <Link href={item.href} className={cn(buttonVariants({ variant: "outline" }), "ml-7 mt-3")}>
                Revisar
                <ArrowRight aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
