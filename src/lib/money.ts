// Plata en centavos enteros, nunca float. Las fórmulas espejan las de SQL (00-architecture.md 7.4).
const whole = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const withCents = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
});

/** 10 millones de pesos, en centavos: desde acá una cifra grande no entra entera y va con `formatMoneyCompact`. */
export const COMPACT_FROM_CENTS = 1_000_000_000;

const compact = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", notation: "compact", maximumFractionDigits: 1 });

/** 150000000 → "$1,5 M": para los ejes de los gráficos, donde la cifra entera no entra. */
export function formatMoneyCompact(cents: number): string {
  return compact.format(cents / 100);
}

/** 1250000 → "$ 12.500". Muestra centavos solo si los hay. */
export function formatMoney(cents: number): string {
  return (cents % 100 === 0 ? whole : withCents).format(cents / 100);
}

/** "12.500" o "$ 12.500,50" → centavos. Punto de miles, coma decimal. null si no se entiende. */
/** Un porcentaje entero de 1 a 100 escrito por la oficina, o null si no lo es. */
export function parseWholePercent(text: string): number | null {
  const value = /^\d{1,3}$/.test(text.trim()) ? Number(text.trim()) : 0;
  return value >= 1 && value <= 100 ? value : null;
}

export function parseMoneyCents(text: string): number | null {
  // Puntos solo como separador de miles bien puesto: "28000.00" o "1.5" no se adivinan, se rechazan.
  const match = /^(\d{1,3}(?:\.\d{3}){0,3}|\d{1,12})(?:,(\d{1,2}))?$/.exec(text.replace(/[$\s]/g, ""));
  if (!match) return null;
  return Number(match[1].replaceAll(".", "")) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

/** Descuento de un pago, redondeado al centavo con la mitad hacia arriba. */
export function discountCents(coveredCents: number, percent: number): number {
  return Math.floor((coveredCents * percent + 50) / 100);
}

const percentFormat = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });

/** Porcentaje para mostrar ("10 %", "15,2 %"): texto, no plata. El único camino de cálculo es `discountCents`. */
export function percentText(partCents: number, wholeCents: number): string {
  return `${wholeCents > 0 ? percentFormat.format((partCents * 100) / wholeCents) : 0} %`;
}

/** Seña: 30% del total, redondeada igual que el descuento. */
export function depositCents(totalCents: number): number {
  return Math.floor((totalCents * 30 + 50) / 100);
}

/** 1250000 → "12.500": lo que se precarga en un campo de pesos (el "$" ya lo pone el campo). */
export function moneyInputText(cents: number): string {
  return formatMoney(cents).replace(/[$\s]/g, "");
}
