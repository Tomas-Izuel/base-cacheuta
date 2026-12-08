// Reservas. Lectura con la sesión (RLS admin); toda escritura pasa por las RPC, que fijan el precio,
// chequean el cupo con candado y validan las transiciones de estado. Los totales y saldos vienen de
// la vista booking_summaries: acá no se suma plata.
import "server-only";
import { formatTime } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { z } from "zod";
import type { bookingSchema } from "./bookings.schema";
import type { BookingDetail, BookingExtra, BookingStatus, Payment, PaymentMethod } from "./types";

// Una reserva tiene un puñado de adicionales y de pagos; el tope evita el truncado silencioso de PostgREST.
const CHILD_LIMIT = 200;

const SUMMARY_COLUMNS =
  "id, departure_id, activity_id, activity_name, date, start_time, holder_name, holder_phone, holder_email, passengers, unit_price_cents, notes, status, effective_status, payment_status, total_cents, covered_cents, collected_cents, balance_cents, deposit_cents, cancelled_at, cancel_reason, created_at, promoter_id, promoter_name, commission_cents, commission_on, commission_settled";

/** La reserva completa (con adicionales y pagos), o null si no existe. */
export async function fetchBooking(id: number): Promise<BookingDetail | null> {
  const supabase = await createClient();
  const [summary, extras, payments] = await Promise.all([
    supabase.from("booking_summaries").select(SUMMARY_COLUMNS).eq("id", id).maybeSingle(),
    supabase
      .from("booking_extras")
      .select("extra_id, quantity, unit_price_cents, extras(name)")
      .eq("booking_id", id)
      .order("extra_id")
      .limit(CHILD_LIMIT),
    supabase
      .from("payments")
      .select(
        "id, booking_id, paid_on, method, account_id, covered_cents, discount_cents, collected_cents, receipt_path, notes, created_at, voided_at, void_reason, accounts(label), created_by_user:app_users!payments_created_by_fkey(full_name), voided_by_user:app_users!payments_voided_by_fkey(full_name)",
      )
      .eq("booking_id", id)
      .order("created_at")
      .order("id")
      .limit(CHILD_LIMIT),
  ]);
  if (summary.error) throw summary.error;
  if (extras.error) throw extras.error;
  if (payments.error) throw payments.error;

  const s = summary.data;
  if (!s) return null;

  // Las columnas de la vista salen como nullable en los tipos generados, pero ninguna lo es.
  return {
    id: s.id,
    departureId: s.departure_id,
    activityId: s.activity_id,
    activityName: s.activity_name,
    date: s.date,
    startTime: formatTime(s.start_time),
    holderName: s.holder_name,
    holderPhone: s.holder_phone,
    holderEmail: s.holder_email,
    passengers: s.passengers,
    notes: s.notes,
    status: s.status as BookingStatus,
    effectiveStatus: s.effective_status as BookingDetail["effectiveStatus"],
    paymentStatus: s.payment_status as BookingDetail["paymentStatus"],
    totalCents: s.total_cents!,
    coveredCents: s.covered_cents!,
    collectedCents: s.collected_cents!,
    balanceCents: s.balance_cents!,
    depositCents: s.deposit_cents!,
    createdAt: s.created_at,
    unitPriceCents: s.unit_price_cents,
    cancelledAt: s.cancelled_at,
    cancelReason: s.cancel_reason,
    // Las cuatro columnas de la comisión son todas null o todas con valor (CHECK de la base).
    commission:
      s.promoter_id === null
        ? null
        : {
            promoterId: s.promoter_id,
            promoterName: s.promoter_name!,
            cents: s.commission_cents!,
            on: s.commission_on!,
            settled: s.commission_settled!,
          },
    extras: extras.data.map(
      (e): BookingExtra => ({
        extraId: e.extra_id,
        name: e.extras.name,
        quantity: e.quantity,
        unitPriceCents: e.unit_price_cents,
      }),
    ),
    payments: payments.data.map(
      (p): Payment => ({
        id: p.id,
        bookingId: p.booking_id,
        paidOn: p.paid_on,
        method: p.method as PaymentMethod,
        accountId: p.account_id,
        accountLabel: p.accounts?.label ?? null,
        coveredCents: p.covered_cents,
        discountCents: p.discount_cents,
        collectedCents: p.collected_cents!,
        hasReceipt: p.receipt_path !== null,
        notes: p.notes,
        createdAt: p.created_at,
        createdByName: p.created_by_user?.full_name ?? null,
        voidedAt: p.voided_at,
        voidedByName: p.voided_by_user?.full_name ?? null,
        voidReason: p.void_reason,
      }),
    ),
  };
}

/** Devuelve el id de la reserva. Con `force` la base no corta por cupo. Los errores de la RPC suben tal cual. */
export async function insertBooking(v: z.output<typeof bookingSchema>, force: boolean): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_booking", {
    p_activity_id: v.activityId,
    p_date: v.date,
    p_start_time: v.startTime,
    p_holder_name: v.holderName,
    p_holder_phone: v.holderPhone,
    // Los tipos generados no admiten null en los argumentos; la función los acepta (mail y notas son opcionales).
    p_holder_email: v.holderEmail as string,
    p_passengers: v.passengers,
    p_extras: v.extras.map((e) => ({ extra_id: e.extraId, quantity: e.quantity })),
    p_notes: v.notes as string,
    p_force: force,
  });
  if (error) throw error;
  return data;
}

export async function updateBookingStatus(
  id: number,
  status: "confirmed" | "done" | "no_show" | "cancelled",
  reason: string | null,
  force: boolean,
): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_booking_status", {
    p_booking_id: id,
    p_status: status,
    p_reason: reason as string,
    p_force: force,
  });
  if (error) throw error;
}

/** Pone, cambia o quita (`promoterId` null) la comisión de la reserva mientras no esté liquidada. La base calcula el monto. */
export async function updateBookingCommission(id: number, promoterId: number | null): Promise<void> {
  const supabase = await createClient();
  // Los tipos generados no admiten null en el argumento; la función lo acepta (quita la comisión).
  const { error } = await supabase.rpc("set_booking_commission", { p_booking_id: id, p_promoter_id: promoterId as number });
  if (error) throw error;
}
