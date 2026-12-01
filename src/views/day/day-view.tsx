import Link from "next/link";
import { AlertTriangle, ArrowRight, ChevronLeft, ChevronRight, Phone, Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { addDays, formatDayLong, formatTime } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { PAYMENT_METHOD_LABELS } from "@/models/payments.schema";
import type { DayBooking, DaySchedule, DaySlot } from "@/models/types";
import { ActivityPill, activityTone } from "@/views/shared/activity-pill";
import { Money } from "@/views/shared/money";
import { BookingStatusBadge, PaymentStatusBadge } from "@/views/shared/status-badge";

const bandButton =
  "inline-flex h-11 items-center gap-1.5 rounded-xl bg-white/70 px-3.5 font-medium text-foreground ring-1 ring-brand-plum/20 transition-colors hover:bg-white aria-[current=date]:bg-brand-plum aria-[current=date]:text-white aria-[current=date]:ring-brand-plum";

const slotAnchor = (s: DaySlot) => `salida-${s.activityId}-${formatTime(s.startTime)}`;
// Los estados donde la plata todavía importa: en una cancelada o vencida el "Debe" confundiría.
const OWES_MONEY = new Set(["pending", "confirmed", "done"]);

type Attention = { id: string; title: string; detail: string; href: string };

/** Solo lo que los datos del día sostienen: salidas pasadas de cupo y reservas por verificar o vencidas. */
function attentionFor(slots: DaySlot[]): Attention[] {
  const items: Attention[] = [];
  for (const s of slots) {
    const time = formatTime(s.startTime);
    if (s.occupied > s.capacity) {
      items.push({
        id: `over-${slotAnchor(s)}`,
        title: `${s.activityName} de las ${time}: cupo excedido`,
        detail: `Van ${s.occupied} personas y el cupo es ${s.capacity}.`,
        href: `#${slotAnchor(s)}`,
      });
    }
    for (const b of s.bookings) {
      if (b.effectiveStatus !== "pending" && b.effectiveStatus !== "expired") continue;
      items.push({
        id: `booking-${b.id}`,
        title: b.effectiveStatus === "expired" ? "Reserva vencida" : "Reserva por verificar",
        detail: `${b.holderName}, ${s.activityName} de las ${time}.`,
        href: `/reservas/${b.id}`,
      });
    }
  }
  return items;
}

export function DayView({ schedule, today }: { schedule: DaySchedule; today: string }) {
  const { date, slots } = schedule;
  const isToday = date === today;

  // Solo conteos: la plata nunca se suma acá.
  const bookings = slots.flatMap((s) => s.bookings);
  const figures = [
    { label: "Salidas", value: slots.filter((s) => s.occupied > 0).length },
    { label: "Pasajeros", value: slots.reduce((n, s) => n + s.occupied, 0) },
    {
      label: "Para revisar",
      value: bookings.filter((b) => b.effectiveStatus === "pending" || b.effectiveStatus === "expired").length,
    },
    { label: "Con saldo", value: bookings.filter((b) => OWES_MONEY.has(b.effectiveStatus) && b.balanceCents > 0).length },
  ];

  const attention = attentionFor(slots);
  const byTime = new Map<string, DaySlot[]>();
  for (const s of slots) {
    const time = formatTime(s.startTime);
    byTime.set(time, [...(byTime.get(time) ?? []), s]);
  }
  const blocks = [...byTime.entries()].sort(([a], [b]) => a.localeCompare(b));

  return (
    <div className="px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
      <section
        aria-labelledby="day-title"
        className="glass relative overflow-hidden rounded-[1.5rem_4.5rem_1.5rem_1.5rem] [--glass-bg:var(--glass-bg-warm)] [--glass-tint:var(--band-mesh)]"
      >
        <div className="relative flex flex-col gap-6 p-5 sm:p-7 lg:p-8">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 id="day-title" className="font-display text-[2rem] leading-tight text-brand-plum first-letter:uppercase sm:text-[2.5rem]">
                {formatDayLong(date)}
              </h1>
              <nav aria-label="Cambiar de día" className="mt-4 flex flex-wrap gap-2">
                <Link href={`/dia/${addDays(date, -1)}`} className={bandButton}>
                  <ChevronLeft className="size-5" aria-hidden />
                  Anterior
                </Link>
                <Link href={`/dia/${today}`} aria-current={isToday ? "date" : undefined} className={bandButton}>
                  Hoy
                </Link>
                <Link href={`/dia/${addDays(date, 1)}`} className={bandButton}>
                  Siguiente
                  <ChevronRight className="size-5" aria-hidden />
                </Link>
              </nav>
            </div>
            <Link
              href={`/reservas/nueva?fecha=${date}`}
              className={cn(buttonVariants({ size: "lg" }), "self-start text-[1.0625rem] font-semibold md:self-auto")}
            >
              <Plus className="size-5" aria-hidden />
              Nueva reserva
            </Link>
          </div>

          <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {figures.map((f) => (
              <div key={f.label} className="flex flex-col justify-between rounded-2xl bg-white/70 px-4 py-3 ring-1 ring-white">
                <dt className="text-[1rem] leading-snug text-muted-foreground">{f.label}</dt>
                <dd className="mt-0.5 text-[1.75rem] font-semibold leading-tight tabular-nums">{f.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <div className={cn("mt-6 grid gap-6", attention.length > 0 && "xl:grid-cols-[minmax(0,1fr)_21rem] xl:items-start")}>
        {attention.length > 0 && <Attention items={attention} className="xl:sticky xl:top-6 xl:order-2" />}

        <div className="flex flex-col gap-8 xl:order-1">
          {blocks.length === 0 ? (
            <p className="glass-flat rounded-2xl border border-dashed border-input/50 p-8 text-center text-lg text-muted-foreground">
              No hay salidas este día. Para crear una, tocá <strong className="text-foreground">Nueva reserva</strong>.
            </p>
          ) : (
            blocks.map(([time, group]) => <TimeBlock key={time} time={time} slots={group} date={date} />)
          )}
        </div>
      </div>
    </div>
  );
}

function TimeBlock({ time, slots, date }: { time: string; slots: DaySlot[]; date: string }) {
  const passengers = slots.reduce((n, s) => n + s.occupied, 0);
  return (
    <section aria-labelledby={`slot-${time}`} className="grid gap-3 md:grid-cols-[7rem_minmax(0,1fr)] md:gap-5">
      <header className="flex items-baseline gap-3 md:flex-col md:gap-1 md:pt-3">
        <h2 id={`slot-${time}`} className="font-display text-[2rem] leading-none text-brand-plum tabular-nums">
          {time}
        </h2>
        <p className="text-muted-foreground">
          {passengers} {passengers === 1 ? "persona" : "personas"}
        </p>
      </header>
      <div className="grid gap-4 2xl:grid-cols-2">
        {slots.map((s) => (
          <DepartureCard key={s.activityId} slot={s} date={date} time={time} />
        ))}
      </div>
    </section>
  );
}

function DepartureCard({ slot: s, date, time }: { slot: DaySlot; date: string; time: string }) {
  const tone = activityTone(s.activityId);
  const over = s.occupied - s.capacity;
  const fill = s.capacity > 0 ? Math.min(100, Math.round((s.occupied / s.capacity) * 100)) : 100;

  return (
    <article id={slotAnchor(s)} className="glass-flat flex scroll-mt-6 flex-col rounded-2xl">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 pt-4">
        <h3>
          <ActivityPill activityId={s.activityId} name={s.activityName} />
        </h3>
        <p className={cn("font-medium tabular-nums", over > 0 ? "text-danger" : "text-foreground")}>
          {s.occupied} de {s.capacity} lugares
          {over > 0 && <span className="ml-1.5">· excedido por {over}</span>}
        </p>
      </header>
      <div className="mx-5 mt-3 h-2 overflow-hidden rounded-full bg-muted" aria-hidden>
        <div className="h-full rounded-full" style={{ width: `${fill}%`, background: over > 0 ? "var(--danger)" : tone.fg }} />
      </div>

      {s.bookings.length === 0 ? (
        <p className="px-5 py-5 text-muted-foreground">Sin reservas todavía.</p>
      ) : (
        <ul className="mt-3 divide-y divide-border">
          {s.bookings.map((b) => (
            <BookingRow key={b.id} booking={b} />
          ))}
        </ul>
      )}

      <footer className="mt-auto border-t border-border px-3 py-2">
        <Link
          href={`/reservas/nueva?fecha=${date}&hora=${time}&actividad=${s.activityId}`}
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
  const showStatus = b.effectiveStatus !== "confirmed";
  const owesAttention = OWES_MONEY.has(b.effectiveStatus);
  const methods = b.paymentMethods.map((m) => PAYMENT_METHOD_LABELS[m]).join(", ");
  return (
    // El nombre es un enlace estirado a toda la fila; el teléfono queda por encima para poder tocarlo aparte.
    <li className="relative grid gap-x-4 gap-y-1.5 px-5 py-3.5 transition-colors hover:bg-accent/60 sm:grid-cols-[minmax(0,1fr)_auto]">
      <p className="text-[1.0625rem] font-semibold">
        <Link href={`/reservas/${b.id}`} className="after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-3 focus-visible:after:ring-ring/60">
          {b.holderName}
        </Link>
      </p>
      {owesAttention && (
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
      )}
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
        <span className="font-medium text-foreground">
          {b.passengers} {b.passengers === 1 ? "persona" : "personas"}
        </span>
        <a
          href={`tel:${b.holderPhone}`}
          className="relative z-10 -my-2 inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-lg text-foreground underline-offset-4 hover:underline"
        >
          <Phone className="size-4" aria-hidden />
          {b.holderPhone}
        </a>
        {b.extras.length > 0 && <span>+ {b.extras.join(", ")}</span>}
        {methods && <span>{methods}</span>}
      </p>
      {(showStatus || (owesAttention && b.balanceCents > 0)) && (
        <p className="flex flex-wrap gap-1.5 sm:justify-end">
          {showStatus && <BookingStatusBadge status={b.effectiveStatus} />}
          {owesAttention && b.balanceCents > 0 && <PaymentStatusBadge status={b.paymentStatus} />}
        </p>
      )}
    </li>
  );
}

function Attention({ items, className }: { items: Attention[]; className?: string }) {
  return (
    <aside aria-labelledby="attention-title" className={cn("glass rounded-2xl", className)}>
      <h2 id="attention-title" className="px-5 pt-5 text-xl font-semibold">
        Para resolver
      </h2>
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
    </aside>
  );
}
