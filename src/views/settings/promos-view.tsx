import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { deletePromo, setPromoActive } from "@/controllers/settings.actions";
import type { Activity, Extra, Promo } from "@/models/types";
import { promoUnitText } from "@/views/bookings/promo-text";
import { SettingsNav } from "@/views/panel/settings-nav";
import { ActiveSwitch } from "@/views/shared/active-switch";
import { EmptyState } from "@/views/shared/empty-state";
import { Money } from "@/views/shared/money";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
import { DeleteSettingButton } from "./delete-setting-button";
import { PromoDialog } from "./promo-dialog";
import { RowAmount, RowDetail, SettingsList, SettingsRow } from "./settings-list";

/** Los nombres de lo que ya no se puede reservar de esta promo (una actividad o un adicional desactivado). */
function unavailableNames(promo: Promo, activities: Activity[], extras: Extra[]) {
  const off = (list: { id: number; active: boolean }[], id: number) => list.find((x) => x.id === id)?.active === false;
  return [
    ...promo.activities.filter((a) => off(activities, a.activityId)).map((a) => a.name),
    ...promo.extras.filter((e) => off(extras, e.extraId)).map((e) => e.name),
  ];
}

export function PromosView({ promos, activities, extras }: { promos: Promo[]; activities: Activity[]; extras: Extra[] }) {
  return (
    <PageContainer>
      <SettingsNav />
      <PageHeader
        title="Promos"
        description="Packs de actividades y adicionales con un solo precio, para todo el grupo o por persona. Al reservar se elige la promo y el sistema reparte el precio entre lo que incluye."
        action={activities.some((a) => a.active) ? <PromoDialog activities={activities} extras={extras} /> : undefined}
      />
      {activities.length === 0 ? (
        <EmptyState
          action={
            <Link href="/ajustes/actividades" className={buttonVariants({ size: "lg" })}>
              Ir a Actividades
            </Link>
          }
        >
          Antes de armar una promo hay que cargar las actividades que incluye.
        </EmptyState>
      ) : promos.length === 0 ? (
        <EmptyState>Todavía no cargaste promos. Para armar la primera, tocá Agregar promo.</EmptyState>
      ) : (
        <SettingsList>
          {promos.map((promo) => {
            const unavailable = unavailableNames(promo, activities, extras);
            return (
              <SettingsRow
                key={promo.id}
                title={promo.name}
                active={promo.active}
                inactiveLabel="Inactiva"
                aside={
                  <RowAmount label={promoUnitText(promo)}>
                    <Money cents={promo.priceCents} />
                  </RowAmount>
                }
                actions={
                  <>
                    <ActiveSwitch
                      id={promo.id}
                      active={promo.active}
                      name={promo.name}
                      action={setPromoActive}
                      deactivateTitle={`Desactivar ${promo.name}`}
                      deactivateDescription="Deja de ofrecerse en las reservas nuevas. No se borra nada: las reservas que ya la usaron quedan igual y la podés reactivar cuando quieras."
                    />
                    <PromoDialog promo={promo} activities={activities} extras={extras} />
                    <DeleteSettingButton
                      id={promo.id}
                      name={promo.name}
                      label={`Eliminar la promo ${promo.name}`}
                      title={`Eliminar la promo ${promo.name}`}
                      description="Se elimina la promo. Solo se puede si nunca se usó en una reserva."
                      confirmLabel="Eliminar promo"
                      success={`Se eliminó la promo ${promo.name}.`}
                      action={deletePromo}
                      active={promo.active}
                      setActive={setPromoActive}
                    />
                  </>
                }
              >
                <RowDetail>{[...promo.activities.map((a) => a.name), ...promo.extras.map((e) => e.name)].join(" + ")}</RowDetail>
                {unavailable.length > 0 && (
                  <Badge variant="warn" className="mt-2 h-auto whitespace-normal py-1">
                    No se puede usar: {unavailable.join(" y ")} {unavailable.length === 1 ? "está desactivado" : "están desactivados"}
                  </Badge>
                )}
              </SettingsRow>
            );
          })}
        </SettingsList>
      )}
    </PageContainer>
  );
}
