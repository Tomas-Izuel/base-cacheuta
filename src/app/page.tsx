import { redirect } from "next/navigation";
import { connection } from "next/server";
import { todayInArgentina } from "@/lib/dates";

export default async function Home() {
  // Por request: sin esto Next prerenderiza la redirección con la fecha del build.
  await connection();
  redirect(`/dia/${todayInArgentina()}`);
}
