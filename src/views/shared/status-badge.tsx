import { Badge } from "@/components/ui/badge";
import type { EffectiveBookingStatus, PaymentStatus } from "@/models/types";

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

const PAYMENT: Record<PaymentStatus, { label: string; tone: Tone }> = {
  unpaid: { label: "Sin seña", tone: "danger" },
  deposit_partial: { label: "Pago parcial", tone: "warn" },
  deposit_covered: { label: "Señó", tone: "info" },
  paid: { label: "Pagó todo", tone: "ok" },
};

export function BookingStatusBadge({ status }: { status: EffectiveBookingStatus }) {
  const s = BOOKING[status];
  return <Badge variant={s.tone}>{s.label}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const s = PAYMENT[status];
  return <Badge variant={s.tone}>{s.label}</Badge>;
}
