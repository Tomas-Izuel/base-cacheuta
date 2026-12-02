import { SegmentedNav } from "./segmented-nav";

/** Día / Mes del encabezado de la agenda: dos segmentos del control común. */
export function ViewSwitch({ dayHref, monthHref, current }: { dayHref: string; monthHref: string; current: "day" | "month" }) {
  return (
    <SegmentedNav
      label="Vista"
      current={current}
      items={[
        { key: "day", href: dayHref, label: "Día" },
        { key: "month", href: monthHref, label: "Mes" },
      ]}
    />
  );
}
