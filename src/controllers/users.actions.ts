"use server";

import { randomInt } from "node:crypto";
import { refresh } from "next/cache";
import { z } from "zod";
import { createUserSchema, type CreateUserInput } from "@/models/users.schema";
import type { ActionResult } from "@/models/types";
import { createAppUser, resetAppUserPassword, setAppUserActive as setActive } from "@/models/users.model";
import { failure, invalidInput } from "./action-result";
import { requireRole } from "./session.controller";

// Sin 0/O ni 1/l/I: se la dictan a una persona por teléfono o se la pasan escrita.
const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

function generateTemporaryPassword(): string {
  return Array.from({ length: 10 }, () => PASSWORD_ALPHABET[randomInt(PASSWORD_ALPHABET.length)]).join("");
}

const userId = z.uuid();
const NOT_FOUND = "No encontramos a esa persona. Recargá la página.";

export async function createUser(input: CreateUserInput): Promise<ActionResult<{ temporaryPassword: string }>> {
  const me = await requireRole("admin");

  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  const temporaryPassword = generateTemporaryPassword();
  try {
    const result = await createAppUser({ ...parsed.data, temporaryPassword, createdBy: me.id });
    if (result === "email_taken") {
      const message = "Ya hay una persona con ese mail. Usá otro o restablecele la contraseña.";
      return { ok: false, message, fieldErrors: { email: [message] } };
    }
  } catch (err) {
    const guideId = "guide" in parsed.data && parsed.data.guide.mode === "existing" ? parsed.data.guide.guideId : undefined;
    const result = failure(err, { action: "createUser", actorId: me.id, guideId });
    // Alguien tomó o desactivó ese guía entre que se abrió el diálogo y se guardó.
    return !result.ok && result.code === "guide_not_linkable"
      ? { ...result, fieldErrors: { "guide.guideId": [result.message] } }
      : result;
  }

  refresh();
  return { ok: true, data: { temporaryPassword } };
}

export async function resetPassword(id: string): Promise<ActionResult<{ temporaryPassword: string }>> {
  const me = await requireRole("admin");

  const parsedId = userId.safeParse(id);
  if (!parsedId.success) return { ok: false, message: NOT_FOUND };

  const temporaryPassword = generateTemporaryPassword();
  try {
    if (!(await resetAppUserPassword(parsedId.data, temporaryPassword))) return { ok: false, message: NOT_FOUND };
  } catch (err) {
    return failure(err, { action: "resetPassword", actorId: me.id, userId: parsedId.data });
  }

  refresh();
  return { ok: true, data: { temporaryPassword } };
}

export async function setUserActive(id: string, active: boolean): Promise<ActionResult> {
  const me = await requireRole("admin");

  const parsedId = userId.safeParse(id);
  if (!parsedId.success) return { ok: false, message: NOT_FOUND };
  if (typeof active !== "boolean") return { ok: false, message: "Revisá los datos e intentá de nuevo." };
  if (!active && parsedId.data === me.id) {
    return { ok: false, message: "No podés desactivar tu propio usuario." };
  }

  try {
    if (!(await setActive(parsedId.data, active))) return { ok: false, message: NOT_FOUND };
  } catch (err) {
    return failure(err, { action: "setUserActive", actorId: me.id, userId: parsedId.data });
  }

  refresh();
  return { ok: true, data: undefined };
}
