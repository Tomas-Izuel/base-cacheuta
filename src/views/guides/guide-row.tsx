import { Badge } from "@/components/ui/badge";
import { setGuideActive } from "@/controllers/guides.actions";
import { ActiveSwitch } from "@/views/shared/active-switch";
import { RowDetail, SettingsRow } from "@/views/settings/settings-list";
import { GuideDialog } from "./guide-dialog";
import type { GuideWithUser, LinkableUser } from "./guides-view";

export function GuideRow({ guide, linkableUsers }: { guide: GuideWithUser; linkableUsers: LinkableUser[] }) {
  return (
    <SettingsRow
      title={guide.fullName}
      active={guide.active}
      inactiveLabel="Desactivado"
      actions={
        <>
          <ActiveSwitch
            id={guide.id}
            active={guide.active}
            name={guide.fullName}
            action={setGuideActive}
            deactivateTitle={`Desactivar a ${guide.fullName}`}
            deactivateDescription="No va a aparecer para cargarle bajadas. Su historial se conserva y, si le quedan bajadas sin pagar, las ves igual en la liquidación."
          />
          <GuideDialog guide={guide} linkableUsers={linkableUsers} />
        </>
      }
    >
      <RowDetail>
        <a href={`tel:${guide.phone}`} className="inline-flex min-h-11 items-center text-ink underline underline-offset-4 lg:min-h-0">
          {guide.phone}
        </a>
        {guide.payoutAccount && ` · ${guide.payoutAccount}`}
      </RowDetail>
      {!guide.payoutAccount && (
        <p>
          <Badge variant="warn">Falta alias o CBU</Badge>
        </p>
      )}
      {guide.userName && <RowDetail>Usuario del sistema: {guide.userName}</RowDetail>}
    </SettingsRow>
  );
}
