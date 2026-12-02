"use client";

import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { getMonthBookingCounts } from "@/controllers/schedule.actions";
import { formatDayLong } from "@/lib/dates";
import { useSelectedDate } from "./selected-date";

const Calendar = createContext<{ month: string; setMonth: (m: string) => void; counts: Record<string, number> }>({
  month: "",
  setMonth: () => {},
  counts: {},
});

/**
 * Un solo lugar para el mes que se ve en el calendario del marco y sus cantidades de reservas, que comparten el
 * mini calendario (escritorio) y la tira de la semana (celular): una sola lectura por cambio de mes o de pantalla.
 */
export function CalendarProvider({ children }: { children: ReactNode }) {
  const { selected } = useSelectedDate();
  const pathname = usePathname();
  const [month, setMonth] = useState(selected.slice(0, 7));
  // Si la fecha elegida cambia desde afuera (flechas del día, "Hoy"), el calendario la sigue.
  const [seen, setSeen] = useState(selected);
  if (seen !== selected) {
    setSeen(selected);
    setMonth(selected.slice(0, 7));
  }
  const [counts, setCounts] = useState<Record<string, number>>({});
  // También al cambiar de pantalla: al volver de cargar una reserva, las cantidades no pueden quedar viejas.
  useEffect(() => {
    let live = true;
    getMonthBookingCounts(month).then((c) => live && setCounts(c));
    return () => {
      live = false;
    };
  }, [month, pathname]);
  return <Calendar value={{ month, setMonth, counts }}>{children}</Calendar>;
}

export const useCalendar = () => use(Calendar);

/** "martes, 15 de diciembre, 3 reservas": el nombre del botón de un día. */
export const dayLabel = (date: string, count = 0) =>
  count > 0 ? `${formatDayLong(date)}, ${count} ${count === 1 ? "reserva" : "reservas"}` : formatDayLong(date);

/** Cantidad de reservas en la esquina del día. Solo un número: no es un mapa de calor. Si es 0 no se dibuja. */
export function CountBadge({ count = 0 }: { count?: number }) {
  if (count <= 0) return null;
  return (
    <span
      aria-hidden
      className="absolute -top-1.5 -right-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-xs leading-none font-bold text-ink tabular-nums ring-1 ring-ink/25"
    >
      {count}
    </span>
  );
}
