// Reservas. Lectura con la sesión (RLS admin); toda escritura pasa por las RPC, que fijan el precio,
// chequean el cupo con candado y validan las transiciones de estado. Los totales y saldos vienen de
// la vista booking_summaries: acá no se suma plata.
import "server-only";
import { formatTime } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { PlainBookingData, PromoBookingData } from "./bookings.schema";
import type { BookingDetail, BookingExtra, BookingPack, BookingStatus, Payment, PaymentMethod } from "./types";

// Una reserva tiene un puñado de adicionales y de pagos; el tope evita el truncado silencioso de PostgREST.
const CHILD_LIMIT = 200;

const SUMMARY_COLUMNS =
  "id, departure_id, activity_id, activity_name, date, start_time, holder_name, holder_phone, holder_email, passengers, unit_price_cents, notes, status, effective_status, payment_status, total_cents, covered_cents, collected_cents, balance_cents, deposit_cents, cancelled_at, cancel_reason, created_at, promoter_id, promoter_name, commission_cents, commission_on, commission_settled, promo_name, activity_cents, list_cents";

/** La reserva completa (con adicionales y pagos), o null si no existe. Con promo, también el pack y los pagos de todas sus reservas. */
export async function fetchBooking(id: number): Promise<BookingDetail | null> {
  const supabase = await createClient();
  const [summary, extras, packResult] = await Promise.all([
    supabase.from("booking_summaries").select(SUMMARY_COLUMNS).eq("id", id).maybeSingle(),
    supabase
      .from("booking_extras")
      .select("extra_id, quantity, unit_price_cents, from_promo, extras(name)")
      .eq("booking_id", id)
      .order("extra_id")
      .limit(CHILD_LIMIT),
    // null si la reserva no es de una promo; las sumas del pack las hace la base.
    supabase.rpc("booking_pack", { p_booking_id: id }),
  ]);
  if (summary.error) throw summary.error;
  if (extras.error) throw extras.error;
  if (packResult.error) throw packResult.error;

  const s = summary.data;
  if (!s) return null;
  const pack = packResult.data as unknown as BookingPack | null;

  // Los pagos de un pack se reparten en un pago por reserva: la pantalla los ve todos juntos.
  const payments = await supabase
    .from("payments")
    .select(
      "id, booking_id, paid_on, method, account_id, covered_cents, discount_cents, collected_cents, receipt_path, notes, created_at, voided_at, void_reason, accounts(label), created_by_user:app_users!payments_created_by_fkey(full_name), voided_by_user:app_users!payments_voided_by_fkey(full_name)",
    )
    .in("booking_id", pack ? pack.bookings.map((b) => b.id) : [id])
    .order("created_at")
    .order("id")
    .limit(CHILD_LIMIT);
  if (payments.error) throw payments.error;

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
    promoName: s.promo_name,
    activityCents: s.activity_cents!,
    listCents: s.list_cents,
    pack,
    // Folletero y monto van juntos (CHECK de la base); la fecha es null hasta que la comisión se debe, con el primer pago.
    commission:
      s.promoter_id === null
        ? null
        : {
            promoterId: s.promoter_id,
            promoterName: s.promoter_name!,
            cents: s.commission_cents!,
            on: s.commission_on,
            settled: s.commission_settled!,
          },
    extras: extras.data.map(
      (e): BookingExtra => ({
        extraId: e.extra_id,
        name: e.extras.name,
        quantity: e.quantity,
        unitPriceCents: e.unit_price_cents,
        fromPromo: e.from_promo,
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
export async function insertBooking(v: PlainBookingData, force: boolean): Promise<number> {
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
    // Los tipos generados no marcan el argumento opcional como nulo; la base acepta null (sin folletero).
    p_promoter_id: v.promoterId as number,
  });
  if (error) throw error;
  return data;
}

/** Alta con promo: una reserva por actividad, enlazadas en un pack. Devuelve el id de la principal; el reparto del precio lo hace la base. */
export async function insertPromoBooking(v: PromoBookingData, force: boolean): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_promo_booking", {
    p_promo_id: v.promoId,
    p_date: v.date,
    p_times: v.times.map((t) => ({ activity_id: t.activityId, start_time: t.startTime })),
    p_holder_name: v.holderName,
    p_holder_phone: v.holderPhone,
    // Los tipos generados no admiten null en los argumentos; la función los acepta (mail y notas son opcionales).
    p_holder_email: v.holderEmail as string,
    p_passengers: v.passengers,
    p_extras: v.extras.map((e) => ({ extra_id: e.extraId, quantity: e.quantity })),
    p_notes: v.notes as string,
    p_force: force,
    // Los tipos generados no marcan el argumento opcional como nulo; la base acepta null (sin folletero).
    p_promoter_id: v.promoterId as number,
  });
  if (error) throw error;
  return data;
}

/** Cancela todas las reservas vigentes del pack de `id` (por verificar o confirmadas). */
export async function cancelPack(id: number, reason: string | null): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_pack", { p_booking_id: id, p_reason: reason as string });
  if (error) throw error;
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
