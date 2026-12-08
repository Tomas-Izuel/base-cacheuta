import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDayLong } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_LABELS } from "@/models/finance.schema";
import type { ExpenseCategory, ExpenseEntry, ExpenseList, Period } from "@/models/types";
import { PageContainer } from "@/views/shared/page-container";
import { EmptyState } from "@/views/shared/empty-state";
import { Money } from "@/views/shared/money";
import { CategoryLabel } from "./categories";
import { FilterSelect } from "./filter-select";
import { balanceHref } from "./hrefs";
import { formatCount, ListSummary } from "./list-summary";
import { Pager } from "./pager";
import { VoidExpenseButton } from "./void-expense-button";

export type ExpensesViewData = {
  period: Period;
  activities: { id: number; name: string }[];
  /** `activityId` 0 son los gastos generales, sin actividad. */
  filters: { category: ExpenseCategory | null; activityId: number | null; page: number };
  list: ExpenseList;
  pageCount: number;
};

const PATH = "/balance/egresos";

function Detail({ entry }: { entry: ExpenseEntry }) {
  return (
    <>
      {entry.source !== "expense" ? (
        <>
          {entry.source === "guide_payment" ? "Pago a guía" : "Comisión de folletero"}
          {entry.payeeName ? `: ${entry.payeeName}` : ""}
          {entry.payeeAccount && <span className="block text-muted-foreground">Transferencia a {entry.payeeAccount}</span>}
          <Link href="/guias/liquidacion" className="block font-semibold underline">
            Ver en Liquidación
          </Link>
        </>
      ) : (
        entry.detail ?? <span className="text-muted-foreground">Sin detalle</span>
      )}
      {entry.voided && (
        <span className="mt-1 flex flex-wrap items-center gap-2">
          <Badge variant="danger">Anulado</Badge>
          <span>{entry.voidReason}</span>
        </span>
      )}
    </>
  );
}

const activityName = (entry: ExpenseEntry) => entry.activityName ?? "General";

/** Egresos: gastos cargados y pagos a guías y folleteros del período. Se carga acá; solo los cargados a mano se anulan acá. */
export function ExpensesView({ data }: { data: ExpensesViewData }) {
  const { filters, list, pageCount, activities, period } = data;
  const keep = { categoria: filters.category, actividad: filters.activityId };
  const baseFor = (omit: keyof typeof keep) => balanceHref(PATH, period, { ...keep, [omit]: null });
  const filtered = filters.category !== null || filters.activityId !== null;

  return (
    <PageContainer className="pt-6 lg:pt-6">
      <div className="flex flex-wrap items-end gap-3">
        <FilterSelect
          label="Categoría"
          param="categoria"
          value={filters.category}
          allLabel="Todas"
          options={EXPENSE_CATEGORIES.map((value) => ({ value, label: EXPENSE_CATEGORY_LABELS[value] }))}
          baseHref={baseFor("categoria")}
        />
        <FilterSelect
          label="Actividad"
          param="actividad"
          value={filters.activityId === null ? null : String(filters.activityId)}
          allLabel="Todas"
          options={[{ value: "0", label: "General (sin actividad)" }, ...activities.map((a) => ({ value: String(a.id), label: a.name }))]}
          baseHref={baseFor("actividad")}
        />
      </div>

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
          No hay egresos en este período{filtered ? " con esos filtros" : ""}. Probá con otro período, o cargá un egreso con el botón de arriba.
        </EmptyState>
      ) : (
        <>
          <ListSummary csvHref={balanceHref("/api/balance/egresos", period, keep)}>
            {formatCount(list.rows)} {list.rows === 1 ? "egreso" : "egresos"} · <Money cents={list.amountCents} className="font-semibold" />
          </ListSummary>

          <Table className="hidden md:table">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="h-11">Fecha</TableHead>
                <TableHead className="h-11">Categoría</TableHead>
                <TableHead className="h-11">Detalle</TableHead>
                <TableHead className="h-11">Actividad</TableHead>
                <TableHead className="h-11 text-right">Monto</TableHead>
                <TableHead className="h-11">
                  <span className="sr-only">Acción</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.items.map((e) => (
                <TableRow key={`${e.source}-${e.sourceId}-${e.activityId ?? 0}`} className={cn(e.voided && "text-muted-foreground")}>
                  <TableCell className="whitespace-normal">{formatDayLong(e.date)}</TableCell>
                  <TableCell>
                    <CategoryLabel category={e.category} />
                  </TableCell>
                  <TableCell className="max-w-72 whitespace-normal">
                    <Detail entry={e} />
                  </TableCell>
                  <TableCell>{activityName(e)}</TableCell>
                  <TableCell className="text-right">
                    <Money cents={e.amountCents} className={cn("font-semibold", e.voided && "font-normal line-through")} />
                  </TableCell>
                  <TableCell className="text-right">
                    {e.source === "expense" && !e.voided && <VoidExpenseButton id={e.sourceId} amountCents={e.amountCents} date={e.date} />}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <ul className="md:hidden">
            {list.items.map((e) => (
              <li key={`${e.source}-${e.sourceId}-${e.activityId ?? 0}`} className={cn("flex flex-col gap-1.5 border-t border-line py-3", e.voided && "text-muted-foreground")}>
                <p className="flex items-baseline justify-between gap-3">
                  <span>{formatDayLong(e.date)}</span>
                  <Money cents={e.amountCents} className={cn("text-[1.0625rem] font-semibold", e.voided && "font-normal line-through")} />
                </p>
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <CategoryLabel category={e.category} />
                  <span>{activityName(e)}</span>
                </p>
                <p>
                  <Detail entry={e} />
                </p>
                {e.source === "expense" && !e.voided && (
                  <div>
                    <VoidExpenseButton id={e.sourceId} amountCents={e.amountCents} date={e.date} />
                  </div>
                )}
              </li>
            ))}
          </ul>

          <Pager page={filters.page} pageCount={pageCount} hrefFor={(page) => balanceHref(PATH, period, { ...keep, pagina: page > 1 ? page : null })} />
        </>
      )}
    </PageContainer>
  );
}
