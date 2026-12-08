import type { GuidePaymentRow } from "@/models/types";

/** Lo que se liquida: bajadas de guías o comisiones de folleteros. Una sola tabla y un solo diálogo para los dos. */
export type SettlementKind = "guide" | "promoter";

/** Una fila común: la vista de servidor adapta cada liquidación a esta forma. `count` son bajadas o reservas. */
export type SettlementRow = {
  id: number;
  name: string;
  active: boolean;
  pendingCents: number;
  lastPaidOn: string | null;
  count: number;
  payoutAccount: string | null;
};

export type SettlementTotals = { pendingCents: number; count: number; owed: number };

/** Un pago ya hecho, con lo que el historial muestra. Los pagos de guías y de folleteros tienen esta forma. */
export type SettlementPayment = Omit<GuidePaymentRow, "guideId">;

export const SETTLEMENT_COPY = {
  guide: {
    person: "Guía",
    people: ["guía", "guías"],
    unitHeader: "Bajadas",
    units: ["bajada", "bajadas"],
    settingsHref: "/ajustes/guias",
    settingsLabel: "Ajustes, en Guías",
    amountChanged: "Se cargaron bajadas nuevas. Revisá el total antes de pagar.",
  },
  promoter: {
    person: "Folletero",
    people: ["folletero", "folleteros"],
    unitHeader: "Reservas",
    units: ["comisión", "comisiones"],
    settingsHref: "/ajustes/folleteros",
    settingsLabel: "Ajustes, en Folleteros",
    amountChanged: "Se cargaron comisiones nuevas. Revisá el total antes de pagar.",
  },
} as const;

/** "1 guía" / "3 guías". */
export const countLabel = (n: number, [one, many]: readonly [string, string]) => `${n} ${n === 1 ? one : many}`;
