import { AgendaHeader } from "@/views/day/agenda-header";

// El encabezado vive acá, y no en cada página, para que no se vuelva a montar al navegar entre días y meses.
export default function AgendaLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <AgendaHeader />
      {children}
    </>
  );
}
