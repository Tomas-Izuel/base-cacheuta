import { Badge } from "@/components/ui/badge";
import type { EffectiveBookingStatus } from "@/models/types";

// Una sola tabla de cómo se nombra y se colorea cada estado, para todo el panel.

type Tone = "ok" | "warn" | "danger" | "info" | "muted";

const BOOKING: Record<EffectiveBookingStatus, { label: string; tone: Tone }> = {
  pending: { label: "Por verificar", tone: "warn" },
  expired: { label: "Vencida", tone: "danger" },
  confirmed: { label: "Confirmada", tone: "info" },
  done: { label: "Realizada", tone: "ok" },
  cancelled: { label: "Cancelada", tone: "muted" },
  no_show: { label: "No se presentó", tone: "muted" },
};

export function BookingStatusBadge({ status }: { status: EffectiveBookingStatus }) {
  const s = BOOKING[status];
  return <Badge variant={s.tone}>{s.label}</Badge>;
}
