import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { PageContainer } from "@/views/shared/page-container";
import { PageHeader } from "@/views/shared/page-header";

export const metadata = { title: "No encontramos la página" };

export default function NotFound() {
  return (
    <main>
      <PageContainer className="pt-12">
        <PageHeader
          title="No encontramos esa página"
          description="Puede que el enlace esté mal escrito o que lo que buscás ya no exista."
        />
        <div>
          <Link href="/" className={buttonVariants({ size: "lg" })}>
            Ir a hoy
          </Link>
        </div>
      </PageContainer>
    </main>
  );
}
