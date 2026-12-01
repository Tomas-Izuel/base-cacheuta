import type { Guide } from "@/models/types";
import { SettingsNav } from "@/views/panel/settings-nav";
import { EmptyState } from "@/views/shared/empty-state";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
import { SettingsList } from "@/views/settings/settings-list";
import { GuideDialog } from "./guide-dialog";
import { GuideRow } from "./guide-row";

export type GuideWithUser = Guide & { userName: string | null };
export type LinkableUser = { id: string; fullName: string };

/** Gestión de guías: alta, edición y desactivación. Nunca se borra: el historial de bajadas y pagos queda. */
export function GuidesView({ guides, linkableUsers }: { guides: GuideWithUser[]; linkableUsers: LinkableUser[] }) {
  return (
    <PageContainer>
      <SettingsNav />
      <PageHeader
        title="Guías"
        description="Quiénes salen a guiar. Con ellos se anotan las bajadas de cada día y se hace la liquidación."
        action={<GuideDialog linkableUsers={linkableUsers} />}
      />
      {guides.length === 0 ? (
        <EmptyState>Todavía no cargaste guías. Agregá el primero para poder anotar bajadas.</EmptyState>
      ) : (
        <SettingsList>
          {guides.map((guide) => (
            <GuideRow key={guide.id} guide={guide} linkableUsers={linkableUsers} />
          ))}
        </SettingsList>
      )}
    </PageContainer>
  );
}
