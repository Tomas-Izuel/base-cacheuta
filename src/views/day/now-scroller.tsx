"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Lo que se ve del horario anterior al llevar "Ahora" cerca del borde: da contexto y deja lugar a la pastilla.
const PEEK_PX = 64;

/**
 * Caja con scroll de la agenda. Al abrir hoy (o al cambiar de día) la lleva hasta la columna marcada con
 * `data-now-anchor` (la primera visible desde el horario que falta). Solo corre al cambiar de día: nunca pelea con
 * el scroll de la persona. El salto es instantáneo, así que `prefers-reduced-motion` no cambia nada.
 */
export function NowScroller({ date, className, children }: { date: string; className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    const anchor = el?.querySelector<HTMLElement>("[data-now-anchor]");
    // En celular los horarios van apilados y no hay scroll lateral: no se mueve nada.
    if (!el || !anchor || el.scrollWidth <= el.clientWidth) return;
    const offset = anchor.getBoundingClientRect().left - el.getBoundingClientRect().left + el.scrollLeft;
    el.scrollTo({ left: Math.max(0, offset - PEEK_PX), behavior: "instant" });
  }, [date]);

  return (
    <div ref={box} className={className}>
      {children}
    </div>
  );
}
