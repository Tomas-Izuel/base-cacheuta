// Errores de dominio. Las RPC levantan `raise exception '<código>'` (SQLSTATE P0001) con un JSON
// opcional en `detail`; acá se traducen a un texto en español que dice qué pasó y qué hacer.

const MESSAGES = {
  not_authorized: "No tenés permiso para hacer esto.",
  activity_inactive: "Esa actividad está desactivada. Activala en Ajustes o elegí otra.",
  invalid_extra: "Uno de los adicionales está desactivado o la cantidad no corresponde. Revisalos.",
  capacity_exceeded: "La salida no tiene lugar para esa cantidad de pasajeros.",
  invalid_transition: "La reserva ya no está en un estado que permita este cambio. Recargá la página.",
  booking_cancelled: "La reserva está cancelada: no se le pueden cargar pagos.",
  exceeds_balance: "El monto supera lo que falta pagar.",
  payment_already_voided: "Ese pago ya estaba anulado.",
  expense_already_voided: "Ese egreso ya estaba anulado.",
  account_required: "Con transferencia hay que elegir la cuenta a la que llegó. En efectivo, ninguna.",
  future_payment_date: "La fecha del pago no puede ser posterior a hoy.",
  future_date: "La fecha no puede ser posterior a hoy.",
  guide_inactive: "Ese guía está desactivado. Activalo en Ajustes, Guías.",
  rate_not_set: "Esa actividad no tiene cargado el pago al guía. Cargalo en Ajustes, Actividades.",
  count_closed: "Esas bajadas ya están pagadas: no pueden ser menos. Para corregirlas, anulá el pago en Liquidación.",
  nothing_to_pay: "No hay nada pendiente hasta esa fecha.",
  amount_changed: "El monto cambió mientras tanto. Revisá el total y volvé a pagar.",
  payout_account_missing: "No tiene alias ni CBU cargado. Cargalo en Ajustes o pagale en efectivo.",
  invalid_discount: "El descuento no puede ser mayor que lo que cubre el pago.",
  promoter_inactive: "Ese folletero está desactivado. Activalo en Ajustes, Folleteros, o elegí otro.",
  commission_already_set: "Esta reserva ya tiene comisión. Recargá la página para verla.",
  commission_settled: "Esa comisión ya se le pagó al folletero y no se puede cambiar. Si hace falta, anulá ese pago en Liquidación.",
  commission_needs_payment: "La comisión nace con el primer pago: cargá un pago de la reserva y marcala ahí.",
  guide_not_linkable: "Ese guía ya tiene usuario o está desactivado. Elegí otro.",
  user_not_linkable: "Elegí un usuario activo con rol guía o jefe de guías.",
  promo_inactive: "Esa promo está desactivada. Activala en Ajustes, Promos, o elegí otra.",
  promo_mismatch: "La promo cambió mientras cargabas la reserva. Recargá la página y volvé a elegirla.",
  promo_passengers_exceeded: "Son más personas que las que admite la promo.",
  invalid_promo: "Revisá la promo: necesita al menos una actividad y un precio válido.",
  // Solo es un código para la pantalla (ofrecer desactivar): el texto de cada causa lo pone la action al borrar.
  in_use: "Esto ya se usó y no se puede borrar. Desactivalo para que no aparezca más.",
  // Solo los ve el historial de la tarea programada de feriados; la oficina no importa a mano.
  holidays_unavailable: "La fuente de feriados no respondió; la tarea del mes que viene vuelve a intentar.",
  holidays_not_published: "Todavía no están publicados los feriados de ese año.",
} as const;

export type DomainErrorCode = keyof typeof MESSAGES;

export class DomainError extends Error {
  constructor(
    readonly code: DomainErrorCode,
    readonly detail?: unknown,
  ) {
    super(MESSAGES[code]);
    this.name = "DomainError";
  }
}

/** Error de PostgREST de una RPC → DomainError si es uno de los códigos conocidos; si no, null. */
export function toDomainError(error: { code?: string; message: string; details?: string | null }): DomainError | null {
  if (error.code !== "P0001" || !(error.message in MESSAGES)) return null;
  let detail: unknown;
  try {
    detail = error.details ? JSON.parse(error.details) : undefined;
  } catch {
    detail = error.details;
  }
  return new DomainError(error.message as DomainErrorCode, detail);
}

export const GENERIC_ERROR_MESSAGE = "No se pudo guardar. Probá de nuevo; si sigue pasando, avisá a quien administra el sistema.";
