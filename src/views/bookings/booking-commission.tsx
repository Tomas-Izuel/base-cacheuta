"use client";

import { useState, useTransition } from "react";
import { Controller } from "react-hook-form";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { setBookingCommission } from "@/controllers/bookings.actions";
import { bookingCommissionSchema } from "@/models/bookings.schema";
import type { BookingDetail, Promoter } from "@/models/types";
import { PromoterSelect } from "@/views/promoters/promoter-select";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";
import { FormAlert } from "@/views/shared/form-alert";
import { DialogForm, FormDialog } from "@/views/shared/form-dialog";
import { Money } from "@/views/shared/money";
import { useActionForm } from "@/views/shared/use-action-form";

function PickForm({ bookingId, promoters, close }: { bookingId: number; promoters: Promoter[]; close: () => void }) {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: bookingCommissionSchema,
    defaultValues: { promoterId: "" },
    action: (values) => setBookingCommission(bookingId, values),
    onSuccess: () => {
      toast.success("La comisión quedó cargada.");
      close();
    },
  });

  return (
    <DialogForm onSubmit={onSubmit} onCancel={close} pending={pending} formError={formError} submitLabel="Guardar comisión">
      <Controller
        control={form.control}
        name="promoterId"
        render={({ field, fieldState }) => <PromoterSelect promoters={promoters} field={field} fieldState={fieldState} />}
      />
    </DialogForm>
  );
}

function PickDialog({ bookingId, promoters, label, current }: { bookingId: number; promoters: Promoter[]; label: string; current: boolean }) {
  return (
    <FormDialog
      trigger={<Button variant="outline">{label}</Button>}
      title={label}
      description={
        current
          ? "El monto se recalcula con la regla actual del folletero que elijas."
          : "Marcá quién trajo esta reserva. El monto lo calcula el sistema con la regla del folletero."
      }
    >
      {(close) => <PickForm bookingId={bookingId} promoters={promoters} close={close} />}
    </FormDialog>
  );
}

/**
 * La comisión de la reserva, junto a sus pagos. Se marca al cargar la reserva; acá se corrige un olvido o un error. Mientras no se le pagó al folletero se puede cambiar o quitar;
 * después, solo se ve (si hace falta corregirla, se anula ese pago en Liquidación).
 */
export function BookingCommission({
  bookingId,
  commission,
  promoters,
  neverOwed,
}: {
  bookingId: number;
  commission: BookingDetail["commission"];
  promoters: Promoter[];
  /** Cancelada sin ningún pago vigente: esa reserva no genera comisión. */
  neverOwed: boolean;
}) {
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function remove() {
    setError(null);
    startTransition(async () => {
      const result = await setBookingCommission(bookingId, null);
      setRemoving(false);
      if (result.ok) toast.success("Se quitó la comisión.");
      else setError(result.message);
    });
  }

  if (!commission) {
    if (neverOwed || promoters.length === 0) return null;
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-chrome p-4">
        <p>Esta reserva no tiene comisión.</p>
        <PickDialog bookingId={bookingId} promoters={promoters} label="Agregar comisión" current={false} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-chrome p-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-medium">Comisión:</span> {commission.promoterName} · <Money cents={commission.cents} className="font-semibold" />
          <Badge variant={commission.settled ? "ok" : commission.on ? "warn" : "info"}>
            {commission.settled ? "Ya pagada" : commission.on ? "Pendiente de pago" : neverOwed ? "No se paga" : "Se le debe cuando entre el primer pago"}
          </Badge>
        </p>
        {!commission.settled && (
          <div className="flex flex-wrap gap-2">
            {promoters.length > 0 && <PickDialog bookingId={bookingId} promoters={promoters} label="Cambiar" current />}
            <Button variant="outline" disabled={pending} onClick={() => setRemoving(true)}>
              Quitar
            </Button>
          </div>
        )}
      </div>
      <FormAlert message={error} />
      <ConfirmDialog
        open={removing}
        onOpenChange={setRemoving}
        title="¿Quitar la comisión?"
        description="La reserva queda sin comisión. Podés volver a marcarla después."
        confirmLabel="Quitar comisión"
        pending={pending}
        onConfirm={remove}
      />
    </div>
  );
}
