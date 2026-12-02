"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatMoney } from "@/lib/money";
import type { FinanceBucket, FinanceSummary } from "@/models/types";

const config = {
  income: { label: "Entró", color: "var(--chart-income)" },
  expense: { label: "Salió", color: "var(--chart-expense)" },
} satisfies ChartConfig;

// Los tramos son días, semanas (arrancan el lunes) o meses según el largo del período.
const tick = (start: string, bucket: FinanceBucket) =>
  new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", ...(bucket === "month" ? { month: "short", year: "2-digit" } : { day: "numeric", month: "short" }) })
    .format(new Date(`${start}T12:00:00Z`))
    .replace(".", "");
const full = (start: string, bucket: FinanceBucket) => {
  const text = new Intl.DateTimeFormat("es-AR", { timeZone: "UTC", ...(bucket === "month" ? { month: "long", year: "numeric" } : { day: "numeric", month: "long" }) }).format(
    new Date(`${start}T12:00:00Z`),
  );
  return bucket === "week" ? `Semana del ${text}` : text;
};

/** Barras agrupadas entró / salió. Las cifras salen de `series` tal cual; el eje y el tooltip solo las escriben. */
export function DailyChart({ series, bucket, description }: { series: FinanceSummary["series"]; bucket: FinanceBucket; description: string }) {
  const data = series.map((s) => ({ start: s.start, label: tick(s.start, bucket), income: s.incomeCents, expense: s.expenseCents }));

  return (
    <ChartContainer config={config} className="aspect-auto h-72 w-full text-sm" role="img" aria-label={description}>
      <BarChart data={data} barCategoryGap="22%" barGap={2} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--line)" />
        <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={28} tick={{ fontSize: 14 }} />
        <YAxis width={84} tickLine={false} axisLine={false} tickCount={5} tickFormatter={formatMoney} tick={{ fontSize: 14 }} />
        <ChartTooltip
          cursor={{ fill: "var(--chrome)" }}
          content={
            <ChartTooltipContent
              className="text-base"
              labelFormatter={(_, payload) => full(payload?.[0]?.payload?.start ?? "", bucket)}
              formatter={(value, name) => (
                <span className="flex w-full items-center justify-between gap-4 tabular-nums">
                  <span className="flex items-center gap-2">
                    <span aria-hidden className="size-3 rounded-[3px]" style={{ background: `var(--color-${name})` }} />
                    {config[name as keyof typeof config].label}
                  </span>
                  <span className="font-semibold">{formatMoney(Number(value))}</span>
                </span>
              )}
            />
          }
        />
        <Bar dataKey="income" fill="var(--color-income)" radius={[3, 3, 0, 0]} />
        <Bar dataKey="expense" fill="var(--color-expense)" radius={[3, 3, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}
