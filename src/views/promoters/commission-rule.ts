import { formatMoney } from "@/lib/money";
import type { Promoter } from "@/models/types";

/** La regla de cobro como texto ("$ 5.000 por reserva" / "10 % de la actividad"). El monto de cada reserva lo calcula la base. */
export function commissionRuleText({ commissionMode, commissionValue }: Pick<Promoter, "commissionMode" | "commissionValue">): string {
  return commissionMode === "fixed" ? `${formatMoney(commissionValue)} por reserva` : `${commissionValue} % de la actividad`;
}
