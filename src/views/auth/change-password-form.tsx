"use client";

import { changePassword } from "@/controllers/auth.actions";
import { changePasswordSchema } from "@/models/auth.schema";
import { FormAlert } from "@/views/shared/form-alert";
import { PasswordField } from "@/views/shared/password-field";
import { SubmitButton } from "@/views/shared/submit-button";
import { useActionForm } from "@/views/shared/use-action-form";

export function ChangePasswordForm() {
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: changePasswordSchema,
    defaultValues: { password: "", confirm: "" },
    action: changePassword,
  });
  const { register, formState } = form;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
      <FormAlert message={formError} />
      <PasswordField
        label="Contraseña nueva"
        hint="Al menos 8 caracteres."
        autoComplete="new-password"
        className="h-12"
        error={formState.errors.password?.message}
        {...register("password")}
      />
      <PasswordField
        label="Repetí la contraseña nueva"
        autoComplete="new-password"
        className="h-12"
        error={formState.errors.confirm?.message}
        {...register("confirm")}
      />
      <SubmitButton size="lg" className="w-full" pending={pending} pendingLabel="Guardando…">
        Guardar contraseña
      </SubmitButton>
    </form>
  );
}
