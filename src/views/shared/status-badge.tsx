import { Badge } from "@/components/ui/badge";

// Una sola tabla de cómo se nombra y se colorea cada estado, para todo el panel.
export type BookingStatus = "pending" | "expired" | "confirmed" | "done" | "cancelled" | "no_show";
export type PaymentStatus = "paid" | "deposit" | "partial" | "unpaid";

type Tone = "ok" | "warn" | "danger" | "info" | "muted";

const BOOKING: Record<BookingStatus, { label: string; tone: Tone }> = {
  pending: { label: "Por verificar", tone: "warn" },
  expired: { label: "Vencida", tone: "danger" },
  confirmed: { label: "Confirmada", tone: "info" },
  done: { label: "Realizada", tone: "ok" },
  cancelled: { label: "Cancelada", tone: "muted" },
  no_show: { label: "No se presentó", tone: "muted" },
};

const PAYMENT: Record<PaymentStatus, { label: string; tone: Tone }> = {
  paid: { label: "Pagó todo", tone: "ok" },
  deposit: { label: "Señó", tone: "info" },
  partial: { label: "Pago parcial", tone: "warn" },
  unpaid: { label: "Sin seña", tone: "danger" },
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const s = BOOKING[status];
  return <Badge variant={s.tone}>{s.label}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const s = PAYMENT[status];
  return <Badge variant={s.tone}>{s.label}</Badge>;
}
