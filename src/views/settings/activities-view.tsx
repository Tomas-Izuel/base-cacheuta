import { Badge } from "@/components/ui/badge";
import { setActivityActive } from "@/controllers/settings.actions";
import type { Activity } from "@/models/types";
import { SettingsNav } from "@/views/panel/settings-nav";
import { EmptyState } from "@/views/shared/empty-state";
import { Money } from "@/views/shared/money";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
import { ActiveToggle } from "@/views/shared/active-toggle";
import { ActivityDialog } from "./activity-dialog";
import { RowFact, RowFacts, SettingsList, SettingsRow } from "./settings-list";

export function ActivitiesView({ activities }: { activities: Activity[] }) {
  return (
    <PageContainer>
      <SettingsNav />
      <PageHeader
        title="Actividades"
        description="Lo que ofrece la base. El pago al guía por bajada es lo que gana cada guía por cada salida que hace: se usa en la liquidación semanal."
        action={<ActivityDialog />}
      />
      {activities.length === 0 ? (
        <EmptyState>
          Todavía no cargaste actividades. Agregá la primera: es lo primero que hay que cargar, porque las temporadas y
          los horarios dependen de ellas.
        </EmptyState>
      ) : (
        <SettingsList>
          {activities.map((activity) => (
            <SettingsRow
              key={activity.id}
              title={activity.name}
              active={activity.active}
              actions={
                <>
                  <ActivityDialog activity={activity} />
                  <ActiveToggle
                    id={activity.id}
                    active={activity.active}
                    name={activity.name}
                    action={setActivityActive}
                    deactivateTitle={`Desactivar ${activity.name}`}
                    deactivateDescription="Deja de ofrecerse para reservar. No se borra nada: las reservas y los conteos que ya tiene quedan guardados y la podés reactivar cuando quieras."
                  />
                </>
              }
            >
              <RowFacts>
                <RowFact label="Precio por persona">
                  <Money cents={activity.priceCents} />
                </RowFact>
                <RowFact label="Cupo por salida">{activity.capacity} personas</RowFact>
                <RowFact label="Pago al guía por bajada">
                  {activity.guideRateCents === 0 ? (
                    <Badge variant="warn">Falta cargarlo</Badge>
                  ) : (
                    <Money cents={activity.guideRateCents} />
                  )}
                </RowFact>
              </RowFacts>
            </SettingsRow>
          ))}
        </SettingsList>
      )}
    </PageContainer>
  );
}
