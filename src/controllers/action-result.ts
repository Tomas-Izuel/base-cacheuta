// Armado del ActionResult de error, compartido por todas las actions.
import "server-only";
import { z } from "zod";
import { DomainError, GENERIC_ERROR_MESSAGE, toDomainError } from "@/lib/errors";
import type { ActionResult } from "@/models/types";

/** Errores por campo con la ruta completa ("extras.0.quantity"), así RHF los pone bajo el input justo. */
export function invalidInput(error: z.ZodError): ActionResult<never> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) (fieldErrors[issue.path.join(".")] ??= []).push(issue.message);
  const { "": formErrors, ...rest } = fieldErrors;
  return { ok: false, message: formErrors?.[0] ?? "Revisá los campos marcados.", fieldErrors: rest };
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

export const idSchema = z.number().int().positive();

export const notFound = (what: string): ActionResult<never> => ({ ok: false, message: `No encontramos ${what}. Recargá la página.` });

export const fieldError = (field: string, message: string): ActionResult<never> => ({ ok: false, message, fieldErrors: { [field]: [message] } });

/** failure() + el campo donde va el mensaje, si el código es de los que la pantalla muestra bajo un input. */
export function rpcFailure(err: unknown, context: Record<string, unknown>, fieldOfCode: Record<string, string>): ActionResult<never> {
  const result = failure(err, context);
  const field = !result.ok && result.code ? fieldOfCode[result.code] : undefined;
  return field && !result.ok ? { ...result, fieldErrors: { [field]: [result.message] } } : result;
}
