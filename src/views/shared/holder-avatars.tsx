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
      style={muted ? { background: "var(--chrome)", color: "var(--muted-foreground)" } : { background: onTint ? "var(--background)" : tone.bg, color: tone.fg }}
    >
      {initialsOf(name)}
    </span>
  );
}

const NARROW = "@max-[15rem]:hidden";

/**
 * Iniciales superpuestas de los primeros titulares y "+N" con el resto. Decorativo: el texto de la tarjeta ya lo dice.
 * Círculos de 28 px, nunca más de 3 en total ("+N" incluido) y 2 en una tarjeta angosta (< 15 rem; la tarjeta es el
 * contenedor): "N reservas" ocupa la mitad del pie y esto es lo que queda sin desbordar. El "+N" cuenta los que se escondieron.
 * El solapamiento va en `-ml-1` y no en `space-x`: este elige al último hijo aunque esté escondido y le restaría 4 px al visible.
 * Las iniciales de 14 px son una excepción al piso de 16 px: son decorativas y no entran más grandes en 28 px.
 */
export function AvatarStack({ names, activityId }: { names: string[]; activityId: number }) {
  const n = names.length;
  const circle = "size-7 text-sm ring-2 ring-white";
  const more = "flex size-7 items-center justify-center rounded-full bg-ink text-sm font-semibold text-white ring-2 ring-white";
  const avatar = (i: number, hide?: string) => <HolderAvatar key={i} name={names[i]} activityId={activityId} onTint className={cn(circle, hide)} />;
  return (
    <span aria-hidden className="flex min-w-0 items-center overflow-hidden p-0.5 [&>*+*]:-ml-1">
      {n >= 1 && avatar(0)}
      {n >= 2 && avatar(1, n >= 3 ? NARROW : undefined)}
      {n === 3 && avatar(2, NARROW)}
      {n > 3 && <span className={cn(more, NARROW)}>+{n - 2}</span>}
      {n >= 3 && <span className={cn(more, "hidden @max-[15rem]:flex")}>+{n - 1}</span>}
    </span>
  );
}
