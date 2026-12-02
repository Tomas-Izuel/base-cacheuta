import { Compass, Footprints, Mountain, Trees, Waves, type LucideIcon } from "lucide-react";

// Color estable por actividad (por id). `bg` es el pastel de la tarjeta, `fg` la tinta del mismo tono
// (AA sobre su pastel: 6:1 o más) y `dot` el tono sólido para puntos y casillas. El color dice
// "actividad" y nunca se confunde con un estado (rojo y verde son de la plata).
const TONES = [
  { fg: "#4b3a9a", bg: "#e9e4fb", dot: "#7c5ce0" },
  { fg: "#14634a", bg: "#d8f3e6", dot: "#2db784" },
  { fg: "#1d5a8c", bg: "#d9ecfa", dot: "#3b9ae1" },
  { fg: "#8a3f12", bg: "#fde6d6", dot: "#f08a4b" },
  { fg: "#6b5200", bg: "#fbf0c6", dot: "#e0b400" },
  { fg: "#922b52", bg: "#fadde6", dot: "#e0527f" },
];

export const activityTone = (activityId: number) => TONES[(activityId - 1) % TONES.length];

// Las actividades se cargan en Ajustes, así que el pictograma sale de una palabra del nombre.
const ICONS: [RegExp, LucideIcon][] = [
  [/raft|kayak|canot/, Waves],
  [/cabalg|caball/, Trees],
  [/trek|sender|caminat/, Footprints],
  [/rapel|rappel|escal|monta/, Mountain],
];

export function ActivityIcon({ name, className }: { name: string; className?: string }) {
  const key = name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const Icon = ICONS.find(([re]) => re.test(key))?.[1] ?? Compass;
  return <Icon className={className} aria-hidden />;
}

/** Pastilla tinta con punto, para listas y pantallas que no son la agenda. */
export function ActivityPill({ activityId, name }: { activityId: number; name: string }) {
  const tone = activityTone(activityId);
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[1.0625rem] font-semibold"
      style={{ color: tone.fg, background: tone.bg }}
    >
      <span className="size-2.5 rounded-full" style={{ background: tone.dot }} aria-hidden />
      {name}
    </span>
  );
}

/** Pastilla blanca con pictograma y nombre: va sobre el pastel de una salida. */
export function ActivityTag({ activityId, name }: { activityId: number; name: string }) {
  const tone = activityTone(activityId);
  return (
    <span className="inline-flex min-h-8 w-fit max-w-full min-w-0 items-center gap-1.5 rounded-full bg-white px-3.5 text-base font-semibold" style={{ color: tone.fg }}>
      <ActivityIcon name={name} className="size-4 shrink-0" />
      <span className="truncate">{name}</span>
    </span>
  );
}
