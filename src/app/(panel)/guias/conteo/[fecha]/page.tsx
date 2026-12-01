import { notFound, redirect } from "next/navigation";
import { getGuideCounts } from "@/controllers/guides.controller";
import { requireRole } from "@/controllers/session.controller";
import { isCalendarDate, todayInArgentina } from "@/lib/dates";
import { CountView } from "@/views/guides/count-view";

export const metadata = { title: "Bajadas del día" };

export default async function CountPage({ params }: PageProps<"/guias/conteo/[fecha]">) {
  await requireRole("admin");
  const { fecha } = await params;
  if (!isCalendarDate(fecha)) notFound();
  const today = todayInArgentina();
  // Las bajadas se anotan al cierre del día: un día que todavía no pasó no se abre.
  if (fecha > today) redirect(`/guias/conteo/${today}`);
  const data = await getGuideCounts(fecha);
  return <CountView data={{ ...data, date: fecha, today }} />;
}
