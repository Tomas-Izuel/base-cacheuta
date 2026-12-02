import Link from "next/link";
import { ChevronRight, CircleCheck, Percent, Wallet } from "lucide-react";
import { formatMonth } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { DaySchedule, TodayFinance } from "@/models/types";
import { CardHead, FIGURE } from "@/views/finance/card-head";
import { FlowCard } from "@/views/finance/flow-card";
import { periodShort } from "@/views/finance/period-text";
import { MarginSentence, ResultWord, VerdictBar } from "@/views/finance/results-view";
import { activityTone } from "@/views/shared/activity-pill";
import { Money } from "@/views/shared/money";

const CARD = "surface flex flex-col gap-3 rounded-2xl p-4";

/**
 * La fila de cifras de hoy: lo que falta cobrar, el mes y el gráfico de ingresos y egresos. Cada una dibuja un dato
 * distinto. Por contenedor y no por viewport, porque el panel de la salida angosta la columna: ancho = las tres en una
 * fila; angosto = Hoy y Mes juntas y el gráfico abajo; celular = una debajo de otra y el gráfico se esconde (< md).
 */
export function TodayCards({ schedule, finance, peopleText }: { schedule: DaySchedule; finance: TodayFinance; peopleText: string }) {
  return (
    <div className="@container">
      <div className="grid gap-3 @xl:grid-cols-2 @4xl:grid-cols-[minmax(12.5rem,0.8fr)_minmax(0,1.4fr)_minmax(0,2fr)]">
        <OwedCard schedule={schedule} peopleText={peopleText} />
        <MonthCard finance={finance} />
        <FlowCard byDay={finance.byDay} byWeek={finance.byWeek} className="max-md:hidden @xl:col-span-2 @4xl:col-span-1" />
      </div>
    </div>
  );
}

/** Falta cobrar hoy. La barra se parte por salida que debe, en el color de su actividad. */
function OwedCard({ schedule, peopleText }: { schedule: DaySchedule; peopleText: string }) {
  const { owedCents, occupied } = schedule;
  const owing = schedule.slots.filter((s) => s.owedCents > 0);
  return (
    <section aria-label="Falta cobrar hoy" className={CARD}>
      <CardHead icon={Wallet}>Falta cobrar hoy</CardHead>
      <div>
        {owedCents > 0 ? (
          <Money cents={owedCents} className={cn(FIGURE, "block text-danger")} />
        ) : occupied > 0 ? (
          <p className={cn(FIGURE, "flex items-center gap-2 text-ok")}>
            <CircleCheck className="size-7" aria-hidden />
            Todo cobrado
          </p>
        ) : (
          <p className={cn(FIGURE, "text-muted-foreground")}>Todavía sin reservas</p>
        )}
        {occupied > 0 && <p className="text-muted-foreground">{peopleText}</p>}
      </div>
      {owedCents > 0 && (
        <div aria-hidden className="mt-auto flex h-3.5 gap-[3px]">
          {owing.map((s) => (
            <span key={`${s.activityId}-${s.startTime}`} className="min-w-1.5 rounded-full" style={{ flex: s.owedCents, background: activityTone(s.activityId).dot }} />
          ))}
        </div>
      )}
    </section>
  );
}

/** La rentabilidad del mes en curso: de cada $ 100 que entraron, cuántos quedaron, el margen de los mismos días del mes anterior y la barra salió / quedó. Lleva a Balance. */
function MonthCard({ finance }: { finance: TodayFinance }) {
  const { month, previousMonth } = finance;
  const { marginPercent } = month;
  // "diciembre de 2026" → "diciembre"
  const monthName = formatMonth(month.to.slice(0, 7)).split(" ")[0];

  return (
    <Link href="/balance" className={cn(CARD, "group")}>
      <CardHead icon={Percent}>Rentabilidad de {monthName}</CardHead>
      {marginPercent === null ? (
        <div>
          <p className={cn(FIGURE, "text-muted-foreground")}>Sin ingresos todavía</p>
          {month.expenseCents > 0 && (
            <p className="text-muted-foreground">
              Salieron <Money cents={month.expenseCents} />
            </p>
          )}
        </div>
      ) : (
        <>
          <div>
            {/* Un margen negativo se lee como en Balance: la palabra en danger y la cifra en tinta, sin signo. */}
            {marginPercent < 0 && <ResultWord cents={marginPercent} />}
            <div className="flex items-center justify-between gap-2">
              <span className={cn(FIGURE, "tabular-nums group-hover:underline")}>{Math.abs(marginPercent)}%</span>
              <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
            </div>
            <p>
              <MarginSentence marginPercent={marginPercent} />
            </p>
          </div>
          {previousMonth.marginPercent !== null && (
            <p className="w-fit rounded-xl bg-chrome px-2.5 py-1 font-medium text-muted-foreground first-letter:uppercase">
              {periodShort(previousMonth)}: {previousMonth.marginPercent}%
            </p>
          )}
          <VerdictBar summary={month} showKept={false} />
        </>
      )}
    </Link>
  );
}
