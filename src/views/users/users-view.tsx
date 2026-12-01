import type { AppUser } from "@/models/types";
import { SettingsNav } from "@/views/panel/settings-nav";
import { EmptyState } from "@/views/shared/empty-state";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
import { CreateUserDialog } from "./create-user-dialog";
import { UserRow } from "./user-row";

export function UsersView({ users, currentUserId }: { users: AppUser[]; currentUserId: string }) {
  return (
    <PageContainer>
      <SettingsNav />
      <PageHeader
        title="Usuarios"
        description="Quién puede entrar al sistema. Si alguien se olvida la contraseña, la restablecés desde acá."
        action={<CreateUserDialog />}
      />
      {users.length === 0 ? (
        <EmptyState>Todavía no hay usuarios. Para sumar a alguien, tocá Agregar persona.</EmptyState>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {users.map((user) => (
            <UserRow key={user.id} user={user} isSelf={user.id === currentUserId} />
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
