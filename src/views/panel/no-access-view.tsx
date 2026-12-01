import Link from "next/link";
import { KeyRound } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";
import { SignOutButton } from "./sign-out-button";

export function NoAccessView() {
  return (
    <PageContainer>
      <PageHeader
        title="Esta parte es solo para Administración"
        description="Tu usuario no tiene pantallas disponibles por ahora. Si necesitás algo, pedíselo a quien te dio el usuario."
      />
      <div className="flex flex-wrap gap-2">
        <Link href="/cambiar-contrasena" className={buttonVariants({ variant: "outline" })}>
          <KeyRound aria-hidden />
          Cambiar mi contraseña
        </Link>
        <SignOutButton className="border border-border px-4" />
      </div>
    </PageContainer>
  );
}
