import { redirect } from "next/navigation";
import { todayInArgentina } from "@/lib/dates";

export default function CountIndexPage() {
  redirect(`/guias/conteo/${todayInArgentina()}`);
}
