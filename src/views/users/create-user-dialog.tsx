"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useWatch } from "react-hook-form";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { createUser } from "@/controllers/users.actions";
import { createUserSchema, ROLE_LABELS } from "@/models/users.schema";
import { FormAlert } from "@/views/shared/form-alert";
import { FormField, TextField } from "@/views/shared/form-field";
import { SubmitButton } from "@/views/shared/submit-button";
import { useActionForm } from "@/views/shared/use-action-form";
import { TemporaryPasswordDialog } from "./temporary-password-dialog";
import { UserGuideField, type LinkableGuide } from "./user-guide-field";

const ROLE_ITEMS = Object.entries(ROLE_LABELS).map(([value, label]) => ({ value, label }));

/** La acción principal de Usuarios. Al crear, el sistema genera la contraseña y se muestra una vez. */
export function CreateUserDialog({ linkableGuides }: { linkableGuides: LinkableGuide[] }) {
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<{ name: string; password: string } | null>(null);
  const router = useRouter();
  const { form, onSubmit, pending, formError } = useActionForm({
    schema: createUserSchema,
    defaultValues: { fullName: "", email: "" },
    action: async (values) => {
      const result = await createUser(values);
      // Otro usuario se llevó ese guía: se recarga la lista para que ya no figure.
      if (!result.ok && result.fieldErrors?.["guide.guideId"]) router.refresh();
      return result;
    },
    onSuccess: ({ temporaryPassword }) => {
      setCreated({ name: form.getValues("fullName"), password: temporaryPassword });
      setOpen(false);
      form.reset();
    },
  });
  const { register, formState } = form;
  const role = useWatch({ control: form.control, name: "role" });

  return (
    <>
      <Button size="lg" onClick={() => setOpen(true)}>
        <Plus aria-hidden />
        Agregar persona
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto p-5 sm:max-w-md">
          <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
            <DialogHeader>
              <DialogTitle className="text-[1.25rem] leading-snug">Agregar persona</DialogTitle>
              <DialogDescription className="text-base">
                El sistema le arma una contraseña temporal y te la muestra una vez para que se la pases.
              </DialogDescription>
            </DialogHeader>
            <FormAlert message={formError} />
            <TextField
              label="Nombre y apellido"
              autoComplete="off"
              error={formState.errors.fullName?.message}
              {...register("fullName")}
            />
            <TextField
              label="Mail"
              type="email"
              inputMode="email"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              error={formState.errors.email?.message}
              {...register("email")}
            />
            <Controller
              control={form.control}
              name="role"
              render={({ field, fieldState }) => (
                <FormField
                  label="Rol"
                  hint="Administración ve y carga todo. Los otros roles todavía no tienen pantallas."
                  error={fieldState.error?.message}
                >
                  {(control) => (
                    <Select items={ROLE_ITEMS} value={field.value ?? null} onValueChange={field.onChange}>
                      <SelectTrigger {...control} className="w-full" onBlur={field.onBlur}>
                        <SelectValue placeholder="Elegí un rol" />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLE_ITEMS.map(({ value, label }) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </FormField>
              )}
            />
            {(role === "guide" || role === "guide_lead") && (
              <UserGuideField key={role} form={form} role={role} linkableGuides={linkableGuides} />
            )}
            <DialogFooter className="-mx-5 -mb-5 p-5">
              <Button type="button" variant="outline" size="lg" disabled={pending} onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <SubmitButton size="lg" pending={pending} pendingLabel="Agregando…">
                Agregar persona
              </SubmitButton>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {created && (
        <TemporaryPasswordDialog name={created.name} password={created.password} onClose={() => setCreated(null)} />
      )}
    </>
  );
}
