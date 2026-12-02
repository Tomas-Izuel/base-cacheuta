// Fechas de calendario como "YYYY-MM-DD" en hora argentina. Vercel corre en UTC: nunca usar
// la fecha local del servidor.
const TZ = "America/Argentina/Buenos_Aires";
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function todayInArgentina(): string {
  // en-CA formatea como YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
}

/** Hora actual en Argentina, "HH:MM" (24 h). Para la línea de "ahora" de la agenda. */
export function nowTimeInArgentina(): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
}

/** Fecha de calendario a mediodía UTC, para que ningún huso la corra de día. */
function toUtcNoon(date: string): Date {
  return new Date(`${date}T12:00:00Z`);
}

export function isCalendarDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false;
  const d = toUtcNoon(value);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function addDays(date: string, days: number): string {
  const d = toUtcNoon(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "martes, 15 de diciembre" (o "…de 2027" si no es este año) */
export function formatDayLong(date: string): string {
  // El año se muestra solo si no es el actual, así un año mal cargado salta a la vista.
  const otherYear = date.slice(0, 4) !== todayInArgentina().slice(0, 4);
  return new Intl.DateTimeFormat("es-AR", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(otherYear && { year: "numeric" }),
  }).format(toUtcNoon(date));
}

/** "2026-12" + 1 → "2027-01". Para navegar el calendario por mes. */
export function addMonths(month: string, months: number): string {
  const d = toUtcNoon(`${month}-01`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d.toISOString().slice(0, 7);
}

/** "diciembre de 2026" */
export function formatMonth(month: string): string {
  return new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", month: "long", year: "numeric" }).format(
    toUtcNoon(`${month}-01`),
  );
}

/** "14:30:00" (time de Postgres) → "14:30" */
export function formatTime(time: string): string {
  return time.slice(0, 5);
}

/** "1 de diciembre" */
export function formatDayMonth(date: string): string {
  return new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", day: "numeric", month: "long" }).format(toUtcNoon(date));
}

/** "2026-11-27" → { top: "Viernes 27", bottom: "de noviembre" }: las dos líneas de un renglón del cuaderno. */
export function formatDayParts(date: string): { top: string; bottom: string } {
  // Igual que formatDayLong: el año solo si no es el actual, así un año mal cargado salta a la vista.
  const otherYear = date.slice(0, 4) !== todayInArgentina().slice(0, 4);
  const parts = new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" }).formatToParts(
    toUtcNoon(date),
  );
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const weekday = get("weekday");
  return { top: `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${get("day")}`, bottom: `de ${get("month")}${otherYear ? ` de ${date.slice(0, 4)}` : ""}` };
}
