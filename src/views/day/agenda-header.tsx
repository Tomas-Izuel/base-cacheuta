"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSelectedLayoutSegments } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui/button";
import { addDays, addMonths, formatDayLong, formatMonth, todayInArgentina } from "@/lib/dates";
import { seasonDetail, seasonsBetween, seasonsInMonth, seasonsLabel } from "@/lib/seasons";
import { cn } from "@/lib/utils";
import { useCalendar } from "@/views/panel/booking-counts";
import { ViewSwitch } from "@/views/shared/view-switch";

/**
 * Encabezado de la agenda (título grande, ‹ Hoy › y Día / Mes). Cuelga del layout de `(agenda)` y no se vuelve a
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

  // La temporada a la vista: la del día, o las que tocan el mes. El aviso salta solo cuando cambia, no en cada día.
  const { seasons, holidays } = useCalendar();
  const inView = !match || !seasons ? null : view === "day" ? seasonsBetween(seasons, value) : seasonsInMonth(seasons, value.slice(0, 7));
  const seasonKey = inView?.map((s) => `${s.name}|${s.startsOn}`).join(",");
  useEffect(() => {
    if (!inView || seasonKey === undefined) return;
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
        <h1 className="overflow-hidden text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance sm:text-[2.25rem]">
          <span key={value + view} className={cn("block first-letter:uppercase", shown.motion)}>
            {view === "day" ? formatDayLong(value) : formatMonth(value)}
          </span>
        </h1>
        {/* Solo en la vista día: en la del mes los nombres están en la grilla. Fuera del h1 para que el título siga siendo la fecha. */}
        {view === "day" && holidays[value] && (
          <p className="overflow-hidden text-base font-medium text-danger">
            <span key={value} className={cn("block", shown.motion)}>
              Feriado: {holidays[value]}
            </span>
          </p>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label={view === "day" ? "Cambiar de día" : "Cambiar de mes"} className="flex items-center gap-1.5">
          <Link href={step(-1)} aria-label={what} className={buttonVariants({ variant: "outline", size: "icon" })}>
            <ChevronLeft aria-hidden />
          </Link>
          <Link
            href={nowHref}
            aria-current={isNow ? "date" : undefined}
            className={cn(buttonVariants({ variant: "outline" }), "px-5 aria-[current=date]:bg-chrome")}
          >
            Hoy
          </Link>
          <Link href={step(1)} aria-label={whatNext} className={buttonVariants({ variant: "outline", size: "icon" })}>
            <ChevronRight aria-hidden />
          </Link>
        </nav>
        <ViewSwitch
          current={view}
          dayHref={view === "day" ? `/dia/${value}` : `/dia/${today.startsWith(month) ? today : `${month}-01`}`}
          monthHref={`/calendario/${month}`}
        />
      </div>
    </header>
  );
}
