"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSelectedDate } from "./selected-date";

/** La acción principal del panel, en naranja. Abre la carga con el día que se está mirando. */
export function NewBookingLink({ className }: { className?: string }) {
  const { selected } = useSelectedDate();
  return (
    <Link
      href={`/reservas/nueva?fecha=${selected}`}
      className={cn(buttonVariants({ size: "lg" }), "text-[1.0625rem] font-semibold", className)}
    >
      <Plus className="size-5" aria-hidden />
      Nueva reserva
    </Link>
  );
}
