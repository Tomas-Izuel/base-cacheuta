import Link from "next/link";
import { formatDayLong, formatTime } from "@/lib/dates";
import type { BookingPack } from "@/models/types";
import { ActivityPill } from "@/views/shared/activity-pill";
import { Owed } from "@/views/shared/owed";
import { BookingStatusBadge } from "@/views/shared/status-badge";

/** Las reservas de un pack, una por actividad de la promo: la que se está mirando va marcada y las otras son enlaces. */
export function PackBlock({ pack, currentId }: { pack: BookingPack; currentId: number }) {
  return (
    <section aria-labelledby="pack-title" className="flex flex-col gap-3">
      <h2 id="pack-title" className="text-xl font-semibold">
        Promo {pack.promoName}
      </h2>
      <ul className="surface divide-y divide-line overflow-hidden rounded-2xl">
        {pack.bookings.map((b) => {
          const current = b.id === currentId;
          const cancelled = b.effectiveStatus === "cancelled";
          return (
            <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
              <div className="flex min-w-0 flex-1 basis-56 flex-col gap-1">
                <span className="flex flex-wrap items-center gap-2">
                  <ActivityPill activityId={b.activityId} name={b.activityName} />
                  <BookingStatusBadge status={b.effectiveStatus} />
                </span>
                <span className="text-muted-foreground">
                  <span className="first-letter:uppercase">{formatDayLong(b.date)}</span>, <span className="tabular-nums">{formatTime(b.startTime)}</span>
                </span>
              </div>
              {!cancelled && <Owed cents={b.balanceCents} className="text-[1.0625rem]" />}
              {current ? (
                <span className="inline-flex min-h-11 items-center font-semibold">Esta reserva</span>
              ) : (
                <Link href={`/reservas/${b.id}`} className="inline-flex min-h-11 items-center rounded-lg px-2 font-semibold underline underline-offset-4 hover:bg-chrome">
                  Ver reserva
                  <span className="sr-only"> de {b.activityName}</span>
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
