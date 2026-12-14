"use client";

import { Suspense } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { PeriodPreset } from "@/lib/period";
import { resolvePeriod } from "@/lib/period";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
import { SegmentedNav } from "@/views/shared/segmented-nav";
import { AddExpenseDialog } from "./add-expense-dialog";
import { balanceHref } from "./hrefs";
import { PeriodBar } from "./period-bar";

const TABS = { results: "/balance", income: "/balance/ingresos", expenses: "/balance/egresos", promos: "/balance/promos" } as const;
// Los filtros de cada pestaña que sobreviven al cambiar el período.
const FILTERS = { results: ["actividad"], income: ["actividad", "medio"], expenses: ["categoria", "actividad"], promos: [] } as const;

function Chrome({ today, presets, activities }: BalanceChromeProps) {
  const pathname = usePathname();
  const params = useSearchParams();
  const current = pathname.endsWith("/ingresos") ? "income" : pathname.endsWith("/egresos") ? "expenses" : pathname.endsWith("/promos") ? "promos" : "results";
  const period = resolvePeriod(params.get("desde") ?? undefined, params.get("hasta") ?? undefined);
  const keep = Object.fromEntries(FILTERS[current].map((name) => [name, params.get(name)]));

  return (
    <PageContainer className="pb-0">
      {/* "Cargar egreso" en las tres pestañas: el encabezado no cambia de alto al pasar de una a otra. */}
      <PageHeader title="Balance" action={<AddExpenseDialog activities={activities} today={today} />} />
      {/* Cuatro pestañas no entran en 360 px: en celular la fila se desliza, como la de Ajustes. */}
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 [&>nav]:max-w-none">
        <SegmentedNav
          label="Balance"
          current={current}
          itemClassName="px-2 sm:px-5"
          items={[
            { key: "results", href: balanceHref(TABS.results, period), label: "Resultados" },
            { key: "income", href: balanceHref(TABS.income, period), label: "Ingresos" },
            { key: "expenses", href: balanceHref(TABS.expenses, period), label: "Egresos" },
            { key: "promos", href: balanceHref(TABS.promos, period), label: "Promos" },
          ]}
        />
      </div>
      <PeriodBar path={TABS[current]} period={period} presets={presets} today={today} keep={keep} />
    </PageContainer>
  );
}

export type BalanceChromeProps = { today: string; presets: PeriodPreset[]; activities: { id: number; name: string }[] };

/**
 * Lo que no cambia entre Resultados, Ingresos, Egresos y Promos ni al cambiar el período: título, "Cargar egreso", pestañas y
 * atajos. Cuelga del layout de Balance, así no se vuelve a montar y solo cambia el cuerpo. El período sale de la dirección.
 */
export function BalanceChrome(props: BalanceChromeProps) {
  return (
    <Suspense fallback={<PageContainer className="pb-0"><PageHeader title="Balance" /></PageContainer>}>
      <Chrome {...props} />
    </Suspense>
  );
}
