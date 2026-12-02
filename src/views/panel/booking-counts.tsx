"use client";

import { createContext, use, useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { getMonthBookingCounts } from "@/controllers/schedule.actions";
import { formatDayLong } from "@/lib/dates";
import { seasonTitle, type SeasonRange } from "@/lib/seasons";
import { useSelectedDate } from "./selected-date";

const Calendar = createContext<{
  month: string;
  setMonth: (m: string) => void;
  counts: Record<string, number>;
  // null mientras no llegó la lista: no es lo mismo que "no hay temporadas" (el aviso de la agenda no puede decir "fuera de temporada" antes de saberlo).
  seasons: SeasonRange[] | null;
  // Feriados visibles: fecha "YYYY-MM-DD" → nombre. Vacío hasta que llegan.
  holidays: Record<string, string>;
  setFrameData: (d: FrameData) => void;
}>({
  month: "",
  setMonth: () => {},
  counts: {},
  seasons: null,
  holidays: {},
  setFrameData: () => {},
});

type FrameData = { seasons: SeasonRange[] | null; holidays: Record<string, string> };

/**
 * Un solo lugar para el mes que se ve en el calendario del marco y sus cantidades de reservas, que comparten el
 * mini calendario (escritorio) y la tira de la semana (celular): una sola lectura por cambio de mes o de pantalla.
 * Las temporadas y los feriados no se piden por navegación: los trae el layout una vez (`SeasonsSetter`) y se actualizan con `refresh()`.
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
  const [{ seasons, holidays }, setFrameData] = useState<FrameData>({ seasons: null, holidays: {} });
  // También al cambiar de pantalla: al volver de cargar una reserva, las cantidades no pueden quedar viejas.
  useEffect(() => {
    let live = true;
    getMonthBookingCounts(month).then((c) => live && setCounts(c));
    return () => {
      live = false;
    };
  }, [month, pathname]);
  return <Calendar value={{ month, setMonth, counts, seasons, holidays, setFrameData }}>{children}</Calendar>;
}

export const useCalendar = () => use(Calendar);

/** Pasa las temporadas y los feriados que leyó el servidor (layout) al contexto del calendario. No dibuja nada. */
export function SeasonsSetter({ seasons, holidays }: { seasons: SeasonRange[]; holidays: Record<string, string> }) {
  const { setFrameData } = useCalendar();
  useEffect(() => setFrameData({ seasons, holidays }), [seasons, holidays, setFrameData]);
  return null;
}

/** "martes, 15 de diciembre, 3 reservas, temporada de verano, feriado: Navidad": el nombre del botón de un día. */
export const dayLabel = (date: string, count = 0, season?: string, holiday?: string) =>
  [
    formatDayLong(date),
    count > 0 && `${count} ${count === 1 ? "reserva" : "reservas"}`,
    season && seasonTitle(season).toLowerCase(),
    holiday && `feriado: ${holiday}`,
  ]
    .filter(Boolean)
    .join(", ");

/**
 * Cantidad de reservas en la esquina del día. Solo un número: no es un mapa de calor. Si es 0 no se dibuja.
 * Chico a propósito (píldora de 16 px, 12 px de texto) y tope "+99": con tres cifras pisaba el número del día de al lado.
 * La cantidad exacta va en el nombre accesible y en el `title` del día.
 */
export function CountBadge({ count = 0 }: { count?: number }) {
  if (count <= 0) return null;
  return (
    <span
      aria-hidden
      className="absolute -top-1.5 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-xs leading-none font-bold text-ink tabular-nums ring-1 ring-ink/25"
    >
      {count > 99 ? "+99" : count}
    </span>
  );
}
