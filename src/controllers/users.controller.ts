import "server-only";
import { listAppUsers } from "@/models/users.model";
import type { AppUser } from "@/models/types";
import { requireRole } from "./session.controller";

export async function listUsers(): Promise<AppUser[]> {
  await requireRole("admin");
  return listAppUsers();
}
