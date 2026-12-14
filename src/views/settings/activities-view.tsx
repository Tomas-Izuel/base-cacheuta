import { Badge } from "@/components/ui/badge";
import { deleteActivity, setActivityActive } from "@/controllers/settings.actions";
import type { Activity } from "@/models/types";
import { SettingsNav } from "@/views/panel/settings-nav";
import { EmptyState } from "@/views/shared/empty-state";
import { Money } from "@/views/shared/money";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
import { ActiveSwitch } from "@/views/shared/active-switch";
import { ActivityDialog } from "./activity-dialog";
import { DeleteSettingButton } from "./delete-setting-button";
import { RowAmount, RowDetail, SettingsList, SettingsRow } from "./settings-list";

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
              aside={
                <RowAmount label="por persona">
                  <Money cents={activity.priceCents} />
                </RowAmount>
              }
              actions={
                <>
                  <ActiveSwitch
                    id={activity.id}
                    active={activity.active}
                    name={activity.name}
                    action={setActivityActive}
                    deactivateTitle={`Desactivar ${activity.name}`}
                    deactivateDescription="Deja de ofrecerse para reservar. No se borra nada: las reservas y los conteos que ya tiene quedan guardados y la podés reactivar cuando quieras."
                  />
                  <ActivityDialog activity={activity} />
                  <DeleteSettingButton
                    id={activity.id}
                    name={activity.name}
                    label={`Eliminar la actividad ${activity.name}`}
                    title={`Eliminar la actividad ${activity.name}`}
                    description="Se eliminan también sus horarios en las temporadas. Solo se puede si nunca tuvo reservas, bajadas de guías ni egresos, y no está en ninguna promo."
                    confirmLabel="Eliminar actividad"
                    success={`Se eliminó la actividad ${activity.name}.`}
                    action={deleteActivity}
                    active={activity.active}
                    setActive={setActivityActive}
                  />
                </>
              }
            >
              <RowDetail>Cupo {activity.capacity} personas</RowDetail>
              <RowDetail>
                {activity.guideRateCents === 0 ? (
                  <Badge variant="warn">Falta cargar el pago al guía</Badge>
                ) : (
                  <>
                    Guía: <Money cents={activity.guideRateCents} /> por bajada
                  </>
                )}
              </RowDetail>
            </SettingsRow>
          ))}
        </SettingsList>
      )}
    </PageContainer>
  );
}
