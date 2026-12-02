"use client";

import { useEffect, useRef, useState } from "react";
import { useSelectedLayoutSegments } from "next/navigation";
import { toast } from "sonner";
import { addDays, addMonths, formatDayLong, formatMonth, todayInArgentina } from "@/lib/dates";
import { seasonDetail, seasonsBetween, seasonsInMonth, seasonsLabel } from "@/lib/seasons";
import { cn } from "@/lib/utils";
import { useCalendar } from "@/views/panel/booking-counts";
import { BackToNow, DateStepper } from "@/views/shared/date-stepper";
import { ViewSwitch } from "@/views/shared/view-switch";

/**
 * Encabezado de la agenda (‹ título grande ›, Volver a hoy y Día / Mes). Cuelga del layout de `(agenda)` y no se vuelve a
 * montar al pasar de día a día ni de día a mes: lo que muestra sale de la ruta. El título entra deslizándose en la
 * dirección del viaje (siguiente: desde la derecha; anterior: desde la izquierda) y se funde si solo cambia la vista.
 */
export function AgendaHeader() {
  // Los segmentos del layout y no la URL: con el cajón de "Nueva reserva" abierto la URL cambia, pero el día de atrás sigue.
  const [section, param] = useSelectedLayoutSegments();
  const match = (section === "dia" || section === "calendario") && param !== undefined;
  const view = section === "calendario" ? "month" : "day";
  const value = param ?? "";

  // Dirección del último cambio, calculada al renderizar para que el título nuevo ya nazca con su animación.
  const [shown, setShown] = useState({ view, value, motion: "" });
  if (shown.value !== value || shown.view !== view) {
    const motion = shown.view !== view ? "agenda-title-fade" : value > shown.value ? "agenda-title-next" : "agenda-title-prev";
    setShown({ view, value, motion });
  }

  // La temporada a la vista: la del día, o las que tocan el mes. El aviso salta solo cuando, recorriendo la agenda, la
  // temporada (o "fuera de temporada") pasa a ser otra que la última vista: nunca al cargar ni al volver a la misma desde otra sección.
  const { seasons, holidays } = useCalendar();
  const inView = !match || !seasons ? null : view === "day" ? seasonsBetween(seasons, value) : seasonsInMonth(seasons, value.slice(0, 7));
  const seasonKey = inView?.map((s) => `${s.name}|${s.startsOn}`).join(",");
  const lastSeasonKey = useRef<string>(undefined);
  useEffect(() => {
    if (!inView || seasonKey === undefined) return;
    const previous = lastSeasonKey.current;
    lastSeasonKey.current = seasonKey;
    if (previous === undefined || previous === seasonKey) return;
    if (inView.length) toast.info(seasonsLabel(inView), { id: "season", description: inView.length === 1 ? seasonDetail(inView[0]) : undefined });
    else toast.info("Fuera de temporada", { id: "season", description: `Este ${view === "day" ? "día" : "mes"} no tiene horarios fijos; las salidas se cargan sueltas.` });
    // Solo cuando cambia la temporada: `view` y `inView` se leen de la misma renderización.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seasonKey]);
  // Al salir de la agenda (Guías, Ajustes) el aviso ya no corresponde.
  useEffect(() => () => void toast.dismiss("season"), []);

  if (!match) return null;
  const today = todayInArgentina();
  const step = view === "day" ? (n: number) => `/dia/${addDays(value, n)}` : (n: number) => `/calendario/${addMonths(value, n)}`;
  const nowHref = view === "day" ? `/dia/${today}` : `/calendario/${today.slice(0, 7)}`;
  const month = value.slice(0, 7);
  const isNow = view === "day" ? value === today : value === today.slice(0, 7);
  const [what, whatNext] = view === "day" ? ["Día anterior", "Día siguiente"] : ["Mes anterior", "Mes siguiente"];

  return (
    <header className="flex flex-wrap-reverse items-center justify-between gap-x-6 gap-y-3 px-4 pt-5 pb-2 sm:px-6 lg:pt-6">
      <div className="min-w-0">
        <DateStepper
          label={view === "day" ? "Cambiar de día" : "Cambiar de mes"}
          prev={{ href: step(-1), label: what }}
          next={{ href: step(1), label: whatNext }}
        >
          <h1 className="overflow-hidden text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-[2.25rem]">
            <span key={value + view} className={cn("block first-letter:uppercase", shown.motion)}>
              {view === "day" ? formatDayLong(value) : formatMonth(value)}
            </span>
          </h1>
        </DateStepper>
        {/* Solo en la vista día: en la del mes los nombres están en la grilla. Fuera del h1 para que el título siga siendo la fecha. */}
        {view === "day" && holidays[value] && (
          <p className="overflow-hidden text-base font-medium text-danger">
            <span key={value} className={cn("block", shown.motion)}>
              Feriado: {holidays[value]}
            </span>
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3 max-sm:w-full max-sm:justify-end">
        <BackToNow href={nowHref} isNow={isNow}>
          {view === "day" ? "Volver a hoy" : "Volver a este mes"}
        </BackToNow>
        <ViewSwitch
          current={view}
          dayHref={view === "day" ? `/dia/${value}` : `/dia/${today.startsWith(month) ? today : `${month}-01`}`}
          monthHref={`/calendario/${month}`}
        />
      </div>
    </header>
  );
}
