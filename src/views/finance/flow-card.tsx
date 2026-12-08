"use client";

import { useState } from "react";
import { ChartNoAxesColumn } from "lucide-react";
import { Bar, BarChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { EXPENSE_CATEGORY_LABELS } from "@/models/finance.schema";
import type { FinanceBucket, FinanceSummary } from "@/models/types";
import { activityTone } from "@/views/shared/activity-pill";
import { Money } from "@/views/shared/money";
import { CardHead, FIGURE } from "./card-head";
import { CATEGORY_STYLE } from "./categories";
import { bucketLabel, bucketTick, periodText } from "./period-text";
import { ResultWord } from "./results-view";

type Item = FinanceSummary["series"][number];
type Window = "day" | "week";

const INCOME = "var(--chart-income)";
const EXPENSE = "var(--chart-expense)";
const PENDING = "var(--chart-pending)";
// Cuántos renglones por columna del tooltip: el resto se cuenta ("y 3 más"), así no tapa media agenda.
const TOP = 5;

/** Una fila por tramo: tres capas, no quince. Lo que entró arriba de la línea de base; lo que salió (negado, solo para dibujarlo) y lo por pagar abajo. */
function rowOf(item: Item) {
  // `pending` siempre presente: un tramo sin ninguna capa no tendría payload y recharts no mostraría su tooltip ("Sin movimientos").
  return { start: item.start, item, income: item.incomeCents, expense: -item.expenseCents, pending: -item.pendingCents };
}

const swatch = "size-3 shrink-0 rounded-[3px]";

function Line({ color, name, cents }: { color: string; name: string; cents: number }) {
  return (
    <p className="flex items-center justify-between gap-4">
      <span className="flex items-center gap-2">
        <span aria-hidden className={swatch} style={{ background: color }} />
        {name}
      </span>
      <Money cents={cents} className="font-semibold" />
    </p>
  );
}

/** Una columna del tooltip: el total y las `TOP` capas mayores; ordenar no es sumar. */
function Column({ title, cents, lines }: { title: string; cents: number; lines: { key: string | number; color: string; name: string; cents: number }[] }) {
  const sorted = [...lines].sort((a, b) => b.cents - a.cents);
  const rest = sorted.length - TOP;
  return (
    <div className="grid content-start gap-1.5">
      <p className="flex justify-between gap-4 font-semibold">
        {title} <Money cents={cents} />
      </p>
      {sorted.slice(0, TOP).map((l) => (
        <Line key={l.key} color={l.color} name={l.name} cents={l.cents} />
      ))}
      {rest > 0 && <p className="text-muted-foreground">y {rest} más</p>}
    </div>
  );
}

/** El tooltip lee el tramo tal cual llegó en `series`: ninguna cifra se calcula acá. */
function FlowTooltip({ active, payload, bucket, names }: { active?: boolean; payload?: readonly { payload?: { item: Item } }[]; bucket: FinanceBucket; names: Map<number | null, string | null> }) {
  const item = active ? payload?.[0]?.payload?.item : undefined;
  if (!item) return null;
  const empty = item.incomeCents === 0 && item.expenseCents === 0 && item.pendingCents === 0;
  return (
    // Apilado bajo Hoy y Mes el desglose sube (la base del tooltip queda en la del gráfico, 128 px bajo su borde de arriba); en fila baja,
    // donde sigue la agenda. Así nunca cae bajo el borde de la pantalla.
    <div className="mt-32 grid min-w-56 -translate-y-full gap-2 rounded-xl border border-border bg-background p-3 text-base tabular-nums shadow-xl @4xl:mt-0 @4xl:translate-y-0">
      <p className="font-semibold">{bucketLabel(item.start, bucket)}</p>
      {empty && <p className="text-muted-foreground">Sin movimientos</p>}
      {(item.incomeCents > 0 || item.expenseCents > 0) && (
        <div className={cn("grid gap-x-6 gap-y-2", item.incomeCents > 0 && item.expenseCents > 0 && "grid-cols-2")}>
          {item.incomeCents > 0 && (
            <Column title="Entró" cents={item.incomeCents} lines={item.incomeBy.map((i) => ({ key: i.activityId, color: activityTone(i.activityId).dot, name: names.get(i.activityId) ?? "", cents: i.cents }))} />
          )}
          {item.expenseCents > 0 && (
            <Column title="Salió" cents={item.expenseCents} lines={item.expenseBy.map((e) => ({ key: e.category, color: CATEGORY_STYLE[e.category].color, name: EXPENSE_CATEGORY_LABELS[e.category], cents: e.cents }))} />
          )}
        </div>
      )}
      {!empty && (
        <p className="flex justify-between gap-4 border-t border-line pt-1.5 font-semibold">
          Resultado <Money cents={item.resultCents} className={cn(item.resultCents < 0 ? "text-danger" : item.resultCents > 0 && "text-ok")} />
        </p>
      )}
      {item.pendingCents > 0 && (
        <div className="border-t border-line pt-1.5 text-muted-foreground">
          <Line color={PENDING} name="Por pagar a guías y folleteros" cents={item.pendingCents} />
          <p>Se trabajó, todavía no se pagó.</p>
        </div>
      )}
    </div>
  );
}

/**
 * Ingresos y egresos de la tarjeta de Hoy: barras apiladas con signo, en tres capas. Arriba de la línea de base lo que
 * entró; abajo lo que salió y, al final, lo que se trabajó o se debe en comisiones y falta pagar a guías y folleteros (gris, no es egreso). El desglose por
 * actividad y categoría vive solo en el tooltip. Día y Semana vienen precargadas: cambiar de una a otra no navega.
 * La cifra es el resultado de la ventana.
 */
export function FlowCard({ byDay, byWeek, className }: { byDay: FinanceSummary; byWeek: FinanceSummary; className?: string }) {
  const [tab, setTab] = useState<Window>("day");
  const s = tab === "day" ? byDay : byWeek;
  const { series, bucket } = s;

  const names = new Map(s.byActivity.map((a) => [a.activityId, a.activityName]));
  const empty = s.incomeCents === 0 && s.expenseCents === 0 && s.pendingCents === 0;
  // Sin trazo blanco (se comía la mitad de cada barra fina); un tramo en cero no se dibuja, uno chico no desaparece.
  const layer = { stackId: "flow", strokeWidth: 0, radius: 2, isAnimationActive: false, minPointSize: (v: number | null | undefined) => (v ? 2 : 0) } as const;

  return (
    <section aria-label="Ingresos y egresos" className={cn("surface rounded-2xl p-4", className)}>
      <Tabs value={tab} onValueChange={(v) => setTab(v as Window)} className="gap-3">
        <CardHead
          icon={ChartNoAxesColumn}
          aside={
            <TabsList aria-label="Período del gráfico" className="gap-0 rounded-full bg-chrome p-1 group-data-horizontal/tabs:h-auto">
              {(["day", "week"] as const).map((w) => (
                <TabsTrigger
                  key={w}
                  value={w}
                  className="h-11 min-w-16 rounded-full border-0 px-3 font-medium text-muted-foreground data-active:bg-background data-active:text-foreground data-active:shadow-[0_1px_3px_rgb(31_35_40/0.18)]">
                  {w === "day" ? "Día" : "Semana"}
                </TabsTrigger>
              ))}
            </TabsList>
          }>
          Ingresos y egresos
        </CardHead>

        <div>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <ResultWord cents={s.resultCents} />
            <span className="text-muted-foreground">{bucket === "week" ? `Últimas ${series.length} semanas` : `Últimos ${series.length} días`}</span>
          </p>
          <Money cents={Math.abs(s.resultCents)} compact className={cn(FIGURE, "block")} />
        </div>

          <TabsContent value={tab} className="min-w-0">
            {empty ? (
              <p className="grid h-32 place-items-center rounded-xl bg-chrome text-center text-muted-foreground">Todavía no hay movimientos</p>
            ) : (
              <>
                <ChartContainer config={{}} className="aspect-auto h-32 w-full">
                  <BarChart data={series.map(rowOf)} stackOffset="sign" barCategoryGap="14%" margin={{ top: 4, right: 0, bottom: 4, left: 0 }}>
                    <XAxis dataKey="start" hide />
                    <YAxis hide />
                    <ChartTooltip
                      cursor={{ fill: "var(--chrome)", radius: 6 }}
                      allowEscapeViewBox={{ x: false, y: true }}
                      position={{ y: 0 }}
                      wrapperStyle={{ zIndex: 30, outline: "none" }}
                      content={<FlowTooltip bucket={bucket} names={names} />}
                    />
                    <ReferenceLine y={0} stroke="var(--input)" strokeWidth={1} />
                    <Bar dataKey="income" fill={INCOME} {...layer} />
                    <Bar dataKey="expense" fill={EXPENSE} {...layer} />
                    <Bar dataKey="pending" fill={PENDING} {...layer} />
                  </BarChart>
                </ChartContainer>
                <p className="mt-1 flex items-center justify-between gap-3 whitespace-nowrap text-muted-foreground tabular-nums">
                  <span>{bucketTick(series[0].start, bucket)}</span>
                  <span>{bucketTick(series[series.length - 1].start, bucket)}</span>
                </p>
                {/* El gráfico no se lee con lector de pantalla tramo por tramo: esta tabla trae las mismas cifras. */}
                <div className="sr-only">
                  <table>
                    <caption>{periodText({ from: s.from, to: s.to })}</caption>
                    <thead>
                      <tr>
                        <th scope="col">Tramo</th>
                        <th scope="col">Entró</th>
                        <th scope="col">Salió</th>
                        <th scope="col">Resultado</th>
                      </tr>
                    </thead>
                    <tbody>
                      {series.map((x) => (
                        <tr key={x.start}>
                          <th scope="row">{bucketLabel(x.start, bucket)}</th>
                          <td>{formatMoney(x.incomeCents)}</td>
                          <td>{formatMoney(x.expenseCents)}</td>
                          <td>{formatMoney(x.resultCents)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </TabsContent>

        {/* Siempre a la vista, en una línea: nombra las tres capas. El desglose de cada tramo va en el tooltip. */}
        {!empty && (
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-1">
            {[
              { color: INCOME, name: "Entró" },
              { color: EXPENSE, name: "Salió" },
              ...(s.pendingCents > 0 ? [{ color: PENDING, name: "Por pagar a guías y folleteros" }] : []),
            ].map((l) => (
              <li key={l.name} className="flex items-center gap-2 text-muted-foreground">
                <span aria-hidden className={swatch} style={{ background: l.color }} />
                {l.name}
              </li>
            ))}
          </ul>
        )}
      </Tabs>
    </section>
  );
}
