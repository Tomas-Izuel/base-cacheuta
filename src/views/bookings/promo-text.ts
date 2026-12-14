import { formatMoney } from "@/lib/money";
import type { Promo } from "@/models/types";

/** "hasta 3 personas" (precio fijo del grupo) o "por persona". */
export const promoUnitText = (promo: Pick<Promo, "pricing" | "maxPassengers">) =>
  promo.pricing === "group" ? `hasta ${promo.maxPassengers} personas` : "por persona";

/** "$ 50.000 · hasta 3 personas" o "$ 40.000 por persona": el precio corto de la promo, en un solo texto. */
export const promoPriceText = (promo: Pick<Promo, "pricing" | "priceCents" | "maxPassengers">) =>
  promo.pricing === "group" ? `${formatMoney(promo.priceCents)} · ${promoUnitText(promo)}` : `${formatMoney(promo.priceCents)} ${promoUnitText(promo)}`;
