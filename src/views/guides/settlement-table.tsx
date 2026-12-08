"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDayLong, formatDayMonth } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { HolderAvatar } from "@/views/shared/holder-avatars";
import { Money } from "@/views/shared/money";
import { GuideSearchField, matchesName, NoGuideMatches } from "./guide-search";
import { PayButton } from "./pay-dialog";
import { countLabel, SETTLEMENT_COPY, type SettlementKind, type SettlementRow, type SettlementTotals } from "./settlement-kind";

type Props = {
  kind: SettlementKind;
  rows: SettlementRow[];
  /** Totales de toda la liquidación, no solo de lo que deja ver la búsqueda (sumados en la base). */
  totals: SettlementTotals;
  /** El detalle de cada fila (cuaderno o comisiones, e historial), armado en el servidor; solo están las filas que tienen algo para ver. */
  details: Record<number, ReactNode>;
  until: string;
  today: string;
};

// Sin día de la semana, para que entre en una línea; el año solo si no es el actual.
const shortDay = (date: string, today: string) => `${formatDayMonth(date)}${date.slice(0, 4) === today.slice(0, 4) ? "" : ` de ${date.slice(0, 4)}`}`;

/**
 * La liquidación como tabla: una fila por guía o folletero, con lo que se paga a la vista, y el detalle de cada uno
 * que se abre aparte. La búsqueda es estado local: el nombre de una persona no va a la dirección.
 */
export function SettlementTable({ kind, rows, totals, details, until, today }: Props) {
  const copy = SETTLEMENT_COPY[kind];
  const [query, setQuery] = useState("");
  const [overrides, setOverrides] = useState<Record<number, boolean>>({});
  const shown = rows.filter((g) => matchesName(g.name, query));
  // Cuando la búsqueda deja uno solo, se abre solo; tocar el botón manda igual.
  const alone = query.trim() !== "" && shown.length === 1;
  const isOpen = (g: SettlementRow) => overrides[g.id] ?? (alone && g.id in details);
  const toggle = (g: SettlementRow) => setOverrides((o) => ({ ...o, [g.id]: !isOpen(g) }));

  const { pendingCents: totalCents, count: totalCount, owed } = totals;
  const clear = () => setQuery("");
  const expandable = (g: SettlementRow) => g.id in details;

  const row = (g: SettlementRow, layout: "table" | "stack") => {
    const open = isOpen(g);
    const panelId = `liq-${kind}-${layout}-${g.id}`;
    return {
      open,
      panelId,
      pay:
        g.pendingCents > 0 ? (
          <PayButton kind={kind} payeeId={g.id} payeeName={g.name} payoutAccount={g.payoutAccount} until={until} today={today} pendingCents={g.pendingCents} />
        ) : null,
      lastPaid: g.lastPaidOn ? shortDay(g.lastPaidOn, today) : "Todavía no se le pagó",
    };
  };

  return (
    <div className="flex flex-col gap-4">
      <GuideSearchField value={query} onChange={setQuery} results={shown.length} kind={kind} className="max-w-md" />

      {shown.length === 0 ? (
        <NoGuideMatches query={query} onClear={clear} kind={kind} />
      ) : (
        <>
          <div className="surface hidden overflow-hidden rounded-2xl border border-line md:block">
          <Table>
            <caption className="sr-only">Lo que se le debe a cada {copy.people[0]} hasta el {formatDayLong(until)}</caption>
            <TableHeader>
              <TableRow className="border-line bg-chrome hover:bg-chrome">
                <TableHead className="h-12 pl-5 font-semibold">{copy.person}</TableHead>
                <TableHead className="h-12 font-semibold">Último pago</TableHead>
                <TableHead className="h-12 text-right font-semibold">{copy.unitHeader}</TableHead>
                <TableHead className="h-12 text-right font-semibold">A pagar</TableHead>
                <TableHead className="h-12 text-right font-semibold">Pagar</TableHead>
                <TableHead className="h-12 pr-5 text-right font-semibold">Detalle</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow className="border-b-2 border-ink font-semibold hover:bg-transparent">
                <TableHead scope="row" className="h-14 pl-5">
                  Total · {countLabel(rows.length, copy.people)}
                </TableHead>
                <TableCell className="whitespace-normal font-normal text-muted-foreground">{owed === 0 ? "Nadie por pagar" : `${owed} por pagar`}</TableCell>
                <TableCell className="text-right tabular-nums">{totalCount}</TableCell>
                <TableCell className="text-right text-[1.25rem]">
                  <Money cents={totalCents} />
                </TableCell>
                <TableCell colSpan={2} />
              </TableRow>
              {shown.flatMap((g) => {
                const r = row(g, "table");
                return [
                  <TableRow key={g.id} className="border-line">
                    <TableCell className="h-16 py-2 pl-5">
                      <Identity row={g} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">{r.lastPaid}</TableCell>
                    <TableCell className="text-right text-[1.125rem] tabular-nums">{g.count || <Dash unit={copy.units[1]} />}</TableCell>
                    <TableCell className="text-right">
                      <PendingAmount row={g} until={until} />
                    </TableCell>
                    <TableCell className="w-48 py-2">{r.pay && <div className="flex flex-col *:w-full">{r.pay}</div>}</TableCell>
                    <TableCell className="w-40 py-2 pr-5 text-right">{expandable(g) && <Toggle row={g} open={r.open} panelId={r.panelId} onToggle={() => toggle(g)} />}</TableCell>
                  </TableRow>,
                  r.open && (
                    <TableRow key={`${g.id}-detail`} id={r.panelId} className="border-line hover:bg-transparent">
                      <TableCell colSpan={6} className="whitespace-normal bg-chrome/60 p-0 shadow-[inset_0_1px_0_var(--line)]">
                        {details[g.id]}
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
                Total · {countLabel(rows.length, copy.people)}
                <Money cents={totalCents} className="text-[1.25rem]" />
              </span>
              <span className="font-normal text-muted-foreground">
                {owed === 0 ? "Nadie por pagar" : `${owed} por pagar`} · {countLabel(totalCount, copy.units)}
              </span>
            </p>
            <ul className="divide-y divide-line">
              {shown.map((g) => {
                const r = row(g, "stack");
                return (
                  <li key={g.id} className="flex flex-col gap-3 py-3">
                    <div className="flex items-center justify-between gap-3">
                      <Identity row={g} />
                      <PendingAmount row={g} until={until} />
                    </div>
                    <p className="text-muted-foreground tabular-nums">
                      {g.lastPaidOn ? `Último pago: ${r.lastPaid}` : r.lastPaid}
                      {g.count > 0 && ` · ${countLabel(g.count, copy.units)}`}
                    </p>
                    {(r.pay || expandable(g)) && (
                      <div className="flex gap-2">
                        {r.pay && <div className="flex min-w-0 flex-1 flex-col *:w-full">{r.pay}</div>}
                        {expandable(g) && <Toggle row={g} open={r.open} panelId={r.panelId} onToggle={() => toggle(g)} />}
                      </div>
                    )}
                    {r.open && (
                      <div id={r.panelId} className="-mx-4 bg-chrome/60 sm:-mx-6">
                        {details[g.id]}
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

const Dash = ({ unit }: { unit: string }) => (
  <>
    <span aria-hidden className="text-muted-foreground">–</span>
    <span className="sr-only">Sin {unit}</span>
  </>
);

function PendingAmount({ row, until }: { row: SettlementRow; until: string }) {
  if (row.pendingCents > 0) return <Money cents={row.pendingCents} className="text-[1.25rem] font-semibold" />;
  return (
    <span className="text-muted-foreground">
      {row.active ? "Nada pendiente" : "Sin deuda"}
      <span className="sr-only"> hasta el {formatDayLong(until)}</span>
    </span>
  );
}

function Identity({ row }: { row: SettlementRow }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <HolderAvatar name={row.name} activityId={row.id} className="size-11" />
      <span className="flex min-w-0 flex-wrap items-center gap-x-2 text-[1.0625rem] leading-snug font-semibold">
        {row.name}
        {!row.active && <Badge variant="muted">Desactivado</Badge>}
      </span>
    </div>
  );
}

/** Abre o cierra el detalle y el historial de la fila. */
function Toggle({ row, open, panelId, onToggle }: { row: SettlementRow; open: boolean; panelId: string; onToggle: () => void }) {
  return (
    <Button type="button" variant="outline" aria-expanded={open} aria-controls={open ? panelId : undefined} onClick={onToggle}>
      {open ? "Ocultar" : "Ver detalle"}
      <span className="sr-only"> de {row.name}</span>
      <ChevronDown aria-hidden className={cn("transition-transform motion-reduce:transition-none", open && "rotate-180")} />
    </Button>
  );
}
