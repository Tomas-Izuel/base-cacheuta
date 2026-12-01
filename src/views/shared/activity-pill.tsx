// Color estable por actividad (por id). Familia aparte de los tonos de estado: el color dice
// "actividad" y nunca se confunde con un estado. Todos AA. Ver DESIGN.md.
const TONES = [
  { fg: "#0e6b66", bg: "#dcf2ef" },
  { fg: "#3f4ba8", bg: "#e7e9fa" },
  { fg: "#6b3fa0", bg: "#efe8f8" },
  { fg: "#5c4a3d", bg: "#ece6e0" },
  { fg: "#5b6611", bg: "#eef1d6" },
  { fg: "#3e5566", bg: "#e6ecf0" },
];

export const activityTone = (activityId: number) => TONES[(activityId - 1) % TONES.length];

/** Pastilla completa con punto: así se reconoce una actividad (el estado es un rectángulo redondeado). */
export function ActivityPill({ activityId, name }: { activityId: number; name: string }) {
  const tone = activityTone(activityId);
  return (
    <span
      className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[1.0625rem] font-semibold"
      style={{ color: tone.fg, background: tone.bg }}
    >
      <span className="size-2.5 rounded-full" style={{ background: tone.fg }} aria-hidden />
      {name}
    </span>
  );
}
