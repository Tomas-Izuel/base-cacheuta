import { setExtraActive } from "@/controllers/settings.actions";
import type { Extra } from "@/models/types";
import { SettingsNav } from "@/views/panel/settings-nav";
import { EmptyState } from "@/views/shared/empty-state";
import { Money } from "@/views/shared/money";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
import { ActiveToggle } from "@/views/shared/active-toggle";
import { ExtraDialog } from "./extra-dialog";
import { RowFact, RowFacts, SettingsList, SettingsRow } from "./settings-list";

export function ExtrasView({ extras }: { extras: Extra[] }) {
  return (
    <PageContainer>
      <SettingsNav />
      <PageHeader
        title="Adicionales"
        description="Lo que se suma a una reserva, como el transporte, el almuerzo o las termas. Se cobra por persona."
        action={<ExtraDialog />}
      />
      {extras.length === 0 ? (
        <EmptyState>Todavía no cargaste adicionales. Para sumar el primero, tocá Agregar adicional.</EmptyState>
      ) : (
        <SettingsList>
          {extras.map((extra) => (
            <SettingsRow
              key={extra.id}
              title={extra.name}
              active={extra.active}
              inactiveLabel="Inactivo"
              actions={
                <>
                  <ExtraDialog extra={extra} />
                  <ActiveToggle
                    id={extra.id}
                    active={extra.active}
                    name={extra.name}
                    action={setExtraActive}
                    deactivateTitle={`Desactivar ${extra.name}`}
                    deactivateDescription="Deja de ofrecerse en las reservas nuevas. No se borra nada: las reservas que ya lo tienen quedan igual y lo podés reactivar cuando quieras."
                  />
                </>
              }
            >
              <RowFacts>
                <RowFact label="Precio por persona">
                  <Money cents={extra.priceCents} />
                </RowFact>
              </RowFacts>
            </SettingsRow>
          ))}
        </SettingsList>
      )}
    </PageContainer>
  );
}
