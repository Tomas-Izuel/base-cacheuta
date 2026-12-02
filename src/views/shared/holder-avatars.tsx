import { activityTone } from "./activity-pill";
import { cn } from "@/lib/utils";

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

/** Círculo con las iniciales del titular, en el tono de su actividad. */
export function HolderAvatar({
  name,
  activityId,
  className,
  onTint,
  muted,
}: {
  name: string;
  activityId: number;
  className?: string;
  /** Sobre el pastel de la misma actividad el círculo va blanco, si no se pierde. */
  onTint?: boolean;
  /** Reserva que ya no cuenta (cancelada, vencida): gris, sin el color de la actividad. */
  muted?: boolean;
}) {
  const tone = activityTone(activityId);
  return (
    <span
      aria-hidden
      className={cn("flex size-11 shrink-0 items-center justify-center rounded-full text-base font-semibold", className)}
      style={muted ? { background: "var(--chrome)", color: "var(--muted-foreground)" } : { background: onTint ? "#ffffff" : tone.bg, color: tone.fg }}
    >
      {initialsOf(name)}
    </span>
  );
}

/** Iniciales superpuestas de los primeros titulares y "+N" con el resto. Decorativo: el texto de la tarjeta ya lo dice. */
export function AvatarStack({ names, activityId, max = 4 }: { names: string[]; activityId: number; max?: number }) {
  const shown = names.slice(0, max);
  const rest = names.length - shown.length;
  return (
    <span aria-hidden className="flex items-center -space-x-2">
      {shown.map((n, i) => (
        <HolderAvatar key={i} name={n} activityId={activityId} onTint className="size-8 text-sm ring-2 ring-white" />
      ))}
      {rest > 0 && (
        <span className="flex size-8 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white ring-2 ring-white">
          +{rest}
        </span>
      )}
    </span>
  );
}
