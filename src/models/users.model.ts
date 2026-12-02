// Usuarios del sistema (tabla app_users + usuarios de Auth). Único módulo que usa el cliente admin.
// Lecturas con la sesión de quien llama (RLS); escrituras con la clave secreta, y el controller
// verifica antes que quien llama sea admin.
import "server-only";
import type { Tables } from "@/lib/database.types";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { AppUser, Role } from "./types";
import type { GuideLink } from "./users.schema";

const COLUMNS = "id, email, full_name, role, must_change_password, active, created_at";
// Un ban de 100 años: Auth no tiene "baneado para siempre".
const BAN_FOREVER = "876000h";
// Hoy hay un puñado de usuarios; el tope evita que PostgREST trunque en silencio.
const LIST_LIMIT = 200;

export type UserWithGuide = AppUser & { guideName: string | null };

type AppUserRow = Omit<Tables<"app_users">, "created_by">;

const toAppUser = (row: AppUserRow): AppUser => ({
  id: row.id,
  email: row.email,
  fullName: row.full_name,
  role: row.role as Role,
  mustChangePassword: row.must_change_password,
  active: row.active,
  createdAt: row.created_at,
});

/** Fila de app_users del usuario de Auth; con la sesión, RLS deja ver la propia aunque tenga contraseña temporal. */
export async function findAppUser(id: string): Promise<AppUser | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("app_users").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? toAppUser(data) : null;
}

/** Con el nombre del guía vinculado (hay tres FK de guides a app_users: se nombra `guides_user_id_fkey`). */
export async function listAppUsers(): Promise<UserWithGuide[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("app_users")
    .select(`${COLUMNS}, guides!guides_user_id_fkey(full_name)`)
    .order("full_name")
    .order("id")
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data.map((row) => ({ ...toAppUser(row), guideName: row.guides?.full_name ?? null }));
}

type NewUser = {
  email: string;
  fullName: string;
  role: Role;
  temporaryPassword: string;
  createdBy: string;
  guide?: GuideLink;
};

/**
 * Alta: usuario de Auth con mail confirmado + la RPC `create_app_user` (fila de app_users y, si hay `guide`,
 * el vínculo o el guía nuevo, en una transacción). Devuelve 'email_taken' si el mail ya existe. Si la RPC
 * falla se borra el usuario de Auth y el error se relanza (`guide_not_linkable` llega como DomainError).
 */
export async function createAppUser(input: NewUser): Promise<"created" | "email_taken"> {
  const admin = createAdminClient();

  const { data, error } = await admin.auth.admin.createUser({
    email: input.email,
    password: input.temporaryPassword,
    email_confirm: true,
  });
  if (error) {
    if (error.code === "email_exists") return "email_taken";
    throw error;
  }

  const { error: insertError } = await admin.rpc("create_app_user", {
    p_id: data.user.id,
    p_email: input.email,
    p_full_name: input.fullName,
    p_role: input.role,
    p_created_by: input.createdBy,
    p_guide_id: input.guide?.mode === "existing" ? input.guide.guideId : undefined,
    p_guide_phone: input.guide?.mode === "new" ? input.guide.phone : undefined,
  });
  if (insertError) {
    // Compensación: sin fila en app_users el usuario de Auth quedaría huérfano.
    const { error: cleanupError } = await admin.auth.admin.deleteUser(data.user.id);
    if (cleanupError) console.error("[users] usuario de Auth huérfano", { userId: data.user.id, code: cleanupError.code });
    if (insertError.code === "23505") return "email_taken";
    throw insertError;
  }
  return "created";
}

/**
 * Restablecer: marca la contraseña como temporal PRIMERO (si algo falla después, el cambio
 * obligatorio ya vale), cambia la contraseña y cierra todas las sesiones. false = no existe.
 */
export async function resetAppUserPassword(userId: string, temporaryPassword: string): Promise<boolean> {
  const admin = createAdminClient();

  const { data, error } = await admin
    .from("app_users")
    .update({ must_change_password: true })
    .eq("id", userId)
    .select("id");
  if (error) throw error;
  if (data.length === 0) return false;

  const { error: passwordError } = await admin.auth.admin.updateUserById(userId, { password: temporaryPassword });
  if (passwordError) throw passwordError;

  const { error: revokeError } = await admin.rpc("revoke_user_sessions", { p_user_id: userId });
  if (revokeError) throw revokeError;
  return true;
}

/** Primer ingreso: la persona ya eligió su contraseña. */
export async function markPasswordChanged(userId: string): Promise<void> {
  const { error } = await createAdminClient()
    .from("app_users")
    .update({ must_change_password: false })
    .eq("id", userId);
  if (error) throw error;
}

/**
 * Desactivar: active=false (RLS corta al instante) → ban en Auth → cierre de sesiones.
 * Reactivar al revés (primero el desban): si algo falla a mitad de camino, la persona sigue bloqueada.
 * false = no existe.
 */
export async function setAppUserActive(userId: string, active: boolean): Promise<boolean> {
  const admin = createAdminClient();

  const setFlag = async () => {
    const { data, error } = await admin.from("app_users").update({ active }).eq("id", userId).select("id");
    if (error) throw error;
    return data.length > 0;
  };
  const setBan = async () => {
    const { error } = await admin.auth.admin.updateUserById(userId, { ban_duration: active ? "none" : BAN_FOREVER });
    if (error) throw error;
  };

  if (active) {
    await setBan();
    return setFlag();
  }
  if (!(await setFlag())) return false;
  await setBan();
  const { error } = await admin.rpc("revoke_user_sessions", { p_user_id: userId });
  if (error) throw error;
  return true;
}
