"use client";

import { useSelectedLayoutSegment } from "next/navigation";
import { SegmentedNav } from "@/views/shared/segmented-nav";

/**
 * Las dos pantallas del cuaderno de guías: anotar bajadas y liquidar. Cuelga del layout de Guías para no volver a montarse.
 * "Anotar bajadas" va a /guias/conteo, que redirige a hoy: el layout persiste y un "hoy" guardado acá quedaría viejo.
 */
export function GuidesNav() {
  const current = useSelectedLayoutSegment() === "conteo" ? "count" : "settlement";
  return (
    <SegmentedNav
      label="Guías"
      current={current}
      itemClassName="sm:px-5"
      items={[
        { key: "count", href: "/guias/conteo", label: "Anotar bajadas" },
        { key: "settlement", href: "/guias/liquidacion", label: "Liquidación" },
      ]}
    />
  );
}
