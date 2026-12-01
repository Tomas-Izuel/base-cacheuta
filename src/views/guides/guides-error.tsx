"use client";

import { Button } from "@/components/ui/button";
import { FormAlert } from "@/views/shared/form-alert";
import { PageContainer } from "@/views/shared/page-container";

/** Límite de error de las pantallas de guías: dice qué pasó y deja reintentar sin recargar a mano. */
export function GuidesError({ reset }: { reset: () => void }) {
  return (
    <PageContainer>
      <FormAlert message="No pudimos cargar esta pantalla. Revisá tu conexión e intentá de nuevo." />
      <div>
        <Button variant="outline" size="lg" onClick={reset}>
          Intentar de nuevo
        </Button>
      </div>
    </PageContainer>
  );
}
