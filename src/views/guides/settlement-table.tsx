"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDayLong, formatDayMonth } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { GuideSettlement, GuideSettlementTotals } from "@/models/types";
import { HolderAvatar } from "@/views/shared/holder-avatars";
import { Money } from "@/views/shared/money";
import { GuideSearchField, matchesName, NoGuideMatches } from "./guide-search";
import { PayGuideButton } from "./pay-guide-dialog";

type Props = {
  guides: GuideSettlement[];
  /** Totales de toda la liquidación, no solo de lo que deja ver la búsqueda (sumados en la base). */
  totals: GuideSettlementTotals;
  /** El cuaderno y el historial de cada guía, armados en el servidor; solo están los guías que tienen algo para ver. */
  details: Record<number, ReactNode>;
  until: string;
  today: string;
};

// Sin día de la semana, para que entre en una línea; el año solo si no es el actual.
const shortDay = (date: string, today: string) => `${formatDayMonth(date)}${date.slice(0, 4) === today.slice(0, 4) ? "" : ` de ${date.slice(0, 4)}`}`;

const runsOf = (g: GuideSettlement) => g.runsByActivity.reduce((n, a) => n + a.runs, 0);

/**
 * La liquidación como tabla: una fila por guía, con lo que se paga a la vista, y el cuaderno de cada uno
 * que se abre aparte. La búsqueda es estado local: el nombre de un guía no va a la dirección.
 */
export function SettlementTable({ guides, totals, details, until, today }: Props) {
  const [query, setQuery] = useState("");
  const [overrides, setOverrides] = useState<Record<number, boolean>>({});
  const shown = guides.filter((g) => matchesName(g.guideName, query));
  // Cuando la búsqueda deja uno solo, se abre solo; tocar el botón manda igual.
  const alone = query.trim() !== "" && shown.length === 1;
  const isOpen = (g: GuideSettlement) => overrides[g.guideId] ?? (alone && g.guideId in details);
  const toggle = (g: GuideSettlement) => setOverrides((o) => ({ ...o, [g.guideId]: !isOpen(g) }));

  const { pendingCents: totalCents, runs: totalRuns, guidesOwed: owed } = totals;
  const clear = () => setQuery("");
  const expandable = (g: GuideSettlement) => g.guideId in details;

  const row = (g: GuideSettlement, layout: "table" | "stack") => {
    const open = isOpen(g);
    const panelId = `liq-${layout}-${g.guideId}`;
    return {
      open,
      panelId,
      pay:
        g.pendingCents > 0 ? (
          <PayGuideButton guideId={g.guideId} guideName={g.guideName} until={until} today={today} pendingCents={g.pendingCents} />
        ) : null,
      lastPaid: g.lastPaidOn ? shortDay(g.lastPaidOn, today) : "Todavía no se le pagó",
    };
  };

  return (
    <div className="flex flex-col gap-4">
      <GuideSearchField value={query} onChange={setQuery} results={shown.length} className="max-w-md" />

      {shown.length === 0 ? (
        <NoGuideMatches query={query} onClear={clear} />
      ) : (
        <>
          <div className="surface hidden overflow-hidden rounded-2xl border border-line md:block">
          <Table>
            <caption className="sr-only">Lo que se le debe a cada guía hasta el {formatDayLong(until)}</caption>
            <TableHeader>
              <TableRow className="border-line bg-chrome hover:bg-chrome">
                <TableHead className="h-12 pl-5 font-semibold">Guía</TableHead>
                <TableHead className="h-12 font-semibold">Último pago</TableHead>
                <TableHead className="h-12 text-right font-semibold">Bajadas</TableHead>
                <TableHead className="h-12 text-right font-semibold">A pagar</TableHead>
                <TableHead className="h-12 text-right font-semibold">Pagar</TableHead>
                <TableHead className="h-12 pr-5 text-right font-semibold">Detalle</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow className="border-b-2 border-ink font-semibold hover:bg-transparent">
                <TableHead scope="row" className="h-14 pl-5">
                  Total · {guides.length === 1 ? "1 guía" : `${guides.length} guías`}
                </TableHead>
                <TableCell className="whitespace-normal font-normal text-muted-foreground">{owed === 0 ? "Nadie por pagar" : `${owed} por pagar`}</TableCell>
                <TableCell className="text-right tabular-nums">{totalRuns}</TableCell>
                <TableCell className="text-right text-[1.25rem]">
                  <Money cents={totalCents} />
                </TableCell>
                <TableCell colSpan={2} />
              </TableRow>
              {shown.flatMap((g) => {
                const r = row(g, "table");
                return [
                  <TableRow key={g.guideId} className="border-line">
                    <TableCell className="h-16 py-2 pl-5">
                      <Identity guide={g} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">{r.lastPaid}</TableCell>
                    <TableCell className="text-right text-[1.125rem] tabular-nums">{runsOf(g) || <Dash />}</TableCell>
                    <TableCell className="text-right">
                      <PendingAmount guide={g} until={until} />
                    </TableCell>
                    <TableCell className="w-48 py-2">{r.pay && <div className="flex flex-col *:w-full">{r.pay}</div>}</TableCell>
                    <TableCell className="w-40 py-2 pr-5 text-right">{expandable(g) && <Toggle guide={g} open={r.open} panelId={r.panelId} onToggle={() => toggle(g)} />}</TableCell>
                  </TableRow>,
                  r.open && (
                    <TableRow key={`${g.guideId}-detail`} id={r.panelId} className="border-line hover:bg-transparent">
                      <TableCell colSpan={6} className="whitespace-normal bg-chrome/60 p-0 shadow-[inset_0_1px_0_var(--line)]">
                        {details[g.guideId]}
                      </TableCell>
                    </TableRow>
                  ),
                ];
              })}
            </TableBody>
          </Table>
          </div>

          <div className="md:hidden">
            <p className="flex flex-col gap-0.5 border-b-2 border-ink pb-3 font-semibold">
              <span className="flex items-baseline justify-between gap-3">
                Total · {guides.length === 1 ? "1 guía" : `${guides.length} guías`}
                <Money cents={totalCents} className="text-[1.25rem]" />
              </span>
              <span className="font-normal text-muted-foreground">
                {owed === 0 ? "Nadie por pagar" : `${owed} por pagar`} · {totalRuns} {totalRuns === 1 ? "bajada" : "bajadas"}
              </span>
            </p>
            <ul className="divide-y divide-line">
              {shown.map((g) => {
                const r = row(g, "stack");
                return (
                  <li key={g.guideId} className="flex flex-col gap-3 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <Identity guide={g} />
                      <PendingAmount guide={g} until={until} />
                    </div>
                    <p className="text-muted-foreground tabular-nums">
                      {g.lastPaidOn ? `Último pago: ${r.lastPaid}` : r.lastPaid}
                      {runsOf(g) > 0 && ` · ${runsOf(g)} ${runsOf(g) === 1 ? "bajada" : "bajadas"}`}
                    </p>
                    {(r.pay || expandable(g)) && (
                      <div className="flex gap-2">
                        {r.pay && <div className="flex min-w-0 flex-1 flex-col *:w-full">{r.pay}</div>}
                        {expandable(g) && <Toggle guide={g} open={r.open} panelId={r.panelId} onToggle={() => toggle(g)} />}
                      </div>
                    )}
                    {r.open && (
                      <div id={r.panelId} className="-mx-4 bg-chrome/60 sm:-mx-6">
                        {details[g.guideId]}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

const Dash = () => (
  <>
    <span aria-hidden className="text-muted-foreground">–</span>
    <span className="sr-only">Sin bajadas</span>
  </>
);

function PendingAmount({ guide, until }: { guide: GuideSettlement; until: string }) {
  if (guide.pendingCents > 0) return <Money cents={guide.pendingCents} className="text-[1.25rem] font-semibold" />;
  return (
    <span className="text-muted-foreground">
      {guide.active ? "Nada pendiente" : "Sin deuda"}
      <span className="sr-only"> hasta el {formatDayLong(until)}</span>
    </span>
  );
}

function Identity({ guide }: { guide: GuideSettlement }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <HolderAvatar name={guide.guideName} activityId={guide.guideId} className="size-11" />
      <span className="flex min-w-0 flex-wrap items-center gap-x-2 text-[1.0625rem] leading-snug font-semibold">
        {guide.guideName}
        {!guide.active && <Badge variant="muted">Desactivado</Badge>}
      </span>
    </div>
  );
}

/** Abre o cierra el cuaderno y el historial del guía, bajo su fila. */
function Toggle({ guide, open, panelId, onToggle }: { guide: GuideSettlement; open: boolean; panelId: string; onToggle: () => void }) {
  return (
    <Button type="button" variant="outline" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={onToggle}>
      {open ? "Ocultar" : "Ver detalle"}
      <span className="sr-only"> de {guide.guideName}</span>
      <ChevronDown aria-hidden className={cn("transition-transform motion-reduce:transition-none", open && "rotate-180")} />
    </Button>
  );
}
