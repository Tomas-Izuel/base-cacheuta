import { requireRole } from "@/controllers/session.controller";
import { listUsers } from "@/controllers/users.controller";
import { UsersView } from "@/views/users/users-view";

export const metadata = { title: "Usuarios" };

export default async function UsersPage() {
  const me = await requireRole("admin");
  const { users, linkableGuides } = await listUsers();
  return <UsersView users={users} linkableGuides={linkableGuides} currentUserId={me.id} />;
}
