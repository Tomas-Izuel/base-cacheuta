import { setPromoterActive } from "@/controllers/promoters.actions";
import type { Promoter } from "@/models/types";
import { ActiveSwitch } from "@/views/shared/active-switch";
import { WhatsAppLink } from "@/views/shared/whatsapp-link";
import { RowDetail, SettingsRow } from "@/views/settings/settings-list";
import { PromoterDialog } from "./promoter-dialog";
import { commissionRuleText } from "./commission-rule";

export function PromoterRow({ promoter }: { promoter: Promoter }) {
  return (
    <SettingsRow
      title={promoter.fullName}
      active={promoter.active}
      inactiveLabel="Desactivado"
      actions={
        <>
          <ActiveSwitch
            id={promoter.id}
            active={promoter.active}
            name={promoter.fullName}
            action={setPromoterActive}
            deactivateTitle={`Desactivar a ${promoter.fullName}`}
            deactivateDescription="No va a aparecer para marcarle comisiones. Su historial se conserva y, si le quedan comisiones sin pagar, las ves igual en la liquidación."
          />
          <PromoterDialog promoter={promoter} />
        </>
      }
    >
      <RowDetail>
        <WhatsAppLink phone={promoter.phone} className="inline-flex min-h-11 items-center gap-1.5 text-ink underline underline-offset-4 lg:min-h-0" />
        {" · "}
        {promoter.payoutAccount}
      </RowDetail>
      <RowDetail>Cobra {commissionRuleText(promoter)}</RowDetail>
    </SettingsRow>
  );
}
