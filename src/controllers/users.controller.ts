import "server-only";
import { listGuides } from "@/models/guides.model";
import { listAppUsers, type UserWithGuide } from "@/models/users.model";
import { requireRole } from "./session.controller";

export type { UserWithGuide };
export type LinkableGuide = { id: number; fullName: string };

/** Usuarios y los guías que se les pueden vincular en el alta: activos y sin usuario, por nombre. */
export async function listUsers(): Promise<{
  users: UserWithGuide[];
  linkableGuides: LinkableGuide[];
}> {
  await requireRole("admin");
  const [users, guides] = await Promise.all([listAppUsers(), listGuides()]);
  const linkableGuides = guides
    .filter((g) => g.active && !g.userId)
    .map((g) => ({ id: g.id, fullName: g.fullName }));
  return { users, linkableGuides };
}
