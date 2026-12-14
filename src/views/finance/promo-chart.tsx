"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";

const config = {
  previous: { label: "Período anterior", color: "var(--muted-foreground)" },
  without: { label: "Sin promo", color: "var(--chart-pending)" },
  with: { label: "Con promo", color: "var(--chart-3)" },
} satisfies ChartConfig;

/**
 * Personas en las actividades de la promo: el período anterior, y este período partido en sin promo y con promo.
 * Los tres números llegan de la base tal cual; el dibujo solo los apila. La descripción dice los tres para quien no ve el gráfico.
 */
export function PromoChart({ previous, without, withPromo, description }: { previous: number; without: number; withPromo: number; description: string }) {
  const data = [
    { label: "Período anterior", previous },
    { label: "Este período", without, with: withPromo },
  ];
  return (
    <>
      <ChartContainer config={config} className="aspect-auto h-56 w-full text-base" role="img" aria-label={description}>
        <BarChart data={data} barCategoryGap="30%" margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fontSize: 16 }} />
          <YAxis width={40} tickLine={false} axisLine={false} allowDecimals={false} tick={{ fontSize: 16 }} />
          <ChartTooltip cursor={{ fill: "var(--chrome)" }} content={<ChartTooltipContent className="text-base" hideLabel />} />
          <Bar dataKey="previous" stackId="people" fill="var(--color-previous)" />
          <Bar dataKey="without" stackId="people" fill="var(--color-without)" />
          <Bar dataKey="with" stackId="people" fill="var(--color-with)" />
        </BarChart>
      </ChartContainer>
      <ul aria-hidden className="mt-3 flex flex-wrap justify-center gap-x-6 gap-y-1 font-medium tabular-nums">
        {(Object.keys(config) as (keyof typeof config)[]).map((key) => (
          <li key={key} className="inline-flex items-center gap-2">
            <span className="size-3 rounded-[3px]" style={{ background: `var(--color-${key})` }} />
            {config[key].label} {{ previous, without, with: withPromo }[key]}
          </li>
        ))}
      </ul>
    </>
  );
}
