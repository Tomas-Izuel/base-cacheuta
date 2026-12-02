"use client";

import { Fragment, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { EmptyState } from "@/views/shared/empty-state";
import { GuideSearchField, matchesName, NoGuideMatches } from "./guide-search";

type Item = { id: number; name: string; /** Sin ningún renglón anotado ese día. */ missing: boolean; card: ReactNode };

/** Las tarjetas del día con búsqueda por nombre y el filtro "Faltan anotar". Todo es estado local: ningún nombre va a la dirección. */
export function CountList({ items }: { items: Item[] }) {
  const [query, setQuery] = useState("");
  const [onlyMissing, setOnlyMissing] = useState(false);
  const missing = items.filter((i) => i.missing).length;
  const shown = items.filter((i) => matchesName(i.name, query) && (!onlyMissing || i.missing));
  const clear = () => setQuery("");

  return (
    <>
      <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
        <GuideSearchField value={query} onChange={setQuery} results={shown.length} className="min-w-60 flex-1 sm:max-w-md" />
        <Button type="button" variant="outline" aria-pressed={onlyMissing} className={cn(onlyMissing && "border-ink bg-ink text-white hover:bg-ink/90 hover:text-white")} onClick={() => setOnlyMissing((v) => !v)}>
          Faltan anotar ({missing})
        </Button>
      </div>

      {shown.length > 0 ? (
        <section aria-label="Bajadas de cada guía" className="grid items-start gap-4 xl:grid-cols-2">
          {shown.map((item) => (
            <Fragment key={item.id}>{item.card}</Fragment>
          ))}
        </section>
      ) : query.trim() && onlyMissing && items.some((i) => matchesName(i.name, query)) ? (
        <EmptyState
          action={
            <Button type="button" variant="outline" size="lg" onClick={() => setOnlyMissing(false)}>
              Mostrar todos los guías
            </Button>
          }
        >
          «{query.trim()}» ya tiene bajadas anotadas este día, por eso no aparece en «Faltan anotar».
        </EmptyState>
      ) : query.trim() ? (
        <NoGuideMatches query={query} onClear={clear} />
      ) : (
        <EmptyState>Ya anotaste las bajadas de todos los guías de este día.</EmptyState>
      )}
    </>
  );
}
