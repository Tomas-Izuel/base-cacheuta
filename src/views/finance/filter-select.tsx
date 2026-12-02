"use client";

import { useRouter } from "next/navigation";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormField } from "@/views/shared/form-field";

const ALL = "all";

/**
 * Un filtro de lista: al elegir, la dirección cambia y la lista se vuelve a leer. `baseHref` es la pantalla con el
 * período y los demás filtros; el servidor lo arma, así la dirección sigue siendo lo único que guarda el estado.
 */
export function FilterSelect({
  label,
  param,
  value,
  allLabel,
  options,
  baseHref,
}: {
  label: string;
  param: string;
  value: string | null;
  allLabel: string;
  options: { value: string; label: string }[];
  baseHref: string;
}) {
  const router = useRouter();
  // Un filtro que apunta a algo que ya no está en la lista (una actividad desactivada) sigue aplicado y se dice.
  const unlisted = value !== null && !options.some((o) => o.value === value);
  const items = [{ value: ALL, label: allLabel }, ...options, ...(unlisted ? [{ value, label: "Una que ya no se usa" }] : [])];

  return (
    <FormField label={label} className="w-full sm:w-64">
      {(control) => (
        <Select
          items={items}
          value={value ?? ALL}
          onValueChange={(next) => router.push(next === ALL ? baseHref : `${baseHref}&${param}=${next}`)}
        >
          <SelectTrigger {...control} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {items.map((item) => (
              <SelectItem key={item.value} value={item.value}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}
