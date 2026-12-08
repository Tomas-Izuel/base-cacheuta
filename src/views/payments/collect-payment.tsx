"use client";

import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { formatMoney } from "@/lib/money";
import type { Account, BookingDetail, Promoter } from "@/models/types";
import { PaymentForm } from "./payment-form";

const WIDE = "(min-width: 640px)";
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(WIDE);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** El botón "Cobrar $ X" y su panel: a un costado en escritorio, desde abajo en celular. */
export function CollectPayment({
  bookingId,
  balanceCents,
  accounts,
  promoters,
  commission,
}: {
  bookingId: number;
  balanceCents: number;
  accounts: Account[];
  promoters: Promoter[];
  commission: BookingDetail["commission"];
}) {
  const [open, setOpen] = useState(false);
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(WIDE).matches,
    () => false,
  );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger render={<Button size="lg" className="h-14 w-full text-lg font-semibold" />}>
        Cobrar {formatMoney(balanceCents)}
      </SheetTrigger>
      <SheetContent
        side={wide ? "right" : "bottom"}
        className="max-h-[calc(100dvh-1.5rem)] gap-0 overflow-hidden p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md"
      >
        <SheetHeader className="p-5 pr-16">
          <SheetTitle className="text-2xl leading-tight font-semibold">Cobrar</SheetTitle>
          <SheetDescription>Cargá el pago que recibiste. Podés cobrar todo o una parte.</SheetDescription>
        </SheetHeader>
        <PaymentForm bookingId={bookingId} balanceCents={balanceCents} accounts={accounts} promoters={promoters} commission={commission} onDone={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
