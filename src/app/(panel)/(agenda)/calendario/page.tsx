import { connection } from "next/server";
import { redirect } from "next/navigation";
import { todayInArgentina } from "@/lib/dates";

export default async function CalendarIndex() {
  await connection(); // el mes de hoy se calcula al pedir la página, no al compilar
  redirect(`/calendario/${todayInArgentina().slice(0, 7)}`);
}
