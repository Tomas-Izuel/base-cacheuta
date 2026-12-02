import type { ReactNode } from "react";
import { TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Error de todo el formulario, para lo que no pertenece a un campo. Los de campo van debajo de su input.
 * `tone="warn"`: un aviso que no impide guardar (por ejemplo, pasarse del cupo); se anuncia sin interrumpir.
 */
export function FormAlert({ message, tone = "danger" }: { message?: ReactNode; tone?: "danger" | "warn" }) {
  if (!message) return null;
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cn("flex gap-3 rounded-xl p-3", tone === "danger" ? "bg-danger-soft text-danger" : "bg-warn-soft text-warn")}
    >
      <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div>{message}</div>
    </div>
  );
}
