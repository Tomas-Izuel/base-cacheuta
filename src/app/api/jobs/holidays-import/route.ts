// Destino privado (`function`) de la tarea `holidays-import` de vercel.json: sin URL pública ni CRON_SECRET.
import { handleSchedule } from "@vercel/schedules";
import { runHolidaysImport } from "@/controllers/holidays-import.controller";

export const POST = handleSchedule(runHolidaysImport);
