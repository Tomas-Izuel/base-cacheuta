import Link from "next/link";
import { ChevronRight, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { DayBooking, DaySlot } from "@/models/types";
import { ActivityIcon, ActivityTag, activityTone } from "@/views/shared/activity-pill";
import { AvatarStack } from "@/views/shared/holder-avatars";
import { Owed } from "@/views/shared/owed";

export const newBookingHref = (date: string, time: string, s: DaySlot) =>
  `/reservas/nueva?fecha=${date}&hora=${time}&actividad=${s.activityId}`;

// Las reservas vigentes: ocupan lugar y deben plata. Cancelada, vencida y "no se presentó" quedan afuera de la lista;
// "no se presentó" igual ocupa cupo (private.booking_occupies), así que entra en la cuenta de reservas de la tarjeta.
const LIVE = new Set(["pending", "confirmed", "done"]);
export const isLive = (b: DayBooking) => LIVE.has(b.effectiveStatus);

/**
 * Una salida con reservas vigentes: evento de agenda con el pastel de su actividad. Tocarla abre sus reservas al costado.
 * Sin reservas vigentes no es un evento: es una fila gris de una línea con "+ Agregar".
 */
export function DepartureCard({
  slot: s,
  date,
  time,
  selected,
  past,
}: {
  slot: DaySlot;
  date: string;
  time: string;
  selected: boolean;
  /** Ya salió: el pastel se aclara pero la tinta no, para que se siga leyendo. */
  past: boolean;
}) {
  const tone = activityTone(s.activityId);
  const over = s.occupied - s.capacity;
  const live = s.bookings.filter((b) => isLive(b) || b.effectiveStatus === "no_show").length;

  if (s.departureId === null || s.occupied === 0) {
    return (
      // Una fila baja de punta a punta: la actividad vacía no puede competir con las que salen. Si hay reservas
      // canceladas o vencidas, el enlace baja a una segunda línea (siguen existiendo: la seña queda y un pago se puede anular).
      <div className="@container flex min-h-12 flex-wrap items-center justify-between gap-x-3 rounded-[16px] border border-dashed border-input/50 bg-chrome px-3 py-0.5 text-muted-foreground">
        <p className="flex min-w-0 flex-1 items-center gap-1.5 font-medium">
          <ActivityIcon name={s.activityName} className="size-4 shrink-0" />
          <span className="truncate">{s.activityName}</span>
        </p>
        <Link
          href={newBookingHref(date, time, s)}
          aria-label={`Agregar reserva a ${s.activityName} de las ${time}`}
          className="-mr-1 inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg px-2 font-semibold text-foreground hover:bg-white"
        >
          <Plus className="size-4" aria-hidden />
          {/* Con el panel abierto la columna es angosta: queda el "+" (el enlace ya tiene su nombre) y el nombre de la actividad entra entero. */}
          <span className="@max-[15rem]:sr-only">Agregar</span>
        </Link>
        {s.departureId !== null && s.bookings.length > 0 && (
          <Link
            href={`/dia/${date}?salida=${s.departureId}`}
            scroll={false}
            aria-current={selected ? "true" : undefined}
            className="-ml-1 mb-0.5 inline-flex min-h-11 basis-full items-center rounded-lg px-1 underline underline-offset-4 hover:bg-white aria-[current=true]:bg-white"
          >
            Ver {s.bookings.length === 1 ? "la reserva" : `las ${s.bookings.length} reservas`}
          </Link>
        )}
      </div>
    );
  }

  return (
    <Link
      href={`/dia/${date}?salida=${s.departureId}`}
      scroll={false}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "group @container flex flex-col rounded-[16px] bg-(--tint) transition-shadow hover:shadow-[0_6px_18px_-8px_rgb(31_35_40/0.3)]",
        selected && "ring-2 ring-ink ring-offset-2",
      )}
      style={{ "--tint": past ? `color-mix(in srgb, ${tone.bg} 45%, white)` : tone.bg } as React.CSSProperties}
    >
      <div className="flex flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <ActivityTag activityId={s.activityId} name={s.activityName} />
          <span aria-hidden className="flex size-8 shrink-0 items-center @max-[13rem]:hidden justify-center rounded-full bg-white/70 group-hover:bg-white">
            <ChevronRight className="size-4" />
          </span>
        </div>
        <p className="mt-1 text-xl leading-snug font-semibold tabular-nums">
          <span className="whitespace-nowrap">
            {s.occupied} de {s.capacity}
          </span>{" "}
          <span className="text-base font-normal text-foreground/70">personas</span>
        </p>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Owed cents={s.owedCents} paidLabel="Todo cobrado" />
          {over > 0 && <Badge variant="danger">Excedido por {over}</Badge>}
        </p>
      </div>
      <div className="mx-4 border-t border-ink/10" />
      <div className="flex items-center justify-between gap-2 p-4 pt-3">
        <span className="flex items-center gap-2 whitespace-nowrap text-foreground/80">
          {live} {live === 1 ? "reserva" : "reservas"}
          {s.bookings.some((b) => isLive(b) && b.promoName) && <Badge variant="info">Promo</Badge>}
        </span>
        <AvatarStack names={s.bookings.filter(isLive).map((b) => b.holderName)} activityId={s.activityId} />
      </div>
    </Link>
  );
}
