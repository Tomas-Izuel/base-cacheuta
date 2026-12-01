import type { ComponentProps } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Botón de envío: mientras la action corre queda deshabilitado y lo dice con palabras. */
export function SubmitButton({
  pending,
  pendingLabel = "Guardando…",
  children,
  ...props
}: Omit<ComponentProps<typeof Button>, "type"> & { pending: boolean; pendingLabel?: string }) {
  return (
    <Button type="submit" disabled={pending} aria-busy={pending} {...props}>
      {pending && <Loader2 className="motion-safe:animate-spin" aria-hidden />}
      {pending ? pendingLabel : children}
    </Button>
  );
}
