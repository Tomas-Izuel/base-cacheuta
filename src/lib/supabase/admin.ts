// Cliente con la clave secreta: se salta RLS. Se importa SOLO desde src/models/users.model.ts
// (alta de usuarios de Auth y escritura de app_users, siempre después de requireRole('admin')) y desde
// settings.model.ts (importHolidays, para la tarea mensual de feriados, que no tiene usuario).
import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

export function createAdminClient() {
  return createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
