import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Download } from "lucide-react";

/** El resumen del filtro (que viene de la base) y "Descargar CSV" con la misma consulta que la tabla. */
export function ListSummary({ children, csvHref }: { children: ReactNode; csvHref: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p className="text-[1.125rem]">{children}</p>
      {/* Un archivo, no una página: enlace común, sin precarga. */}
      <a href={csvHref} download className={buttonVariants({ variant: "outline" })}>
        <Download aria-hidden />
        Descargar CSV
      </a>
    </div>
  );
}
