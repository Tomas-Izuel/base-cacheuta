import type { Promoter } from "@/models/types";
import { SettingsNav } from "@/views/panel/settings-nav";
import { EmptyState } from "@/views/shared/empty-state";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
import { SettingsList } from "@/views/settings/settings-list";
import { PromoterDialog } from "./promoter-dialog";
import { PromoterRow } from "./promoter-row";

/** Gestión de folleteros: alta, edición y desactivación. Nunca se borra: sus comisiones y pagos quedan en el historial. */
export function PromotersView({ promoters }: { promoters: Promoter[] }) {
  return (
    <PageContainer>
      <SettingsNav />
      <PageHeader
        title="Folleteros"
        description="Gente de afuera que trae reservas y cobra una comisión por cada una. Se les paga desde Liquidación."
        action={<PromoterDialog />}
      />
      {promoters.length === 0 ? (
        <EmptyState>Todavía no cargaste folleteros. Agregá el primero para poder marcarle comisiones al cobrar una reserva.</EmptyState>
      ) : (
        <SettingsList>
          {promoters.map((promoter) => (
            <PromoterRow key={promoter.id} promoter={promoter} />
          ))}
        </SettingsList>
      )}
    </PageContainer>
  );
}
