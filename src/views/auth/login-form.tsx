"use client";

import { signIn } from "@/controllers/auth.actions";
import { signInSchema } from "@/models/auth.schema";
import { FormAlert } from "@/views/shared/form-alert";
import { TextField } from "@/views/shared/form-field";
import { PasswordField } from "@/views/shared/password-field";
import { SubmitButton } from "@/views/shared/submit-button";
import { useActionForm } from "@/views/shared/use-action-form";

export function LoginForm() {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: signInSchema,
    defaultValues: { email: "", password: "" },
    action: signIn,
  });
  const { register, formState } = form;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <FormAlert message={formError} />
      <TextField
        label="Mail"
        type="email"
        inputMode="email"
        autoComplete="username"
        className="h-12"
        autoCapitalize="none"
        spellCheck={false}
        error={formState.errors.email?.message}
        {...register("email")}
      />
      <PasswordField
        label="Contraseña"
        autoComplete="current-password"
        className="h-12"
        error={formState.errors.password?.message}
        {...register("password")}
      />
      <SubmitButton size="lg" className="w-full" pending={pending} pendingLabel="Ingresando…">
        Ingresar
      </SubmitButton>
    </form>
  );
}
