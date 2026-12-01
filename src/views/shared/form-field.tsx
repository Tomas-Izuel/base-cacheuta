"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type ControlProps = { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined };

/**
 * Etiqueta, control y error debajo, ligados con aria-describedby y aria-invalid.
 * El control llega por render prop para servir igual a un input, un select o lo que venga.
 */
export function FormField({
  label,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  className?: string;
  children: (control: ControlProps) => ReactNode;
}) {
  const id = useId();
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(" ") || undefined;

  return (
    <Field data-invalid={!!error} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      {children({ id, "aria-invalid": !!error, "aria-describedby": describedBy })}
      {hint && <FieldDescription id={hintId}>{hint}</FieldDescription>}
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </Field>
  );
}

type TextFieldProps = Omit<ComponentProps<typeof Input>, "id" | "aria-invalid" | "aria-describedby"> & {
  label: string;
  error?: string;
  hint?: string;
  /** Texto fijo a la izquierda del valor, por ejemplo "$". */
  prefix?: string;
  /** Control a la derecha dentro del campo, por ejemplo mostrar la contraseña. */
  trailing?: ReactNode;
};

/** Se usa con react-hook-form: `<TextField label="Mail" error={errors.email?.message} {...register("email")} />`. */
export function TextField({ label, error, hint, prefix, trailing, className, ...input }: TextFieldProps) {
  return (
    <FormField label={label} error={error} hint={hint}>
      {(control) => (
        <div className="relative">
          {prefix && (
            <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground">
              {prefix}
            </span>
          )}
          <Input {...control} {...input} className={cn(prefix && "pl-8", trailing && "pr-14", className)} />
          {trailing && <div className="absolute inset-y-0 right-0 flex items-center">{trailing}</div>}
        </div>
      )}
    </FormField>
  );
}
