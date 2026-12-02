"use client";

import { createContext, use, useState, type ReactNode } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { activityTone } from "@/views/shared/activity-pill";
import { useSelectedDate } from "./selected-date";

// El filtro vive en el marco y no en la URL: sobrevive al cambiar de día y no ensucia los enlaces.
const Hidden = createContext<{ hidden: ReadonlySet<number>; toggle: (id: number) => void }>({
  hidden: new Set(),
  toggle: () => {},
});

export function ActivityFilterProvider({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState<ReadonlySet<number>>(new Set());
  const toggle = (id: number) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  return <Hidden value={{ hidden, toggle }}>{children}</Hidden>;
}

/** Casilla por actividad, con su color. Destildar la saca de la agenda. */
export function ActivityFilterList({ activities }: { activities: { id: number; name: string }[] }) {
  const { hidden, toggle } = use(Hidden);
  if (activities.length === 0) return null;
  return (
    <section aria-labelledby="activity-filter-title" className="shrink-0">
      <h2 id="activity-filter-title" className="px-1 pb-2 text-base font-semibold">
        Actividades
      </h2>
      {/* Dos columnas: seis actividades son 3 renglones y no 6. El color lo lleva la casilla (borde y tilde); el nombre se corta si no entra. */}
      <ul className="grid grid-cols-2 gap-1.5">
        {activities.map((a) => {
          const tone = activityTone(a.id);
          const id = `activity-filter-${a.id}`;
          return (
            <li key={a.id}>
              <label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-white px-2.5 ring-1 ring-ink/5 hover:ring-ink/20">
                <Checkbox
                  id={id}
                  checked={!hidden.has(a.id)}
                  onCheckedChange={() => toggle(a.id)}
                  className="size-5 rounded-md border-2 bg-white data-checked:bg-(--tint) data-checked:text-(--ink)"
                  style={{ borderColor: tone.fg, "--tint": tone.bg, "--ink": tone.fg } as React.CSSProperties}
                />
                <span className="min-w-0 truncate" title={a.name}>
                  {a.name}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Esconde su contenido si todas las actividades de `ids` están destildadas. El contenido llega ya armado por el servidor. */
export function ActivityGate({ ids, children }: { ids: number[]; children: ReactNode }) {
  const { hidden } = use(Hidden);
  return ids.every((id) => hidden.has(id)) ? null : children;
}

/** El filtro solo tiene efecto sobre la vista del día: en el resto de las pantallas no se muestra. */
export function AgendaOnly({ children }: { children: ReactNode }) {
  return useSelectedDate().onDayPage ? children : null;
}
