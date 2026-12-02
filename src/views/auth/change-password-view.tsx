import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SignOutButton } from "@/views/panel/sign-out-button";
import { AuthFrame } from "./auth-frame";
import { ChangePasswordForm } from "./change-password-form";

/** `forced`: la contraseña es temporal y no hay otra pantalla disponible; solo se cambia o se sale. */
export function ChangePasswordView({ forced }: { forced: boolean }) {
  return (
    <AuthFrame
      title={forced ? "Elegí tu contraseña" : "Cambiar contraseña"}
      description={
        forced
          ? "Es tu primer ingreso: elegí una contraseña tuya. Con la temporal no se puede seguir."
          : "Escribí la contraseña nueva dos veces."
      }
    >
      <ChangePasswordForm />
      {forced ? (
        <SignOutButton className="h-12 w-full justify-center rounded-full border border-border px-5" />
      ) : (
        <Link href="/" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
          Volver sin cambiarla
        </Link>
      )}
    </AuthFrame>
  );
}
