"use client";

import { useState, useTransition } from "react";
import { useForm, type DefaultValues, type FieldValues, type Path } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { input, output, ZodType } from "zod";
import type { ActionResult } from "@/models/types";

/**
 * Formulario con el esquema del modelo, validado en el cliente y otra vez en la Server Action.
 * La action recibe los valores crudos del formulario; sus `fieldErrors` se muestran debajo
 * del mismo input que los del cliente y el resto va en `formError`.
 */
export function useActionForm<S extends ZodType<unknown, FieldValues>, TData = void>({
  schema,
  defaultValues,
  action,
  onSuccess,
}: {
  schema: S;
  defaultValues: DefaultValues<input<S>>;
  action: (values: input<S>) => Promise<ActionResult<TData>>;
  onSuccess?: (data: TData) => void;
}) {
  const form = useForm<input<S>, unknown, output<S>>({ resolver: zodResolver(schema), defaultValues });
  const [pending, startTransition] = useTransition();
  const [formError, setFormError] = useState<string | null>(null);

  const onSubmit = form.handleSubmit(() => {
    setFormError(null);
    startTransition(async () => {
      const result = await action(form.getValues());
      if (result.ok) return onSuccess?.(result.data);

      const fields = Object.entries(result.fieldErrors ?? {});
      for (const [name, messages] of fields) {
        if (messages?.[0]) form.setError(name as Path<input<S>>, { message: messages[0] });
      }
      if (fields.length === 0) setFormError(result.message);
    });
  });

  return { form, onSubmit, pending, formError };
}
