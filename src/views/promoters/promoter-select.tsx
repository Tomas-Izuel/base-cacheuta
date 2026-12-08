"use client";

import type { ControllerRenderProps, ControllerFieldState, FieldValues } from "react-hook-form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Promoter } from "@/models/types";
import { commissionRuleText } from "@/views/promoters/commission-rule";
import { FormField } from "@/views/shared/form-field";

/** "¿Quién la trajo?": el folletero de una reserva, con su regla de cobro como ayuda. Va dentro de un Controller. */
export function PromoterSelect<T extends FieldValues>({
  promoters,
  field,
  fieldState,
}: {
  promoters: Pick<Promoter, "id" | "fullName" | "commissionMode" | "commissionValue">[];
  field: ControllerRenderProps<T>;
  fieldState: ControllerFieldState;
}) {
  const items = promoters.map((p) => ({ value: String(p.id), label: p.fullName }));
  const value = field.value === "" || field.value == null ? null : String(field.value);
  const chosen = promoters.find((p) => String(p.id) === value);

  return (
    <FormField label="¿Quién la trajo?" error={fieldState.error?.message} hint={chosen ? `Cobra ${commissionRuleText(chosen)}.` : undefined}>
      {(c) => (
        <Select items={items} value={value} onValueChange={field.onChange}>
          <SelectTrigger {...c} className="w-full" onBlur={field.onBlur}>
            <SelectValue placeholder="Elegí el folletero" />
          </SelectTrigger>
          <SelectContent>
            {items.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </FormField>
  );
}
