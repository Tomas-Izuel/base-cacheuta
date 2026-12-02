"use client";

import { useState } from "react";
import { ChartNoAxesColumn } from "lucide-react";
import { Bar, BarChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { EXPENSE_CATEGORIES, EXPENSE_CATEGORY_LABELS } from "@/models/finance.schema";
import type { FinanceBucket, FinanceSummary } from "@/models/types";
import { activityTone } from "@/views/shared/activity-pill";
import { Money } from "@/views/shared/money";
import { CardHead, FIGURE } from "./card-head";
import { CATEGORY_STYLE } from "./categories";
import { bucketLabel, bucketTick, periodText } from "./period-text";
import { ResultWord } from "./results-view";

type Item = FinanceSummary["series"][number];
type Window = "day" | "week";

const PENDING = "var(--chart-pending)";

/** Una fila por tramo: ingreso por actividad arriba de la línea de base, egreso (negado, solo para dibujarlo) y lo por pagar abajo. */
function rowOf(item: Item) {
  const row: Record<string, number | string | Item> = { start: item.start, item };
  for (const i of item.incomeBy) row[`a${i.activityId}`] = i.cents;
  for (const e of item.expenseBy) row[`c-${e.category}`] = -e.cents;
  // Siempre presente: un tramo sin ninguna capa no tendría payload y recharts no mostraría su tooltip ("Sin movimientos").
  row.pending = -item.pendingGuideCents;
  return row;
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

function LegendGroup({ title, items }: { title: string; items: { key: string; color: string; name: string }[] }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1">
      <li className="font-semibold">{title}</li>
      {items.map((i) => (
        <li key={i.key} className="flex items-center gap-2 text-muted-foreground">
          <span aria-hidden className={swatch} style={{ background: i.color }} />
          {i.name}
        </li>
      ))}
    </ul>
  );
}

/** El tooltip lee el tramo tal cual llegó en `series`: ninguna cifra se calcula acá. */
function FlowTooltip({ active, payload, bucket, names }: { active?: boolean; payload?: readonly { payload?: { item: Item } }[]; bucket: FinanceBucket; names: Map<number | null, string | null> }) {
  const item = active ? payload?.[0]?.payload?.item : undefined;
  if (!item) return null;
  const empty = item.incomeCents === 0 && item.expenseCents === 0 && item.pendingGuideCents === 0;
  return (
    // Apilado bajo Hoy y Mes el desglose sube (la base del tooltip queda en la del gráfico, 96 px bajo su borde de arriba); en fila baja,
    // donde sigue la agenda. Así nunca cae bajo el borde de la pantalla.
    <div className="mt-24 grid min-w-56 -translate-y-full gap-1.5 rounded-xl border border-border bg-background p-3 text-base tabular-nums shadow-xl @4xl:mt-0 @4xl:translate-y-0">
      <p className="font-semibold">{bucketLabel(item.start, bucket)}</p>
      {empty && <p className="text-muted-foreground">Sin movimientos</p>}
      {item.incomeCents > 0 && (
        <>
          <p className="flex justify-between gap-4 font-semibold">
            Entró <Money cents={item.incomeCents} />
          </p>
          {item.incomeBy.map((i) => (
            <Line key={i.activityId} color={activityTone(i.activityId).dot} name={names.get(i.activityId) ?? ""} cents={i.cents} />
          ))}
        </>
      )}
      {item.expenseCents > 0 && (
        <>
          <p className="flex justify-between gap-4 pt-1 font-semibold">
            Salió <Money cents={item.expenseCents} />
          </p>
          {item.expenseBy.map((e) => (
            <Line key={e.category} color={CATEGORY_STYLE[e.category].color} name={EXPENSE_CATEGORY_LABELS[e.category]} cents={e.cents} />
          ))}
        </>
      )}
      {!empty && (
        <p className="flex justify-between gap-4 border-t border-line pt-1.5 font-semibold">
          Resultado <Money cents={item.resultCents} className={cn(item.resultCents < 0 ? "text-danger" : item.resultCents > 0 && "text-ok")} />
        </p>
      )}
      {item.pendingGuideCents > 0 && (
        <div className="border-t border-line pt-1.5 text-muted-foreground">
          <Line color={PENDING} name="Por pagar a guías" cents={item.pendingGuideCents} />
          <p>Se trabajó, todavía no se pagó.</p>
        </div>
      )}
    </div>
  );
}

/**
 * Ingresos y egresos de la tarjeta de Hoy: barras apiladas con signo. Arriba de la línea de base lo que entró, partido por
 * actividad; abajo lo que salió, partido por categoría, y al final lo que se trabajó y falta pagar a guías (gris, no es
 * egreso). Día y Semana vienen precargadas: cambiar de una a otra no navega. La cifra es el resultado de la ventana.
 */
export function FlowCard({ byDay, byWeek, className }: { byDay: FinanceSummary; byWeek: FinanceSummary; className?: string }) {
  const [tab, setTab] = useState<Window>("day");
  const s = tab === "day" ? byDay : byWeek;
  const { series, bucket } = s;

  const names = new Map(s.byActivity.map((a) => [a.activityId, a.activityName]));
  const activityIds = [...new Set(series.flatMap((x) => x.incomeBy.map((i) => i.activityId)))].sort((a, b) => a - b);
  const categories = EXPENSE_CATEGORIES.filter((c) => series.some((x) => x.expenseBy.some((e) => e.category === c)));
  const empty = s.incomeCents === 0 && s.expenseCents === 0 && s.pendingGuideCents === 0;
  const layer = { stackId: "flow", stroke: "var(--background)", strokeWidth: 2, radius: 4, isAnimationActive: false } as const;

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

        <div className="grid gap-3 @4xl:grid-cols-[auto_1fr] @4xl:items-end @4xl:gap-6">
          <div>
            <p>
              <ResultWord cents={s.resultCents} />
            </p>
            <Money cents={Math.abs(s.resultCents)} className={cn(FIGURE, "block")} />
            <p className="text-muted-foreground">{bucket === "week" ? `Últimas ${series.length} semanas` : `Últimos ${series.length} días`}</p>
          </div>

          <TabsContent value={tab} className="min-w-0">
            {empty ? (
              <p className="grid h-24 place-items-center rounded-xl bg-chrome text-center text-muted-foreground">Todavía no hay movimientos</p>
            ) : (
              <>
                <ChartContainer config={{}} className="aspect-auto h-24 w-full">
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
                    {activityIds.map((id) => (
                      <Bar key={`a${id}`} dataKey={`a${id}`} fill={activityTone(id).dot} {...layer} />
                    ))}
                    {categories.map((c) => (
                      <Bar key={c} dataKey={`c-${c}`} fill={CATEGORY_STYLE[c].color} {...layer} />
                    ))}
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
        </div>

        {/* Siempre a la vista: nombra cada capa de la ventana activa. El desglose de cada tramo va en el tooltip. */}
        {!empty && (
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            {activityIds.length > 0 && (
              <LegendGroup title="Entró" items={activityIds.map((id) => ({ key: `a${id}`, color: activityTone(id).dot, name: names.get(id) ?? "" }))} />
            )}
            {(categories.length > 0 || s.pendingGuideCents > 0) && (
              <LegendGroup
                title="Salió"
                items={[
                  ...categories.map((c) => ({ key: c, color: CATEGORY_STYLE[c].color, name: EXPENSE_CATEGORY_LABELS[c] })),
                  ...(s.pendingGuideCents > 0 ? [{ key: "pending", color: PENDING, name: "Por pagar a guías" }] : []),
                ]}
              />
            )}
          </div>
        )}
      </Tabs>
    </section>
  );
}
