"use client";

import type { ComponentProps } from "react";
import { TextField } from "./form-field";

/**
 * Campo de pesos: se escribe "12.500" o "12.500,50" y el esquema (`money` en fields.schema)
 * lo pasa a centavos. Teclado numérico en celular.
 */
export function MoneyField(props: Omit<ComponentProps<typeof TextField>, "prefix" | "inputMode">) {
  return <TextField placeholder="12.500" autoComplete="off" {...props} prefix="$" inputMode="decimal" />;
}
