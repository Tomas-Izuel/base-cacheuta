"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { setBookingStatus } from "@/controllers/bookings.actions";
import { formatMoney } from "@/lib/money";
import type { BookingPack, EffectiveBookingStatus } from "@/models/types";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";
import { FormAlert } from "@/views/shared/form-alert";

type Target = "confirmed" | "done" | "no_show" | "cancelled";
type Exceeded = { capacity: number; occupied: number; requested: number };

const DONE_MESSAGES: Record<Target, string> = {
  confirmed: "La reserva quedó confirmada.",
  done: "Marcada como realizada.",
  no_show: "Marcada como no se presentó.",
  cancelled: "La reserva se canceló.",
};

/** Qué se puede hacer desde cada estado (00-architecture.md 7.5). La regla real vive en la base. */
export function BookingActions({
  id,
  status,
  collectedCents,
  packBookings,
}: {
  id: number;
  status: EffectiveBookingStatus;
  collectedCents: number;
  /** Las reservas de la promo, si esta es de un pack de varias. */
  packBookings?: BookingPack["bookings"];
}) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  // Las otras actividades de la promo que todavía se pueden cancelar (las realizadas o que no se presentaron no se tocan).
  const others = (packBookings ?? []).filter((x) => x.id !== id && ["pending", "expired", "confirmed"].includes(x.effectiveStatus));
  const [wholePack, setWholePack] = useState(true);
  const [exceeded, setExceeded] = useState<{ target: Target; detail: Exceeded } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function change(target: Target, force = false) {
    setError(null);
    startTransition(async () => {
      const result = await setBookingStatus(id, target, target === "cancelled" ? { reason, wholePack: wholePack && others.length > 0 } : undefined, force);
      if (result.ok) {
        toast.success(DONE_MESSAGES[target]);
        setCancelOpen(false);
        setExceeded(null);
        setReason("");
      } else if (result.code === "capacity_exceeded") {
        setCancelOpen(false);
        setExceeded({ target, detail: result.detail as Exceeded });
      } else {
        setCancelOpen(false);
        setExceeded(null);
        setError(result.message);
      }
    });
  }

  const canCancel = status === "pending" || status === "expired" || status === "confirmed";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {(status === "pending" || status === "expired") && (
          <Button variant="outline" size="lg" disabled={pending} onClick={() => change("confirmed")}>
            Confirmar reserva
          </Button>
        )}
        {status === "confirmed" && (
          <>
            <Button variant="outline" size="lg" disabled={pending} onClick={() => change("done")}>
              Marcar realizada
            </Button>
            <Button variant="outline" size="lg" disabled={pending} onClick={() => change("no_show")}>
              No se presentó
            </Button>
          </>
        )}
        {(status === "done" || status === "no_show") && (
          <Button variant="outline" size="lg" disabled={pending} onClick={() => change("confirmed")}>
            Deshacer: volver a confirmada
          </Button>
        )}
        {status === "cancelled" && (
          <Button variant="outline" size="lg" disabled={pending} onClick={() => change("confirmed")}>
            Reactivar reserva
          </Button>
        )}
      </div>
      {/* Cancelar va solo, lejos de "Cobrar" y de los demás estados: no se toca de casualidad. */}
      {canCancel && (
        <div className="mt-6 flex flex-col items-start gap-2 border-t border-line pt-6">
          <p className="text-muted-foreground">¿El cliente no viene? La seña cobrada queda registrada y no se devuelve.</p>
          <Button variant="destructive" size="lg" disabled={pending} onClick={() => setCancelOpen(true)}>
            Cancelar reserva
          </Button>
        </div>
      )}
      <FormAlert message={error} />

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="¿Cancelar esta reserva?"
        description={`La reserva queda guardada como cancelada y libera los lugares. La seña no se devuelve${
          collectedCents > 0 ? `: hasta ahora se cobró ${formatMoney(collectedCents)}, que queda registrado` : ""
        }. Si hay que devolver algo, se hace por fuera.`}
        confirmLabel="Cancelar reserva"
        destructive
        pending={pending}
        onConfirm={() => change("cancelled")}
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="cancel-reason">Motivo (opcional)</Label>
          <Textarea id="cancel-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
        </div>
        {others.length > 0 && (
          <div className="flex flex-col gap-1">
            <Label htmlFor="cancel-pack" className="min-h-11 cursor-pointer gap-3 py-2 text-base">
              <Checkbox id="cancel-pack" checked={wholePack} onCheckedChange={(on) => setWholePack(on === true)} aria-describedby="cancel-pack-list" />
              Cancelar también las otras actividades de la promo
            </Label>
            <p id="cancel-pack-list" className="text-muted-foreground">
              {others.map((x) => x.activityName).join(", ")}. Si no la tildás, siguen con el precio de la promo.
            </p>
          </div>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={exceeded !== null}
        onOpenChange={(open) => !open && setExceeded(null)}
        title="La salida no tiene lugar"
        description={
          exceeded
            ? `Quedan ${Math.max(exceeded.detail.capacity - exceeded.detail.occupied, 0)} lugares y estás cargando ${exceeded.detail.requested}. ¿Cargar igual?`
            : ""
        }
        confirmLabel="Cargar igual"
        pending={pending}
        onConfirm={() => exceeded && change(exceeded.target, true)}
      />
    </div>
  );
}
