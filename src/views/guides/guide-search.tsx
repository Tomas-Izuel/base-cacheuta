"use client";

import { useId } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, foldText } from "@/lib/utils";
import { EmptyState } from "@/views/shared/empty-state";

export const matchesName = (name: string, query: string) => foldText(name).includes(foldText(query.trim()));

/**
 * Campo "Buscar guía". El texto vive solo en el estado de quien lo usa: los nombres son datos personales
 * (Ley 25.326), así que nunca van a la dirección.
 */
export function GuideSearchField({
  value,
  onChange,
  results,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  /** Cuántos guías quedan a la vista: se anuncia al lector de pantalla mientras se escribe. */
  results: number;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="font-medium">
        Buscar guía
      </label>
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={id}
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="off"
          placeholder="Escribí un nombre"
          className="pr-24 pl-10 [&::-webkit-search-cancel-button]:hidden"
        />
        {value && (
          <Button type="button" variant="ghost" onClick={() => onChange("")} className="absolute top-0 right-0 h-11 rounded-xl px-3">
            <X aria-hidden />
            Borrar
          </Button>
        )}
      </div>
      <p aria-live="polite" className="sr-only">
        {value.trim() ? (results === 1 ? "1 guía" : `${results} guías`) : ""}
      </p>
    </div>
  );
}

/** Lo que se ve cuando la búsqueda no encuentra a nadie: dice qué pasó y cómo volver. */
export function NoGuideMatches({ query, onClear }: { query: string; onClear: () => void }) {
  return (
    <EmptyState
      action={
        <Button type="button" variant="outline" size="lg" onClick={onClear}>
          Borrar la búsqueda
        </Button>
      }
    >
      Ningún guía coincide con «{query.trim()}». Revisá cómo está escrito o probá con otro nombre.
    </EmptyState>
  );
}
