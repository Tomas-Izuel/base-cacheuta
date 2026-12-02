"use client";

import { GuidesError } from "@/views/guides/guides-error";

// El mismo cartel que Guías: dice qué pasó y deja reintentar sin recargar a mano.
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return <GuidesError reset={reset} />;
}
