// Armado del ActionResult de error, compartido por todas las actions.
import "server-only";
import { z } from "zod";
import { DomainError, GENERIC_ERROR_MESSAGE, toDomainError } from "@/lib/errors";
import type { ActionResult } from "@/models/types";

export function invalidInput(error: z.ZodError): ActionResult<never> {
  return { ok: false, message: "Revisá los campos marcados.", fieldErrors: z.flattenError(error).fieldErrors };
}

/**
 * DomainError (o error de RPC conocido) → su mensaje; cualquier otra cosa se loguea y devuelve el
 * texto genérico. `context` lleva solo ids: nunca mails, nombres ni teléfonos.
 */
export function failure(err: unknown, context: Record<string, unknown>): ActionResult<never> {
  const domain =
    err instanceof DomainError
      ? err
      : err && typeof err === "object" && "message" in err
        ? toDomainError(err as { code?: string; message: string; details?: string | null })
        : null;
  if (domain) return { ok: false, message: domain.message, code: domain.code, detail: domain.detail };

  const e = err as { name?: string; code?: string; message?: string };
  // Sin `message`: los errores de Auth pueden citar el mail.
  console.error("[action]", { ...context, name: e?.name, code: e?.code, status: (err as { status?: number })?.status });
  return { ok: false, message: GENERIC_ERROR_MESSAGE };
}
