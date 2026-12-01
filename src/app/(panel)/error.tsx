"use client";

import { Button } from "@/components/ui/button";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";

/** Si un controller falla, esto reemplaza la pantalla por defecto de Next: dice qué hacer, sin términos técnicos. */
export default function PanelError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <PageContainer>
      <PageHeader
        title="No pudimos cargar esta pantalla"
        description="No se perdió nada de lo que cargaste. Probá de nuevo; si sigue igual, revisá la conexión o avisale a quien administra el sistema."
      />
      <div>
        <Button size="lg" onClick={() => retry()}>
          Probar de nuevo
        </Button>
      </div>
    </PageContainer>
  );
}
