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

/** Una promo: un pack de actividades y adicionales con un solo precio (total del grupo o por persona). */
export type Promo = {
  id: number;
  name: string;
  pricing: "group" | "person";
  priceCents: number;
  /** Solo con `group`: hasta cuántas personas; null con `person`. */
  maxPassengers: number | null;
  active: boolean;
  activities: { activityId: number; name: string }[];
  extras: { extraId: number; name: string }[];
};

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

/** `fromPromo`: renglón del reparto del precio de la promo (cantidad 1), no un adicional suelto. */
export type BookingExtra = { extraId: number; name: string; quantity: number; unitPriceCents: number; fromPromo: boolean };

/** `booking_pack`: el pack de una reserva con promo. Las sumas no cuentan las canceladas; `bookings` las trae a todas. */
export type BookingPack = {
  promoId: number;
  promoName: string;
  totalCents: number;
  coveredCents: number;
  collectedCents: number;
  balanceCents: number;
  /** Suma de las señas de las reservas vigentes. */
  depositCents: number;
  /** Lo que falta para las señas, sumado reserva por reserva. */
  depositOwedCents: number;
  /** Lo que el pack habría costado a precio de lista. */
  listCents: number;
  bookings: {
    id: number;
    activityId: number;
    activityName: string;
    date: string;
    startTime: string;
    effectiveStatus: EffectiveBookingStatus;
    totalCents: number;
    balanceCents: number;
  }[];
};

export type Payment = {
  id: number;
  bookingId: number;
  paidOn: string;
  method: PaymentMethod;
  accountId: number | null;
  accountLabel: string | null;
  coveredCents: number;
  /** Descuento en pesos; el porcentaje se muestra con `percentText(discountCents, coveredCents)`. */
  discountCents: number;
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
  /** null sin promo. */
  promoName: string | null;
  /** Subtotal de la actividad (sin adicionales): lo calcula la base. */
  activityCents: number;
  /** Lo que habría costado a precio de lista; solo con promo. */
  listCents: number | null;
  /** El pack completo (con sus pagos en `payments`) si la reserva es de una promo; null si no. */
  pack: BookingPack | null;
  /** La comisión de folletero, congelada al marcarla; null si no tiene. `on`: desde cuándo se debe (null hasta el primer pago). `settled`: ya se le pagó. */
  commission: { promoterId: number; promoterName: string; cents: number; on: string | null; settled: boolean } | null;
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
> & { extras: string[]; paymentMethods: PaymentMethod[]; promoName: string | null };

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
  /** Lo que falta cobrar en el día, sumado por la base con la misma regla que cada salida. */
  owedCents: number;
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
  /** Alias o CBU/CVU para transferirle; null en los guías viejos (el formulario lo exige al guardar). */
  payoutAccount: string | null;
  userId: string | null;
  active: boolean;
};

export type CommissionMode = "fixed" | "percent";

/** Persona fija que cobra una comisión por cada reserva que trae. Sin usuario del sistema. */
export type Promoter = {
  id: number;
  fullName: string;
  phone: string;
  payoutAccount: string;
  commissionMode: CommissionMode;
  /** `fixed`: centavos por reserva. `percent`: entero de 1 a 100 sobre el subtotal de la actividad. */
  commissionValue: number;
  active: boolean;
};

/** Bajadas pendientes de un guía en un día: una entrada por actividad, ya sumadas por la base. */
export type GuideSettlementDay = {
  workDate: string;
  subtotalCents: number;
  activities: { activityId: number; activityName: string; runs: number; subtotalCents: number }[];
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
  /** Cuenta a la que se transfirió ese día (copia); null en efectivo y en los pagos viejos. */
  payoutAccount: string | null;
  notes: string | null;
  createdAt: string;
  voidedAt: string | null;
  voidReason: string | null;
};

export type GuidePaymentRow = GuidePayment & { createdByName: string | null; voidedByName: string | null };

/** Pago a un folletero: como el de un guía, con `promoterId`. */
export type PromoterPaymentRow = Omit<GuidePaymentRow, "guideId"> & { promoterId: number };

/** Totales de toda la liquidación hasta la fecha (`guide_settlement_totals`). */
export type GuideSettlementTotals = { pendingCents: number; runs: number; guidesOwed: number };

/** Lo pendiente de un guía hasta la fecha elegida (`guide_settlement`). */
export type GuideSettlement = {
  guideId: number;
  guideName: string;
  active: boolean;
  /** Alias o CBU del guía hoy; null = falta cargarlo (sin él no se puede pagar por transferencia). */
  payoutAccount: string | null;
  pendingCents: number;
  runsByActivity: { activityId: number; activityName: string; runs: number; subtotalCents: number }[];
  /** Lo pendiente, día por día (hoja del cuaderno). */
  days: GuideSettlementDay[];
  lastPaidOn: string | null;
};

/** Totales de la liquidación de folleteros hasta la fecha (`promoter_settlement_totals`). */
export type PromoterSettlementTotals = { pendingCents: number; bookings: number; promotersOwed: number };

/** Lo pendiente de un folletero hasta la fecha elegida (`promoter_settlement`). Sin nombre del titular. */
export type PromoterSettlement = {
  promoterId: number;
  promoterName: string;
  active: boolean;
  payoutAccount: string;
  commissionMode: CommissionMode;
  commissionValue: number;
  pendingCents: number;
  /** Cantidad de reservas pendientes (puede ser más que `lines`, que llega hasta 200). */
  bookings: number;
  /** Más viejas primero. `date` es el día de la salida; `commissionOn`, desde cuándo se debe (primer pago, o la corrección posterior). */
  lines: {
    bookingId: number;
    commissionOn: string;
    activityId: number;
    activityName: string;
    date: string;
    commissionCents: number;
  }[];
  lastPaidOn: string | null;
};

export type FieldErrors = Partial<Record<string, string[]>>;

/** Resultado de toda Server Action. `fieldErrors` se muestra debajo de cada input. */
export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; message: string; fieldErrors?: FieldErrors; code?: string; detail?: unknown };

// ---------------------------------------------------------------------------------------------
// Balance: egresos y lecturas de ingresos, egresos y rentabilidad (00-plan.md). Plata en centavos,
// fechas "YYYY-MM-DD" argentinas. Las formas son las del jsonb que devuelven las RPC.
// ---------------------------------------------------------------------------------------------

export type ExpenseCategory = "sueldos" | "comisiones" | "termas" | "comida" | "alquiler" | "transporte" | "nafta" | "servicios" | "otros";

/** Rango de fechas (inclusive) que se lee: `desde` / `hasta` de la dirección, ya normalizado. */
export type Period = { from: string; to: string };

export type FinanceBucket = "day" | "week" | "month";

/** `finance_summary`: solo movimientos vigentes. `activityId` null = "General" (gastos sin actividad). */
export type FinanceSummary = {
  from: string;
  to: string;
  bucket: FinanceBucket;
  incomeCents: number;
  expenseCents: number;
  resultCents: number;
  /** Porcentaje entero; null si el período no tuvo ingresos. */
  marginPercent: number | null;
  /** Lo que se les debe a guías (bajadas) y folleteros (comisiones nacidas en el período) sin pagar: no cuenta como egreso hasta liquidarse. */
  pendingGuideCents: number;
  pendingPromoterCents: number;
  /** Guías + folleteros, sumado por la base. */
  pendingCents: number;
  byActivity: {
    activityId: number | null;
    activityName: string | null;
    incomeCents: number;
    expenseCents: number;
    resultCents: number;
    marginPercent: number | null;
  }[];
  /** De mayor a menor; solo las categorías con movimiento (la vista agrega las de $ 0). */
  byCategory: { category: ExpenseCategory; amountCents: number }[];
  /** Un tramo por día, semana (lunes) o mes según `bucket`, con ceros en los tramos vacíos. */
  series: {
    start: string;
    incomeCents: number;
    expenseCents: number;
    resultCents: number;
    /** Capas del tramo: solo las que tuvieron movimiento (cents > 0), [] si no hubo. Todo cobro tiene actividad. */
    incomeBy: { activityId: number; cents: number }[];
    expenseBy: { category: ExpenseCategory; cents: number }[];
    /** Bajadas y comisiones del tramo todavía sin pagar; no entran en egresos ni en el resultado. */
    pendingCents: number;
  }[];
  /** Parte de lo que entró que se llevaría lo sin pagar (`pendingCents`), con tope en lo que quedó (nunca más que el margen). null sin ingresos. */
  pendingPercent: number | null;
  /** Cómo entró lo cobrado: un renglón por medio con cobros, de mayor a menor. Σ `cents` = `incomeCents`; `[]` sin cobros. */
  incomeByMethod: {
    method: PaymentMethod;
    cents: number;
    count: number;
    /** Entero, parte de `incomeCents`; null si no entró nada. Se redondea por medio: puede no sumar 100. */
    percent: number | null;
    /** Agrupado por cuenta (id, no etiqueta); `accountId` null = cobros sin cuenta (efectivo siempre, tarjeta a veces). */
    accounts: { accountId: number | null; label: string | null; cents: number; count: number }[];
  }[];
};

/** Lo que la tarjeta de Hoy lee de `finance_summary`: el mes, los mismos días del mes anterior, 30 días y 12 semanas. */
export type TodayFinance = { month: FinanceSummary; previousMonth: FinanceSummary; byDay: FinanceSummary; byWeek: FinanceSummary };

/** Un cobro (pago de una reserva). `collectedCents` es lo cobrado, después del descuento. */
export type IncomeEntry = {
  paymentId: number;
  date: string;
  activityId: number;
  activityName: string;
  bookingId: number;
  holderName: string;
  method: PaymentMethod;
  accountLabel: string | null;
  /** Lo que cubre el pago, antes del descuento. */
  coveredCents: number;
  discountCents: number;
  collectedCents: number;
  voided: boolean;
  voidReason: string | null;
};

/** `rows` y `collectedCents` son los del filtro entero (vigentes), no los de la página. */
export type IncomeList = { rows: number; collectedCents: number; items: IncomeEntry[] };

/**
 * Un egreso cargado a mano (`source` "expense") o una línea de un pago a un guía ("guide_payment") o a un
 * folletero ("promoter_payment"): una por actividad; el anulado es una sola, sin actividad. Los pagos a
 * guías y folleteros no se anulan desde Egresos.
 */
export type ExpenseEntry = {
  source: "expense" | "guide_payment" | "promoter_payment";
  sourceId: number;
  date: string;
  category: ExpenseCategory;
  detail: string | null;
  /** A quién se le pagó (guía o folletero); null en los egresos a mano. */
  payeeName: string | null;
  /** Cuenta a la que se transfirió; null en efectivo y en los egresos a mano. */
  payeeAccount: string | null;
  activityId: number | null;
  activityName: string | null;
  amountCents: number;
  voided: boolean;
  voidReason: string | null;
  createdByName: string | null;
};

export type ExpenseList = { rows: number; amountCents: number; items: ExpenseEntry[] };

/**
 * `promo_performance`: una entrada por promo activa o con reservas en el período o en el anterior.
 * Cuenta las reservas de la promo no canceladas con salida en el período. La plata la suma la base.
 */
export type PromoPerformance = {
  promoId: number;
  promoName: string;
  active: boolean;
  pricing: "group" | "person";
  priceCents: number;
  maxPassengers: number | null;
  activityNames: string[];
  /** Packs vendidos (una reserva por actividad cuenta una vez). */
  packs: number;
  /** Personas, una vez por pack. */
  passengers: number;
  soldCents: number;
  listCents: number;
  /** Lo que se dejó de cobrar frente a la lista. */
  discountCents: number;
  /** Porcentaje entero; null si la lista era 0. */
  discountPercent: number | null;
  collectedCents: number;
  commissionCents: number;
  /** Cobrado menos comisiones. */
  resultCents: number;
  /** Personas en las actividades de la promo: con esta promo, sin ella, y en el período anterior del mismo largo. */
  withPromo: number;
  withoutPromo: number;
  previousPassengers: number;
};
