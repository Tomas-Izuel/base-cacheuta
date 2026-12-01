// Verificación real de sesión y rol. El proxy solo hace el chequeo optimista del JWT.
// El rol sale SIEMPRE de app_users, nunca del JWT ni de user_metadata.
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { findAppUser } from "@/models/users.model";
import type { AppUser, Role } from "@/models/types";

// Una vez por request, aunque la llamen la página, el layout y la action.
const getCurrentUser = cache(async (): Promise<AppUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  return userId ? findAppUser(userId) : null;
});

/** Sin sesión o usuario inactivo → /ingresar. */
export async function requireSession(): Promise<AppUser> {
  const user = await getCurrentUser();
  if (!user || !user.active) redirect("/ingresar");
  return user;
}

/** requireSession + cambio de contraseña pendiente → /cambiar-contrasena + rol insuficiente → /sin-acceso. */
export async function requireRole(role: Role): Promise<AppUser> {
  const user = await requireSession();
  if (user.mustChangePassword) redirect("/cambiar-contrasena");
  if (user.role !== role) redirect("/sin-acceso");
  return user;
}
