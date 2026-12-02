"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { COMPACT_FROM_CENTS, formatMoney, formatMoneyCompact } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { ExpenseCategory } from "@/models/types";
import { ActivityIcon } from "@/views/shared/activity-pill";
import { Money } from "@/views/shared/money";
import { CATEGORY_STYLE, CategoryChip } from "./categories";

export type DonutSegment = {
  key: string;
  /** De qué familia es: decide el pictograma. */
  kind: "category" | "activity";
  name: string;
  cents: number;
  color: string;
  /** La tabla filtrada con esta categoría o actividad. */
  href: string;
};

// Geometría de la maqueta aprobada: radio 116, trazo 40, hueco de trazo + 10 entre segmentos.
const R = 116;
const STROKE = 40;
const CIRCUMFERENCE = 2 * Math.PI * R;
const GAP = STROKE + 10;

function SegmentIcon({ segment, className }: { segment: DonutSegment; className?: string }) {
  if (segment.kind === "category") {
    const Icon = CATEGORY_STYLE[segment.key as ExpenseCategory].icon;
    return <Icon className={className} aria-hidden />;
  }
  return <ActivityIcon name={segment.name} className={className} />;
}

/**
 * Dona a mano: un círculo por segmento, puntas redondas. Elegir un segmento o su renglón apaga los demás y el
 * centro muestra esa categoría o actividad. La lista es la fuente accesible y la que se recorre con teclado;
 * la dona es el mismo dato dibujado. Los montos vienen sumados de la base; acá solo se reparten el ángulo y el porcentaje que se muestra.
 */
export function Donut({
  segments,
  totalCents,
  totalLabel,
  summary,
  emptyLabel,
  moreLabel,
  moreHref,
}: {
  segments: DonutSegment[];
  totalCents: number;
  /** "salieron" / "entraron". */
  totalLabel: string;
  /** Frase para quien no ve el dibujo. */
  summary: string;
  emptyLabel: string;
  moreLabel: string;
  moreHref: string;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);

  // Tocar afuera vuelve al total.
  useEffect(() => {
    if (!picked) return;
    const away = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setPicked(null);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [picked]);

  const drawn = segments.filter((s) => s.cents > 0);
  const active = preview ?? picked;
  const current = drawn.find((s) => s.key === active);
  const pickedSegment = drawn.find((s) => s.key === picked);
  const toggle = (key: string) => setPicked((now) => (now === key ? null : key));

  // Con un solo segmento es un anillo entero, sin hueco ni puntas.
  const single = drawn.length === 1;
  const usable = CIRCUMFERENCE - drawn.length * GAP;
  const dashes = drawn.map((s) => (single ? CIRCUMFERENCE : Math.max((s.cents / totalCents) * usable, 0.01)));
  const arcs = drawn.map((segment, i) => {
    const start = single ? 0 : GAP / 2 + dashes.slice(0, i).reduce((at, d) => at + d + GAP, 0);
    return { segment, dash: dashes[i], offset: -start, mid: start + (single ? 0 : dashes[i] / 2) };
  });

  const centerCents = current?.cents ?? totalCents;
  // Desde 10 millones la cifra entera no entra en el hueco: va compacta y la exacta queda en el title y en la lista.
  const amountText = centerCents >= COMPACT_FROM_CENTS ? formatMoneyCompact(centerCents) : formatMoney(centerCents);
  const percent = (cents: number) => `${Math.round((cents * 100) / totalCents)}%`;

  return (
    <div ref={root}>
      <svg viewBox="0 0 300 300" role="img" aria-label={summary} className="mx-auto mt-3 block w-full max-w-75">
        {drawn.length === 0 && <circle cx="150" cy="150" r={R} fill="none" stroke="var(--line)" strokeWidth={STROKE} />}
        <g transform="rotate(-90 150 150)">
          {arcs.map(({ segment, dash, offset }) => (
            <circle
              key={segment.key}
              cx="150"
              cy="150"
              r={R}
              fill="none"
              strokeWidth={STROKE}
              strokeLinecap={single ? "butt" : "round"}
              strokeDasharray={`${dash} ${CIRCUMFERENCE}`}
              strokeDashoffset={offset}
              stroke={active && active !== segment.key ? "var(--chart-faded)" : segment.color}
              className="cursor-pointer transition-[stroke] duration-180 motion-reduce:transition-none"
              onClick={(e) => {
                e.stopPropagation();
                toggle(segment.key);
              }}
              onPointerEnter={(e) => e.pointerType === "mouse" && setPreview(segment.key)}
              onPointerLeave={() => setPreview(null)}
            />
          ))}
        </g>
        {arcs.map(({ segment, mid }) => {
          const angle = mid / R;
          return (
            <g
              key={segment.key}
              transform={`translate(${140 + R * Math.sin(angle)} ${140 - R * Math.cos(angle)})`}
              className={cn("pointer-events-none text-ink transition-opacity duration-180 motion-reduce:transition-none", active && active !== segment.key && "opacity-35")}
            >
              <SegmentIcon segment={segment} className="size-5" />
            </g>
          );
        })}
        {drawn.length === 0 ? (
          <foreignObject x="70" y="110" width="160" height="80">
            <p className="grid h-full place-items-center text-center text-base text-muted-foreground">{emptyLabel}</p>
          </foreignObject>
        ) : (
          <>
            <text x="150" y="132" textAnchor="middle" className="fill-muted-foreground text-base font-medium">
              {current?.name}
            </text>
            <text x="150" y="162" textAnchor="middle" className={cn("fill-ink font-semibold tabular-nums", amountText.length > 11 ? "text-2xl" : "text-[1.875rem]")}>
              <title>{formatMoney(centerCents)}</title>
              {amountText}
            </text>
            <text x="150" y="188" textAnchor="middle" className="fill-muted-foreground text-base font-medium">
              {totalLabel}
            </text>
          </>
        )}
      </svg>

      <ul className="mt-2">
        {segments.map((segment) => {
          const row = (
            <>
              {segment.kind === "category" ? (
                <CategoryChip category={segment.key as ExpenseCategory} muted={segment.cents === 0} />
              ) : (
                <span aria-hidden className="grid size-8 place-items-center rounded-full text-ink" style={{ background: segment.color }}>
                  <SegmentIcon segment={segment} className="size-[1.125rem]" />
                </span>
              )}
              <span className="min-w-0 truncate text-left">{segment.name}</span>
              <span className="min-w-[3ch] text-right text-muted-foreground tabular-nums">{segment.cents > 0 ? percent(segment.cents) : ""}</span>
              <Money cents={segment.cents} className="min-w-[9ch] text-right font-semibold" />
            </>
          );
          const grid = "grid min-h-11 w-full grid-cols-[2rem_1fr_auto_auto] items-center gap-3 rounded-xl px-2.5 py-1";
          return (
            <li key={segment.key}>
              {segment.cents === 0 ? (
                <div className={cn(grid, "text-muted-foreground")}>{row}</div>
              ) : (
                <button
                  type="button"
                  aria-pressed={picked === segment.key}
                  onClick={() => toggle(segment.key)}
                  onFocus={() => setPreview(segment.key)}
                  onBlur={() => setPreview(null)}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setPreview(segment.key)}
                  onPointerLeave={() => setPreview(null)}
                  className={cn(grid, "cursor-pointer hover:bg-chrome aria-pressed:bg-chrome aria-pressed:ring-2 aria-pressed:ring-ink")}
                >
                  {row}
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <Link href={pickedSegment ? pickedSegment.href : moreHref} className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-semibold hover:underline">
        {pickedSegment ? `Ver ${pickedSegment.name.toLowerCase()} en la tabla` : moreLabel}
        <ArrowRight className="size-5" aria-hidden />
      </Link>
    </div>
  );
}
