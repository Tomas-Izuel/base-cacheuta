"use client";

import { useEffect, useRef } from "react";
import { Controller, useWatch, type UseFormReturn } from "react-hook-form";
import type { z } from "zod";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { CreateUserInput, createUserSchema } from "@/models/users.schema";
import { FormField, TextField } from "@/views/shared/form-field";

export type LinkableGuide = { id: number; fullName: string };
type Mode = "existing" | "new" | "none";
export type UserForm = UseFormReturn<CreateUserInput, unknown, z.output<typeof createUserSchema>>;

// Sin tildes ni mayúsculas, para reconocer "Maria Perez" como "María Pérez".
const normalize = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();

const OPTIONS: { value: Mode; label: string }[] = [
  { value: "existing", label: "Ya está en la lista de guías" },
  { value: "new", label: "Crear el guía con estos datos" },
  { value: "none", label: "Sin guía (no hace bajadas)" },
];

/**
 * Qué guía es la persona: Guía lo exige, Jefe de guías puede no hacer bajadas.
 * Se monta con `key={role}`, así cada cambio de rol arranca con los valores por defecto.
 */
export function UserGuideField({
  form,
  role,
  linkableGuides,
}: {
  form: UserForm;
  role: "guide" | "guide_lead";
  linkableGuides: LinkableGuide[];
}) {
  const fullName = useWatch({ control: form.control, name: "fullName" });
  const mode = useWatch({ control: form.control, name: "guide.mode" });
  // `picked`: la persona ya decidió y el nombre deja de mandar. `chosenId`: el guía que eligió, para recuperarlo al volver a "existing".
  const picked = useRef(false);
  const chosenId = useRef<string>(undefined);

  const matches = linkableGuides.filter((g) => normalize(g.fullName) === normalize(fullName ?? ""));
  const matchId = matches.length === 1 ? String(matches[0].id) : undefined;
  const options = OPTIONS.filter(
    ({ value }) => (value !== "existing" || linkableGuides.length > 0) && (value !== "none" || role === "guide_lead"),
  );

  const choose = (value: Mode | undefined) => {
    form.clearErrors("guide");
    if (!value) return form.resetField("guide");
    form.setValue(
      "guide",
      value === "existing" ? { mode: value, guideId: chosenId.current ?? matchId } : value === "new" ? { mode: value, phone: "" } : { mode: value },
    );
  };

  // Mientras no elija, se sigue lo que se escribe: coincide el nombre → ese guía; si no, lo que no obliga a nada.
  useEffect(() => {
    if (picked.current) {
      if (form.getValues("guide.mode") === "existing" && matchId && !form.getValues("guide.guideId")) form.setValue("guide.guideId", matchId);
      return;
    }
    choose(matchId ? "existing" : options.length === 1 ? options[0].value : role === "guide_lead" ? "none" : undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- choose y options dependen de estas mismas entradas
  }, [matchId, role, linkableGuides.length]);

  // Si el guía elegido ya lo tomó otro usuario, la página se recarga sin él: se suelta la elección vieja.
  useEffect(() => {
    const current = form.getValues("guide.guideId");
    if (current && !linkableGuides.some((g) => String(g.id) === String(current))) form.setValue("guide.guideId", undefined);
    if (chosenId.current && !linkableGuides.some((g) => String(g.id) === chosenId.current)) chosenId.current = undefined;
  }, [form, linkableGuides]);

  // Zod pone el error en `guide` cuando falta el objeto entero y en `guide.mode` cuando falta solo la opción.
  const fieldError = (name: "guide" | "guide.mode" | "guide.phone") => form.getFieldState(name, form.formState).error?.message;
  const modeError = fieldError("guide.mode") ?? fieldError("guide");

  return (
    <div className="flex flex-col gap-4">
      {options.length > 1 && (
        <fieldset aria-describedby={modeError ? "guide-mode-error" : undefined} className="flex flex-col gap-2">
          <legend className="mb-2 font-medium">{role === "guide" ? "Qué guía es" : "¿Hace bajadas como guía?"}</legend>
          {options.map(({ value, label }) => (
            <label
              key={value}
              className="flex min-h-12 cursor-pointer items-center rounded-xl border border-input bg-white px-4 py-2 font-medium transition-colors hover:bg-chrome has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name="guide-mode"
                value={value}
                checked={mode === value}
                onChange={() => {
                  picked.current = true;
                  choose(value);
                }}
                className="sr-only"
              />
              {label}
            </label>
          ))}
          {modeError && (
            <p id="guide-mode-error" className="text-destructive">
              {modeError}
            </p>
          )}
        </fieldset>
      )}

      {mode === "existing" && (
        <Controller
          control={form.control}
          name="guide.guideId"
          render={({ field, fieldState }) => {
            const items = linkableGuides.map((g) => ({ value: String(g.id), label: g.fullName }));
            return (
              <FormField label="Guía de la lista" error={fieldState.error?.message}>
                {(control) => (
                  <Select items={items} value={field.value ? String(field.value) : null} onValueChange={(value) => {
                      picked.current = true;
                      chosenId.current = value ?? undefined;
                      field.onChange(value);
                    }}
                  >
                    <SelectTrigger {...control} className="w-full" onBlur={field.onBlur}>
                      <SelectValue placeholder="Elegí un guía" />
                    </SelectTrigger>
                    <SelectContent>
                      {items.map(({ value, label }) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </FormField>
            );
          }}
        />
      )}

      {mode === "new" && (
        <TextField
          label="Teléfono del guía"
          type="tel"
          inputMode="tel"
          autoComplete="off"
          hint="El guía se crea con el nombre de la persona."
          error={fieldError("guide.phone")}
          {...form.register("guide.phone")}
        />
      )}
    </div>
  );
}
