"use client";

import { useState, useTransition } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { deleteGuideCount, updateGuideCount } from "@/controllers/guides.actions";
import { formatMoney } from "@/lib/money";
import type { GuideCount } from "@/models/types";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";
import { FormAlert } from "@/views/shared/form-alert";
import { FormField } from "@/views/shared/form-field";
import { ActivityPill } from "@/views/shared/activity-pill";
import { Money } from "@/views/shared/money";

/** Un renglón del cuaderno. Pendiente: se corrige o se quita. Pagado: cerrado, sin acciones (para corregirlo se anula el pago). */
export function CountRow({ count }: { count: GuideCount }) {
  const closed = count.guidePaymentId !== null;
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [runs, setRuns] = useState(String(count.runs));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const save = () =>
    startTransition(async () => {
      setError(null);
      const result = await updateGuideCount(count.id, Number(runs));
      if (result.ok) {
        toast.success("Corregimos las bajadas.");
        setEditing(false);
      } else setError(result.fieldErrors?.runs?.[0] ?? result.message);
    });

  const remove = () =>
    startTransition(async () => {
      const result = await deleteGuideCount(count.id);
      if (result.ok) toast.success("Quitamos el renglón.");
      else setError(result.message);
      setRemoving(false);
    });

  return (
    <li className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col items-start gap-1">
        <ActivityPill activityId={count.activityId} name={count.activityName} />
        <p className="text-muted-foreground">
          <span className="tabular-nums">{count.runs}</span> {count.runs === 1 ? "bajada" : "bajadas"} a <Money cents={count.unitRateCents} /> cada una
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:items-end">
        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
          <Money cents={count.subtotalCents} className="min-w-24 text-[1.0625rem] font-semibold sm:text-right" />
          {closed ? (
            <Badge variant="ok">
              <Check aria-hidden strokeWidth={3} />
              Pagado
            </Badge>
          ) : editing ? null : (
            <>
              <Button variant="outline" onClick={() => setEditing(true)}>
                Corregir
              </Button>
              <Button variant="outline" onClick={() => setRemoving(true)}>
                Quitar
              </Button>
            </>
          )}
        </div>
        {editing && (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
            className="flex flex-col gap-2 sm:items-end"
          >
            <FormField label="Bajadas" error={error ?? undefined}>
              {(control) => (
                <div className="flex flex-wrap gap-2">
                  <Input
                    {...control}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    step={1}
                    autoFocus
                    value={runs}
                    onChange={(e) => setRuns(e.target.value)}
                    className="w-28"
                  />
                  <Button type="submit" disabled={pending}>
                    Guardar
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pending}
                    onClick={() => {
                      setEditing(false);
                      setRuns(String(count.runs));
                      setError(null);
                    }}
                  >
                    Cancelar
                  </Button>
                </div>
              )}
            </FormField>
          </form>
        )}
        {!editing && <FormAlert message={error} />}
      </div>

      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title="Quitar este renglón"
        description={`Se saca del cuaderno: ${count.runs} ${count.runs === 1 ? "bajada" : "bajadas"} de ${count.activityName} (${formatMoney(count.subtotalCents)}). Como todavía no se pagó, no cambia ningún pago.`}
        confirmLabel="Quitar renglón"
        pending={pending}
        onConfirm={remove}
      />
    </li>
  );
}
