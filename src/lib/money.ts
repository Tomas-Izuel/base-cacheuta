// Plata en centavos enteros. Esto solo formatea; T4 suma conversión de texto, seña y descuento.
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

/** 1250000 → "$ 12.500". Muestra centavos solo si los hay. */
export function formatMoney(cents: number): string {
  return (cents % 100 === 0 ? whole : withCents).format(cents / 100);
}
