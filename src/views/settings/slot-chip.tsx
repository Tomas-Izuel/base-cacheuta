"use client";

import { useState, useTransition } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { removeScheduleSlot } from "@/controllers/settings.actions";
import { formatTime } from "@/lib/dates";
import { activityTone } from "@/views/shared/activity-pill";
import { ConfirmDialog } from "@/views/shared/confirm-dialog";

/** Un horario de la temporada con su "Quitar". Quitarlo no toca las salidas que ya están creadas. */
export function SlotChip({
  slot,
  activityName,
  seasonName,
}: {
  slot: { id: number; activityId: number; startTime: string };
  activityName: string;
  seasonName: string;
}) {
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();
  const time = formatTime(slot.startTime);
  const tone = activityTone(slot.activityId);

  function remove() {
    startTransition(async () => {
      const result = await removeScheduleSlot(slot.id);
      if (result.ok) toast.success(`Se quitó el horario de las ${time}.`);
      else toast.error(result.message);
      setConfirming(false);
    });
  }

  return (
    <li
      className="flex w-fit items-center rounded-full pl-3.5 font-semibold"
      style={{ background: tone.bg, color: tone.fg }}
    >
      <span className="tabular-nums">{time}</span>
      <Button
        variant="ghost"
        size="icon"
        className="rounded-full hover:bg-white/60 hover:text-inherit"
        aria-label={`Quitar el horario de las ${time} de ${activityName}`}
        onClick={() => setConfirming(true)}
      >
        <X aria-hidden />
      </Button>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={`Quitar el horario de las ${time}`}
        description={`Deja de ofrecerse para ${activityName} en ${seasonName}. Las salidas y reservas que ya están cargadas no cambian.`}
        confirmLabel="Quitar horario"
        pending={pending}
        onConfirm={remove}
      />
    </li>
  );
}
