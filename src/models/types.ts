// Vocabulario compartido de la entrega 1. Solo tipos: lo importan modelos, controllers y vistas.
// Plata en centavos enteros, fechas "YYYY-MM-DD", horas "HH:MM", instantes ISO.

export type Role = "admin" | "guide_lead" | "guide";

export type AppUser = {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  mustChangePassword: boolean;
  active: boolean;
  createdAt: string;
};

export type Activity = {
  id: number;
  name: string;
  priceCents: number;
  capacity: number;
  /** 0 = sin tarifa cargada: no se pueden cargar conteos de esa actividad. */
  guideRateCents: number;
  active: boolean;
};

export type Extra = { id: number; name: string; priceCents: number; active: boolean };

export type Season = { id: number; name: string; startsOn: string; endsOn: string };

export type Holiday = { id: number; date: string; name: string; imported: boolean; active: boolean };

export type ScheduleSlot = { id: number; seasonId: number; activityId: number; startTime: string };

export type Account = {
  id: number;
  label: string;
  holderName: string;
  alias: string | null;
  cbu: string | null;
  active: boolean;
};

/** Lo que se guarda. */
export type BookingStatus = "pending" | "confirmed" | "done" | "cancelled" | "no_show";
/** Lo que se muestra: "vencida" es una pendiente con la retención de 48 horas cumplida. */
export type EffectiveBookingStatus = BookingStatus | "expired";
export type PaymentStatus = "unpaid" | "deposit_partial" | "deposit_covered" | "paid";
export type PaymentMethod = "transfer" | "cash" | "card";
export type GuidePaymentMethod = "cash" | "transfer";

/** Una fila de la vista `booking_summaries`. */
export type BookingSummary = {
  id: number;
  departureId: number;
  activityId: number;
  activityName: string;
  date: string;
  startTime: string;
  holderName: string;
  holderPhone: string;
  holderEmail: string | null;
  passengers: number;
  notes: string | null;
  status: BookingStatus;
  effectiveStatus: EffectiveBookingStatus;
  paymentStatus: PaymentStatus;
  totalCents: number;
  coveredCents: number;
  collectedCents: number;
  balanceCents: number;
  depositCents: number;
  createdAt: string;
};

export type BookingExtra = { extraId: number; name: string; quantity: number; unitPriceCents: number };

export type Payment = {
  id: number;
  bookingId: number;
  paidOn: string;
  method: PaymentMethod;
  accountId: number | null;
  accountLabel: string | null;
  coveredCents: number;
  discountPercent: number;
  collectedCents: number;
  hasReceipt: boolean;
  notes: string | null;
  createdAt: string;
  createdByName: string | null;
  voidedAt: string | null;
  voidReason: string | null;
  voidedByName: string | null;
};

export type BookingDetail = BookingSummary & {
  unitPriceCents: number;
  extras: BookingExtra[];
  payments: Payment[];
  cancelledAt: string | null;
  cancelReason: string | null;
};

/** Una reserva dentro de la vista del día. */
export type DayBooking = Pick<
  BookingSummary,
  | "id"
  | "holderName"
  | "holderPhone"
  | "passengers"
  | "effectiveStatus"
  | "paymentStatus"
  | "totalCents"
  | "balanceCents"
> & { extras: string[]; paymentMethods: PaymentMethod[] };

/** Actividad + hora de un día: de la plantilla de la temporada o una salida suelta. */
export type DaySlot = {
  activityId: number;
  activityName: string;
  startTime: string;
  /** null mientras nadie reservó: la salida se crea con la primera reserva. */
  departureId: number | null;
  capacity: number;
  occupied: number;
  /** Lo que falta cobrar de las reservas vigentes de la salida, sumado por la base. */
  owedCents: number;
  bookings: DayBooking[];
};

export type DaySchedule = {
  date: string;
  /** Personas y salidas que ocupan cupo en el día (incluye "no se presentó"), sumadas por la base. */
  occupied: number;
  departures: number;
  /** Personas por horario (solo los horarios con reservas vigentes). */
  times: { startTime: string; occupied: number }[];
  slots: DaySlot[];
};

export type CalendarDay = {
  date: string;
  /** Reservas vigentes y personas del día, sumadas por la base. */
  bookings: number;
  occupied: number;
  activities: { activityId: number; activityName: string; occupied: number; bookings: number }[];
};

export type Guide = {
  id: number;
  fullName: string;
  phone: string;
  userId: string | null;
  active: boolean;
};

export type GuideCount = {
  id: number;
  guideId: number;
  workDate: string;
  activityId: number;
  activityName: string;
  runs: number;
  unitRateCents: number;
  /** runs × tarifa, calculado por la base. */
  subtotalCents: number;
  /** null = pendiente (se puede corregir o quitar); con valor = cerrado por ese pago. */
  guidePaymentId: number | null;
};

/** Una actividad de un guía en un día: pagadas y pendientes sumadas (`guide_day_totals`). */
export type GuideDayLine = {
  activityId: number;
  activityName: string;
  /** Total del día, pagadas incluidas. */
  runs: number;
  paidRuns: number;
  subtotalCents: number;
  /** Lo que falta pagar de esta actividad en el día. */
  pendingCents: number;
  /** Tarifa congelada del renglón pendiente más viejo; null si no hay pendiente. */
  pendingRateCents: number | null;
};

/** La tarjeta de un guía en el conteo del día. Sin bajadas: `runs` 0, `subtotalCents` 0, `lines` vacío. */
export type GuideDay = {
  guideId: number;
  fullName: string;
  active: boolean;
  runs: number;
  subtotalCents: number;
  lines: GuideDayLine[];
};

export type GuidePayment = {
  id: number;
  guideId: number;
  periodTo: string;
  paidOn: string;
  method: GuidePaymentMethod;
  amountCents: number;
  notes: string | null;
  createdAt: string;
  voidedAt: string | null;
  voidReason: string | null;
};

export type GuidePaymentRow = GuidePayment & { createdByName: string | null; voidedByName: string | null };

/** Lo pendiente de un guía hasta la fecha elegida (`guide_settlement`). */
export type GuideSettlement = {
  guideId: number;
  guideName: string;
  active: boolean;
  pendingCents: number;
  runsByActivity: { activityId: number; activityName: string; runs: number; subtotalCents: number }[];
  counts: GuideCount[];
  lastPaidOn: string | null;
};

export type FieldErrors = Partial<Record<string, string[]>>;

/** Resultado de toda Server Action. `fieldErrors` se muestra debajo de cada input. */
export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; message: string; fieldErrors?: FieldErrors; code?: string; detail?: unknown };
