import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { percentText } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { PromoPerformance } from "@/models/types";
import { promoPriceText } from "@/views/bookings/promo-text";
import { EmptyState } from "@/views/shared/empty-state";
import { Money } from "@/views/shared/money";
import { PageContainer } from "@/views/shared/page-container";
import { FIGURE } from "./card-head";
import { PromoChart } from "./promo-chart";

const list = new Intl.ListFormat("es-AR", { style: "long", type: "conjunction" });
const people = (n: number) => `${n} ${n === 1 ? "persona" : "personas"}`;

function Fact({ label, children, tone }: { label: string; children: React.ReactNode; tone?: "warn" }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn("text-xl font-semibold", tone === "warn" && "text-warn")}>{children}</dd>
    </div>
  );
}

function PromoCard({ promo: p }: { promo: PromoPerformance }) {
  const total = p.withPromo + p.withoutPromo;
  const names = list.format(p.activityNames);
  return (
    <section aria-labelledby={`promo-${p.promoId}`} className="surface flex flex-col gap-5 rounded-2xl p-5">
      <header>
        <h2 id={`promo-${p.promoId}`} className="text-[1.25rem] leading-snug font-semibold">
          {p.promoName}
          {!p.active && <span className="ml-2 text-base font-normal text-muted-foreground">(desactivada)</span>}
        </h2>
        <p className="text-muted-foreground">
          {names} · <span className="tabular-nums">{promoPriceText(p)}</span>
        </p>
      </header>
      {p.packs === 0 ? (
        <p className="text-muted-foreground">Sin ventas en este período.</p>
      ) : (
        <>
          <p className="flex flex-wrap gap-x-8 gap-y-1">
            <span className={FIGURE}>
              {p.packs} <span className="text-base font-normal text-muted-foreground">{p.packs === 1 ? "venta de la promo" : "ventas de la promo"}</span>
            </span>
            <span className={FIGURE}>
              {p.passengers} <span className="text-base font-normal text-muted-foreground">{p.passengers === 1 ? "persona" : "personas"}</span>
            </span>
          </p>
          <dl className="grid grid-cols-1 gap-4 min-[30rem]:grid-cols-2">
            <Fact label="Vendido">
              <Money cents={p.soldCents} />
            </Fact>
            <Fact label="A precio de lista">
              <Money cents={p.listCents} />
            </Fact>
            {p.discountCents >= 0 ? (
              <Fact label="Diferencia con la lista">
                <Money cents={p.discountCents} /> <span className="text-base font-normal text-muted-foreground tabular-nums">({percentText(p.discountCents, p.listCents)} menos)</span>
              </Fact>
            ) : (
              <Fact label="Diferencia con la lista" tone="warn">
                Se cobró <Money cents={-p.discountCents} /> más que la lista
              </Fact>
            )}
            <Fact label="Cobrado">
              <Money cents={p.collectedCents} />
            </Fact>
            <Fact label="Comisiones">
              <Money cents={p.commissionCents} />
            </Fact>
            <Fact label="Quedó (cobrado menos comisiones)">
              <Money cents={p.resultCents} />
            </Fact>
          </dl>
          <div className="flex flex-col gap-3 border-t border-line pt-5">
            <PromoChart
              previous={p.previousPassengers}
              without={p.withoutPromo}
              withPromo={p.withPromo}
              description={`Personas en ${names}. Período anterior: ${people(p.previousPassengers)}. Este período: ${people(p.withoutPromo)} sin promo y ${people(p.withPromo)} con promo.`}
            />
            <p>
              En {names} hubo {people(total)}; el período anterior, {p.previousPassengers}. De las {total}, {p.withPromo} vinieron con esta promo.
            </p>
          </div>
        </>
      )}
    </section>
  );
}

/** Cómo le fue a cada promo en el período de la dirección. Compara; no concluye: la nota del pie lo dice siempre. */
export function PromosPerformanceView({ promos }: { promos: PromoPerformance[] }) {
  if (promos.length === 0) {
    return (
      <PageContainer className="pt-6 lg:pt-6">
        <EmptyState
          action={
            <Link href="/ajustes/promos" className={buttonVariants({ size: "lg" })}>
              Ir a Ajustes, Promos
            </Link>
          }
        >
          Todavía no hay promos cargadas. Cuando armes una y se use en reservas, acá vas a ver cómo le fue.
        </EmptyState>
      </PageContainer>
    );
  }
  // Las que vendieron primero; sort es estable, así que el resto sigue por nombre.
  const sorted = [...promos].sort((a, b) => Number(b.packs > 0) - Number(a.packs > 0));
  return (
    <PageContainer className="pt-6 lg:pt-6">
      <div className="grid items-start gap-5 lg:grid-cols-2">
        {sorted.map((p) => (
          <PromoCard key={p.promoId} promo={p} />
        ))}
      </div>
      <p className="rounded-2xl bg-chrome p-4 text-muted-foreground">
        Esto compara, no prueba que la promo haya traído más gente: cambian también la temporada, los feriados y el clima. Los egresos no se reparten por promo, así que
        &quot;Quedó&quot; no es la ganancia final.
      </p>
    </PageContainer>
  );
}
