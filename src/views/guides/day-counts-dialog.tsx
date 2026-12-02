"use client";

import { Controller, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setGuideDayCounts } from "@/controllers/guides.actions";
import { formatDayLong } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { guideDayCountsSchema } from "@/models/guides.schema";
import type { GuideDay } from "@/models/types";
import { ActivityPill } from "@/views/shared/activity-pill";
import { DialogForm, FormDialog } from "@/views/shared/form-dialog";
import { FormField } from "@/views/shared/form-field";
import { QuantityStepper } from "@/views/shared/quantity-stepper";
import { useActionForm } from "@/views/shared/use-action-form";
import type { CountViewData } from "./count-view";

const MAX_RUNS = 50;

type Row = {
  activityId: number;
  name: string;
  rateCents: number;
  paidRuns: number;
  /** Lo que dice el cuaderno hoy (pagadas incluidas). */
  runs: number;
  subtotalCents: number;
  pendingCents: number;
  max: number;
};

/**
 * Una fila por actividad que se ofrece (activa y con tarifa) más las que el guía ya tiene anotadas ese día aunque
 * ya no se ofrezcan. Esas, y todas las de un guía desactivado, solo se pueden bajar: así se corrige sin sumar plata nueva.
 */
function buildRows(guide: GuideDay, activities: CountViewData["activities"]): Row[] {
  const lines = new Map(guide.lines.map((l) => [l.activityId, l]));
  const offered = guide.active ? activities : [];
  const fromOffer = offered.map((a) => ({ id: a.id, name: a.name, offeredRate: a.guideRateCents, canRaise: true }));
  const leftovers = guide.lines
    .filter((l) => !fromOffer.some((o) => o.id === l.activityId))
    .map((l) => ({ id: l.activityId, name: l.activityName, offeredRate: 0, canRaise: false }));

  return [...fromOffer, ...leftovers]
    .map(({ id, name, offeredRate, canRaise }) => {
      const line = lines.get(id);
      return {
        activityId: id,
        name,
        rateCents: line?.pendingRateCents ?? offeredRate,
        paidRuns: line?.paidRuns ?? 0,
        runs: line?.runs ?? 0,
        subtotalCents: line?.subtotalCents ?? 0,
        pendingCents: line?.pendingCents ?? 0,
        max: canRaise ? MAX_RUNS : (line?.runs ?? 0),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "es"));
}

const parseRuns = (value: unknown) => (/^\d+$/.test(String(value ?? "")) ? Number(value) : null);

function DayCountsForm({ guide, date, rows, close }: { guide: GuideDay; date: string; rows: Row[]; close: () => void }) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: guideDayCountsSchema,
    defaultValues: {
      guideId: String(guide.guideId),
      workDate: date,
      counts: rows.map((r) => ({ activityId: String(r.activityId), runs: String(r.runs) })),
    },
    action: setGuideDayCounts,
    onSuccess: () => {
      toast.success("Bajadas guardadas.");
      close();
    },
  });

  const watched = useWatch({ control: form.control, name: "counts" }) ?? [];
  // Única cuenta en el cliente: vista previa. Sin cambios es lo que dice la base; con cambios, lo pagado
  // más las bajadas nuevas a la tarifa de la fila. Al guardar, la página vuelve a mostrar lo de la base.
  const preview = rows.reduce(
    (sum, row, i) => {
      const runs = parseRuns(watched[i]?.runs) ?? row.runs;
      const cents = runs === row.runs ? row.subtotalCents : row.subtotalCents - row.pendingCents + Math.max(0, runs - row.paidRuns) * row.rateCents;
      return { runs: sum.runs + runs, cents: sum.cents + cents };
    },
    { runs: 0, cents: 0 },
  );

  return (
    <DialogForm onSubmit={onSubmit} onCancel={close} pending={pending} formError={formError} submitLabel="Guardar bajadas" pendingLabel="Guardando…">
      <ul className="divide-y divide-line">
        {rows.map((row, i) => (
          <li key={row.activityId} className="flex flex-col gap-2 py-4 first:pt-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <ActivityPill activityId={row.activityId} name={row.name} />
              {row.rateCents > 0 && <span className="text-muted-foreground tabular-nums">{formatMoney(row.rateCents)} por bajada</span>}
            </div>
            <Controller
              control={form.control}
              name={`counts.${i}.runs`}
              render={({ field, fieldState }) => (
                <FormField
                  label="Bajadas del día"
                  hint={row.paidRuns > 0 ? `${row.paidRuns} ya ${row.paidRuns === 1 ? "pagada" : "pagadas"}: no se puede bajar de ese número.` : undefined}
                  error={fieldState.error?.message}
                >
                  {(control) => (
                    <QuantityStepper
                      {...control}
                      {...field}
                      aria-label={`Bajadas del día de ${row.name}`}
                      value={String(field.value ?? "")}
                      min={row.paidRuns}
                      max={row.max}
                    />
                  )}
                </FormField>
              )}
            />
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="rounded-xl bg-chrome p-3 font-semibold tabular-nums">
        {preview.runs === 1 ? "1 bajada" : `${preview.runs} bajadas`} · {formatMoney(preview.cents)}
      </p>
    </DialogForm>
  );
}

/** Editor del día de un guía: todas sus actividades en un solo diálogo y un solo guardado. */
export function DayCountsDialog({ guide, date, activities }: { guide: GuideDay; date: string; activities: CountViewData["activities"] }) {
  const rows = buildRows(guide, activities);
  // Nada que corregir: guía desactivado sin nada anotado, o con todo pagado.
  if (rows.every((r) => r.max <= r.paidRuns)) return null;

  const hasLines = guide.lines.length > 0;
  return (
    <FormDialog
      trigger={
        <Button variant={hasLines ? "outline" : "default"} aria-label={`${hasLines ? "Corregir" : "Anotar"} bajadas de ${guide.fullName}`}>
          {hasLines ? "Corregir" : "Anotar bajadas"}
        </Button>
      }
      title={`Bajadas de ${guide.fullName}`}
      description={formatDayLong(date)}
    >
      {(close) => <DayCountsForm guide={guide} date={date} rows={rows} close={close} />}
    </FormDialog>
  );
}
