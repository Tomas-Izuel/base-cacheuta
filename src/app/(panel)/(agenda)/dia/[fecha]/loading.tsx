import { AgendaBodySkeleton } from "@/views/panel/panel-loading";

// Solo el cuerpo: el encabezado de la agenda está en el layout y no tiene que desaparecer.
export default function Loading() {
  return <AgendaBodySkeleton />;
}
