import { Banknote, CreditCard, Landmark, type LucideIcon } from "lucide-react";
import type { PaymentMethod } from "@/models/types";

/** Un pictograma por medio de pago, el mismo en el formulario de cobro y en la lista de pagos. */
export const METHOD_ICONS: Record<PaymentMethod, LucideIcon> = {
  transfer: Landmark,
  cash: Banknote,
  card: CreditCard,
};
