"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DateField } from "@/views/shared/date-field";

/** GET común: la fecha queda en la dirección, sin datos de nadie. */
export function UntilForm({ until, today }: { until: string; today: string }) {
  const [value, setValue] = useState(until);
  return (
    <form method="get" action="/guias/liquidacion" className="flex items-end gap-2">
      <div className="w-72 max-w-[calc(100vw-7rem)]">
        <DateField label="Pagar hasta el" name="hasta" value={value} onChange={setValue} max={today} />
      </div>
      <Button type="submit" variant="outline" size="lg">
        Ver
      </Button>
    </form>
  );
}
