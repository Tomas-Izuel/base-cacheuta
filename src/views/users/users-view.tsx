import type { UserWithGuide } from "@/controllers/users.controller";
import { SettingsNav } from "@/views/panel/settings-nav";
import { EmptyState } from "@/views/shared/empty-state";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
import { CreateUserDialog } from "./create-user-dialog";
import { UserRow } from "./user-row";
import type { LinkableGuide } from "./user-guide-field";

export function UsersView({
  users,
  linkableGuides,
  currentUserId,
}: {
  users: UserWithGuide[];
  linkableGuides: LinkableGuide[];
  currentUserId: string;
}) {
  return (
    <PageContainer>
      <SettingsNav />
      <PageHeader
        title="Usuarios"
        description="Quién puede entrar al sistema. Si alguien se olvida la contraseña, la restablecés desde acá."
        action={<CreateUserDialog linkableGuides={linkableGuides} />}
      />
      {users.length === 0 ? (
        <EmptyState>Todavía no hay usuarios. Para sumar a alguien, tocá Agregar persona.</EmptyState>
      ) : (
        <ul className="surface divide-y divide-line overflow-hidden rounded-2xl">
          {users.map((user) => (
            <UserRow key={user.id} user={user} isSelf={user.id === currentUserId} />
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
