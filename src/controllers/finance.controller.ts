// Balance: lecturas de resultados, ingresos y egresos, y los dos CSV. Todo es solo admin.
// Recibe los searchParams crudos de la página (o de la URL del CSV) y normaliza período, filtros y
// página en un solo lugar: un parámetro malo se ignora, nunca es un error. Acá no se suma plata:
// los totales vienen de la base; `pageCount` es la única cuenta (y no es plata).
import "server-only";
import { csvDate, csvMoney, toCsv } from "@/lib/csv";
import { todayInArgentina } from "@/lib/dates";
import { periodPresets, resolvePeriod } from "@/lib/period";
import * as finance from "@/models/finance.model";
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_LABELS } from "@/models/finance.schema";
import { PAYMENT_METHOD_LABELS } from "@/models/payments.schema";
import * as settings from "@/models/settings.model";
import type { ExpenseCategory, ExpenseEntry, ExpenseList, IncomeList, PaymentMethod } from "@/models/types";
import { requireRole } from "./session.controller";

const PAGE_SIZE = 50;

/** Los `searchParams` de una página (ya resueltos) o de una URL. */
export type BalanceQuery = Record<string, string | string[] | undefined>;

const param = (query: BalanceQuery, key: string) => {
  const v = query[key];
  return Array.isArray(v) ? v[0] : v;
};

/** Id entero desde la dirección; null si falta o no es un número. */
function idParam(query: BalanceQuery, key: string): number | null {
  const v = param(query, key);
  return v && /^\d{1,9}$/.test(v) ? Number(v) : null;
}

const oneOf = <T extends string>(values: readonly T[], v: string | undefined): T | null => values.find((x) => x === v) ?? null;

const METHODS = Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[];

// Hoy, los atajos y el formulario de egreso los lee el layout (getBalanceFrame); las pantallas solo el período.
const periodOf = (query: BalanceQuery) => resolvePeriod(param(query, "desde"), param(query, "hasta"));

/** Una página; si piden una más allá de la última, la última (una segunda lectura solo en ese caso). */
async function paged<L extends { rows: number }>(load: (offset: number) => Promise<L>, requested: number) {
  let page = requested;
  let list = await load((page - 1) * PAGE_SIZE);
  const pageCount = Math.max(1, Math.ceil(list.rows / PAGE_SIZE));
  if (page > pageCount) {
    page = pageCount;
    list = await load((page - 1) * PAGE_SIZE);
  }
  return { list, page, pageCount };
}

const pageParam = (query: BalanceQuery) => idParam(query, "pagina") || 1;

const incomeFilters = (query: BalanceQuery) => ({
  // 0 no es una actividad: los cobros siempre tienen una.
  activityId: idParam(query, "actividad") || null,
  method: oneOf(METHODS, param(query, "medio")),
});

// 0 = gastos generales (sin actividad).
const expenseFilters = (query: BalanceQuery) => ({
  activityId: idParam(query, "actividad"),
  category: oneOf<ExpenseCategory>(EXPENSE_CATEGORIES, param(query, "categoria")),
});

const toOption = ({ id, name }: { id: number; name: string }) => ({ id, name });

/** Lo que no cambia con el período: hoy, los atajos y las actividades activas del formulario de egreso. Lo lee el layout de Balance. */
export async function getBalanceFrame() {
  await requireRole("admin");
  const [seasons, activities] = await Promise.all([settings.listSeasons(), settings.listActivities()]);
  return { today: todayInArgentina(), presets: periodPresets(seasons), activities: activities.filter((a) => a.active).map(toOption) };
}

/** Resultados: el resumen del período, de una actividad si piden una (`actividad`; 0 o inválido = todas). `activities` son todas, para el filtro. */
export async function getBalance(query: BalanceQuery) {
  await requireRole("admin");
  const activityId = idParam(query, "actividad") || null;
  const [summary, activities] = await Promise.all([finance.financeSummary(periodOf(query), activityId), settings.listActivities()]);
  return { summary, activityId, activities: activities.map(toOption) };
}

/** Desempeño de las promos en el período (`desde` / `hasta`, como las otras pestañas). */
export async function getPromoPerformance(query: BalanceQuery) {
  await requireRole("admin");
  const period = periodOf(query);
  return { period, promos: await finance.promoPerformance(period) };
}

/** Ingresos: la página pedida más el total del filtro entero. `activities` son todas, para el filtro. */
export async function getIncome(query: BalanceQuery) {
  await requireRole("admin");
  const period = periodOf(query);
  const activities = await settings.listActivities();
  const { activityId, method } = incomeFilters(query);
  const { list, page, pageCount } = await paged(
    (offset) => finance.incomeList({ period, activityId, method, limit: PAGE_SIZE, offset }),
    pageParam(query),
  );
  return { period, filters: { activityId, method, page }, list, pageCount, activities: activities.map(toOption) };
}

/** Egresos: `filters.activityId` null = todas, 0 = generales. `activities` son las activas, para el formulario. */
export async function getExpenses(query: BalanceQuery) {
  await requireRole("admin");
  const period = periodOf(query);
  const activities = await settings.listActivities();
  const { activityId, category } = expenseFilters(query);
  const { list, page, pageCount } = await paged(
    (offset) => finance.expenseList({ period, category, activityId, limit: PAGE_SIZE, offset }),
    pageParam(query),
  );
  return {
    period,
    filters: { category, activityId, page },
    list,
    pageCount,
    activities: activities.filter((a) => a.active).map(toOption),
  };
}

// Los CSV llevan los mismos filtros que la tabla, sin paginar y sin los anulados, así la suma de la
// columna de plata en Excel da lo que muestra la pantalla. El nombre del archivo lleva solo el período.
export async function incomeCsv(query: BalanceQuery): Promise<{ filename: string; body: string }> {
  await requireRole("admin");
  const period = periodOf(query);
  const list: IncomeList = await finance.incomeList({ period, ...incomeFilters(query), limit: null, offset: 0 });
  return {
    filename: `ingresos-${period.from}-a-${period.to}.csv`,
    body: toCsv(
      ["Fecha", "Actividad", "Titular", "Reserva", "Medio", "Cuenta", "Cubre", "Descuento", "Cobrado"],
      list.items
        .filter((e) => !e.voided)
        .map((e) => [
          csvDate(e.date),
          e.activityName,
          e.holderName,
          String(e.bookingId),
          PAYMENT_METHOD_LABELS[e.method],
          e.accountLabel ?? "",
          csvMoney(e.coveredCents),
          csvMoney(e.discountCents),
          csvMoney(e.collectedCents),
        ]),
    ),
  };
}

const PAYEE_PREFIX = { guide_payment: "Pago a guía", promoter_payment: "Comisión de folletero" } as const;

/** El detalle del egreso: a mano, el texto libre; un pago a guía o folletero, a quién y, si fue por transferencia, a qué cuenta. */
function expenseDetail(e: ExpenseEntry): string {
  if (e.source === "expense") return e.detail ?? "";
  return `${PAYEE_PREFIX[e.source]}: ${e.payeeName ?? ""}${e.payeeAccount ? ` · Transferencia a ${e.payeeAccount}` : ""}`;
}

export async function expensesCsv(query: BalanceQuery): Promise<{ filename: string; body: string }> {
  await requireRole("admin");
  const period = periodOf(query);
  const list: ExpenseList = await finance.expenseList({ period, ...expenseFilters(query), limit: null, offset: 0 });
  return {
    filename: `egresos-${period.from}-a-${period.to}.csv`,
    body: toCsv(
      ["Fecha", "Categoría", "Detalle", "Actividad", "Monto"],
      list.items
        .filter((e) => !e.voided)
        .map((e) => [
          csvDate(e.date),
          EXPENSE_CATEGORY_LABELS[e.category],
          expenseDetail(e),
          e.activityName ?? "General",
          csvMoney(e.amountCents),
        ]),
    ),
  };
}
