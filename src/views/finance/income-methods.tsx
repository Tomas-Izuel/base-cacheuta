import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PAYMENT_METHOD_LABELS } from "@/models/payments.schema";
import type { FinanceSummary } from "@/models/types";
import { METHOD_ICONS } from "@/views/payments/method-icons";
import { Money } from "@/views/shared/money";
import { CardHead, FIGURE } from "./card-head";
import { balanceHref } from "./hrefs";
import { formatCount } from "./list-summary";

const cobros = (n: number) => `${formatCount(n)} ${n === 1 ? "cobro" : "cobros"}`;

/**
 * El cuerpo de "Cómo entró": un bloque por medio de pago y, debajo, sus cuentas. Lista y no gráfico a propósito: los
 * medios no son actividad, estado ni categoría y no llevan color (Three Families Rule). Todo viene de la base; "N cobros"
 * son los cobros vigentes registrados (un cobro de $ 0 por descuento del 100% cuenta), no movimientos del banco.
 */
export function IncomeMethods({ summary, activityId }: { summary: FinanceSummary; activityId: number | null }) {
  const { incomeByMethod: methods } = summary;
  if (methods.length === 0) return <p className="mt-4 text-muted-foreground">Sin cobros en el período.</p>;

  return (
    <div className="mt-4 grid gap-x-8 gap-y-6 [grid-template-columns:repeat(auto-fit,minmax(min(16rem,100%),1fr))]">
      {methods.map((m) => {
        const Icon = METHOD_ICONS[m.method];
        // Efectivo no tiene cuenta: su único renglón sin cuenta no se muestra. Tarjeta puede mezclar ambos.
        const accounts = m.accounts.some((a) => a.accountId !== null) ? m.accounts : [];
        return (
          <div key={m.method}>
            <Link
              href={balanceHref("/balance/ingresos", summary, { medio: m.method, actividad: activityId })}
              className="-mx-2 flex min-h-11 items-center rounded-xl px-2 py-0.5 *:flex-1 hover:bg-ink/5"
            >
              <CardHead icon={Icon} aside={<ArrowRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />}>
                <span className="font-semibold text-ink">{PAYMENT_METHOD_LABELS[m.method]}</span>
              </CardHead>
            </Link>
            <p className="mt-2">
              <Money cents={m.cents} compact className={FIGURE} />
            </p>
            <p className="text-muted-foreground">
              {m.percent !== null && `${m.percent}% de lo que entró · `}
              {cobros(m.count)}
            </p>
            {accounts.length > 0 && (
              <ul className="mt-3">
                {accounts.map((a) => (
                  <li key={a.accountId ?? "sin-cuenta"} className="flex flex-wrap items-baseline justify-between gap-x-4 border-t border-line py-2">
                    <span className={a.accountId === null ? "text-muted-foreground" : undefined}>{a.accountId === null ? "Sin cuenta" : (a.label ?? "Cuenta")}</span>
                    <span className="flex items-baseline gap-2">
                      <Money cents={a.cents} compact className="font-semibold" />
                      <span className="text-muted-foreground">· {cobros(a.count)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
