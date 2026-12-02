"use client";

import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatMoney, formatMoneyCompact } from "@/lib/money";
import type { FinanceBucket, FinanceSummary } from "@/models/types";
import { bucketLabel, bucketTick } from "./period-text";

const config = {
  income: { label: "Entró", color: "var(--chart-income)" },
  expense: { label: "Salió", color: "var(--chart-expense)" },
} satisfies ChartConfig;

/** Barras de lo que entró y una línea suave con puntos de lo que salió, por tramo. Las cifras salen de `series` tal cual; el eje y el tooltip solo las escriben. */
export function DailyChart({ series, bucket, description }: { series: FinanceSummary["series"]; bucket: FinanceBucket; description: string }) {
  const data = series.map((s) => ({ start: s.start, label: bucketTick(s.start, bucket), income: s.incomeCents, expense: s.expenseCents }));

  return (
    <>
      <ChartContainer config={config} className="aspect-auto h-72 w-full text-sm" role="img" aria-label={description}>
        <ComposedChart data={data} barCategoryGap="22%" margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={28} tick={{ fontSize: 14 }} />
          <YAxis width={56} tickLine={false} axisLine={false} tickCount={5} tickFormatter={formatMoneyCompact} tick={{ fontSize: 14 }} />
          <ChartTooltip
            cursor={{ fill: "var(--chrome)" }}
            content={
              <ChartTooltipContent
                className="text-base"
                labelFormatter={(_, payload) => bucketLabel(payload?.[0]?.payload?.start ?? "", bucket)}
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
          <Bar dataKey="income" fill="var(--color-income)" radius={[4, 4, 0, 0]} />
          <Line
            dataKey="expense"
            type="monotone"
            stroke="var(--color-expense)"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: "var(--color-expense)", stroke: "var(--background)", strokeWidth: 1.5 }}
            activeDot={{ r: 6, stroke: "var(--background)", strokeWidth: 2 }}
          />
        </ComposedChart>
      </ChartContainer>
      {/* El texto va en el tono del dibujo oscurecido (AA sobre blanco); el marcador, en el tono puro. */}
      <p aria-hidden className="mt-3 flex justify-center gap-6 font-medium">
        <span className="inline-flex items-center gap-2" style={{ color: "color-mix(in oklab, var(--chart-income) 60%, black)" }}>
          <span className="size-3 rounded-[3px] bg-chart-income" />
          Entró
        </span>
        <span className="inline-flex items-center gap-2" style={{ color: "color-mix(in oklab, var(--chart-expense) 60%, black)" }}>
          <span className="h-0.5 w-4 rounded-full bg-chart-expense" />
          Salió
        </span>
      </p>
    </>
  );
}
