import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDayLong } from "@/lib/dates";
import { percentText } from "@/lib/money";
import { cn } from "@/lib/utils";
import { PAYMENT_METHOD_LABELS } from "@/models/payments.schema";
import type { IncomeEntry, IncomeList, PaymentMethod, Period } from "@/models/types";
import { METHOD_ICONS } from "@/views/payments/method-icons";
import { ActivityPill } from "@/views/shared/activity-pill";
import { PageContainer } from "@/views/shared/page-container";
import { EmptyState } from "@/views/shared/empty-state";
import { Money } from "@/views/shared/money";
import { FilterSelect } from "./filter-select";
import { balanceHref } from "./hrefs";
import { formatCount, ListSummary } from "./list-summary";
import { Pager } from "./pager";

export type IncomeViewData = {
  period: Period;
  filters: { activityId: number | null; method: PaymentMethod | null; page: number };
  list: IncomeList;
  pageCount: number;
  /** Todas: un cobro puede ser de una actividad que ya no se usa. */
  activities: { id: number; name: string }[];
};

const PATH = "/balance/ingresos";

function Method({ entry }: { entry: IncomeEntry }) {
  const Icon = METHOD_ICONS[entry.method];
  return (
    <span className="inline-flex items-center gap-2">
      <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      <span>
        {PAYMENT_METHOD_LABELS[entry.method]}
        {entry.accountLabel && <span className="block text-muted-foreground">{entry.accountLabel}</span>}
      </span>
    </span>
  );
}

const Holder = ({ entry }: { entry: IncomeEntry }) => (
  <Link href={`/reservas/${entry.bookingId}`} className="font-semibold underline decoration-transparent hover:decoration-current">
    {entry.holderName}
  </Link>
);

const Voided = ({ reason }: { reason: string | null }) => (
  <span className="flex flex-wrap items-center gap-2">
    <Badge variant="danger">Anulado</Badge>
    <span>{reason}</span>
  </span>
);

/** Ingresos: los cobros de las reservas del período, con filtros, total del filtro y CSV. Solo lectura. */
export function IncomeView({ data }: { data: IncomeViewData }) {
  const { filters, list, pageCount, activities, period } = data;
  const keep = { actividad: filters.activityId, medio: filters.method };
  const query = (extra: Record<string, string | number | null>) => balanceHref(PATH, period, { ...keep, ...extra });
  const baseFor = (omit: keyof typeof keep) => balanceHref(PATH, period, { ...keep, [omit]: null });
  const filtered = filters.activityId !== null || filters.method !== null;

  return (
    <PageContainer className="pt-6 lg:pt-6">
      <div className="flex flex-wrap items-end gap-3">
        <FilterSelect
          label="Actividad"
          param="actividad"
          value={filters.activityId === null ? null : String(filters.activityId)}
          allLabel="Todas"
          options={activities.map((a) => ({ value: String(a.id), label: a.name }))}
          baseHref={baseFor("actividad")}
        />
        <FilterSelect
          label="Medio de pago"
          param="medio"
          value={filters.method}
          allLabel="Todos"
          options={Object.entries(PAYMENT_METHOD_LABELS).map(([value, label]) => ({ value, label }))}
          baseHref={baseFor("medio")}
        />
      </div>
      <p className="-mt-3 text-muted-foreground">Los ingresos se cargan al cobrar una reserva.</p>

      {list.items.length === 0 ? (
        <EmptyState
          action={
            filtered && (
              <Link href={balanceHref(PATH, period)} className={buttonVariants({ variant: "outline" })}>
                Quitar los filtros
              </Link>
            )
          }
        >
          No hay cobros en este período{filtered ? " con esos filtros" : ""}. Probá con otro período o con otro filtro.
        </EmptyState>
      ) : (
        <>
          <ListSummary csvHref={balanceHref("/api/balance/ingresos", period, keep)}>
            {formatCount(list.rows)} {list.rows === 1 ? "cobro" : "cobros"} · <Money cents={list.collectedCents} className="font-semibold" /> cobrado
          </ListSummary>

          <Table className="hidden md:table">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-11">Fecha</TableHead>
                <TableHead className="h-11">Actividad</TableHead>
                <TableHead className="h-11">Titular</TableHead>
                <TableHead className="h-11">Medio</TableHead>
                <TableHead className="h-11 text-right">Descuento</TableHead>
                <TableHead className="h-11 text-right">Cobrado</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.items.map((e) => (
                <TableRow key={e.paymentId} className={cn(e.voided && "text-muted-foreground")}>
                  <TableCell className="whitespace-normal">{formatDayLong(e.date)}</TableCell>
                  <TableCell>{e.voided ? e.activityName : <ActivityPill activityId={e.activityId} name={e.activityName} />}</TableCell>
                  <TableCell className="whitespace-normal">
                    <Holder entry={e} />
                    {e.voided && <Voided reason={e.voidReason} />}
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <Method entry={e} />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {e.discountCents > 0 ? (
                      <>
                        <Money cents={e.discountCents} />
                        <span className="block text-muted-foreground">{percentText(e.discountCents, e.coveredCents)}</span>
                      </>
                    ) : (
                      "–"
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    <Money cents={e.collectedCents} className={cn("font-semibold", e.voided && "font-normal line-through")} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <ul className="md:hidden">
            {list.items.map((e) => (
              <li key={e.paymentId} className={cn("flex flex-col gap-1 border-t border-line py-3", e.voided && "text-muted-foreground")}>
                <p className="flex items-baseline justify-between gap-3">
                  <span>{formatDayLong(e.date)}</span>
                  <Money cents={e.collectedCents} className={cn("text-[1.0625rem] font-semibold", e.voided && "font-normal line-through")} />
                </p>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <Holder entry={e} />
                  <ActivityPill activityId={e.activityId} name={e.activityName} />
                </p>
                <Method entry={e} />
                {e.discountCents > 0 && (
                  <p>
                    Con <Money cents={e.discountCents} /> de descuento
                  </p>
                )}
                {e.voided && <Voided reason={e.voidReason} />}
              </li>
            ))}
          </ul>

          <Pager page={filters.page} pageCount={pageCount} hrefFor={(page) => query({ pagina: page > 1 ? page : null })} />
        </>
      )}
    </PageContainer>
  );
}
