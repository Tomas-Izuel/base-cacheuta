import { useSelectedLayoutSegments } from "next/navigation";
import { isCalendarDate, todayInArgentina } from "@/lib/dates";

/**
 * El día que se mira y dónde estamos. Sale de los segmentos del layout y no de la URL: con el cajón de una reserva
 * abierto la URL es /reservas/..., pero el carril principal sigue en /dia/<fecha>. En cualquier otra pantalla, hoy
 * (sin leer la URL: useSearchParams en el marco del panel rompe el prerender).
 */
export function useSelectedDate(): { selected: string; onDayPage: boolean } {
  // Desde el layout del panel los segmentos incluyen el grupo "(agenda)": se descartan los grupos.
  const [section, param] = useSelectedLayoutSegments().filter((s) => !s.startsWith("("));
  const onDayPage = section === "dia" && isCalendarDate(param ?? "");
  return { selected: (onDayPage && param) || todayInArgentina(), onDayPage };
}
