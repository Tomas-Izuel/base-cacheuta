"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { changePasswordSchema, signInSchema, type ChangePasswordInput, type SignInInput } from "@/models/auth.schema";
import type { ActionResult } from "@/models/types";
import { findAppUser, markPasswordChanged } from "@/models/users.model";
import { failure, invalidInput } from "./action-result";
import { requireSession } from "./session.controller";

// Un solo mensaje para todo: no se revela si falla el mail, la contraseña o el usuario.
const SIGN_IN_ERROR = "El mail o la contraseña no coinciden.";

export async function signIn(input: SignInInput): Promise<ActionResult> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { ok: false, message: SIGN_IN_ERROR };

  let appUser;
  try {
    // Sin fila en app_users, o inactiva, no entra: se cierra la sesión que recién se abrió.
    appUser = await findAppUser(data.user.id);
    if (!appUser?.active) {
      await supabase.auth.signOut({ scope: "local" });
      return { ok: false, message: SIGN_IN_ERROR };
    }
  } catch (err) {
    await supabase.auth.signOut({ scope: "local" });
    return failure(err, { action: "signIn", userId: data.user.id });
  }

  redirect(appUser.mustChangePassword ? "/cambiar-contrasena" : "/");
}

/** Sirve como `<form action={signOut}>`. */
export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/ingresar");
}

export async function changePassword(input: ChangePasswordInput): Promise<ActionResult> {
  const me = await requireSession();

  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) {
      if (error.code === "same_password") {
        return {
          ok: false,
          message: "Elegí una contraseña distinta de la anterior.",
          fieldErrors: { password: ["Elegí una contraseña distinta de la anterior."] },
        };
      }
      if (error.code === "weak_password") {
        return {
          ok: false,
          message: "La contraseña es muy fácil de adivinar.",
          fieldErrors: { password: ["La contraseña es muy fácil de adivinar. Probá con una más larga o con números y letras."] },
        };
      }
      throw error;
    }
    await markPasswordChanged(me.id);
  } catch (err) {
    return failure(err, { action: "changePassword", userId: me.id });
  }

  redirect("/");
}
