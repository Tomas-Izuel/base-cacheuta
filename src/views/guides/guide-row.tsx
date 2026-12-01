import { setGuideActive } from "@/controllers/guides.actions";
import { ActiveToggle } from "@/views/shared/active-toggle";
import { SettingsRow } from "@/views/settings/settings-list";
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
          <GuideDialog guide={guide} linkableUsers={linkableUsers} />
          <ActiveToggle
            id={guide.id}
            active={guide.active}
            name={guide.fullName}
            action={setGuideActive}
            deactivateTitle={`Desactivar a ${guide.fullName}`}
            deactivateDescription="No va a aparecer para cargarle bajadas. Su historial se conserva y, si le quedan bajadas sin pagar, las ves igual en la liquidación."
          />
        </>
      }
    >
      <a href={`tel:${guide.phone}`} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4 lg:min-h-0">
        {guide.phone}
      </a>
      {guide.userName && <p className="text-muted-foreground">Usuario del sistema: {guide.userName}</p>}
    </SettingsRow>
  );
}
