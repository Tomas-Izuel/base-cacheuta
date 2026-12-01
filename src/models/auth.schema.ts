import { z } from "zod";
import { email } from "./fields.schema";

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Ingresá la contraseña."),
});

export const changePasswordSchema = z
  .object({
    password: z.string().min(8, "La contraseña nueva tiene que tener al menos 8 caracteres."),
    confirm: z.string().min(1, "Repetí la contraseña nueva."),
  })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "Las dos contraseñas no coinciden. Escribí la misma en los dos campos.",
  });

export type SignInInput = z.input<typeof signInSchema>;
export type ChangePasswordInput = z.input<typeof changePasswordSchema>;
