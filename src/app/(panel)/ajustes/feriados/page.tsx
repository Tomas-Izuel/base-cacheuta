import { listHolidays } from "@/controllers/settings.controller";
import { todayInArgentina } from "@/lib/dates";
import { holidayYearSchema } from "@/models/settings.schema";
import { HolidaysView } from "@/views/settings/holidays-view";

export const metadata = { title: "Feriados" };

export default async function HolidaysPage({ searchParams }: PageProps<"/ajustes/feriados">) {
  const { anio } = await searchParams;
  // Un año mal escrito o fuera de rango no rompe nada: se muestra el año actual.
  const parsed = holidayYearSchema.safeParse(anio);
  const year = parsed.success ? parsed.data : Number(todayInArgentina().slice(0, 4));
  return <HolidaysView year={year} holidays={await listHolidays(year)} />;
}
