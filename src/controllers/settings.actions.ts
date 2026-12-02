"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import * as settings from "@/models/settings.model";
import {
  accountSchema,
  activitySchema,
  extraSchema,
  holidaySchema,
  scheduleSlotSchema,
  seasonSchema,
  type AccountInput,
  type ActivityInput,
  type ExtraInput,
  type HolidayInput,
  type ScheduleSlotInput,
  type SeasonInput,
} from "@/models/settings.schema";
import type { ActionResult } from "@/models/types";
import { failure, invalidInput } from "./action-result";
import { requireRole } from "./session.controller";

const idSchema = z.number().int().positive();

// Restricciones de la base → campo y texto. Se busca por el NOMBRE de la restricción, no por el
// texto del mensaje de Postgres. 23505 único, 23P01 exclusión, 23503 clave foránea.
const CONSTRAINT_ERRORS: Record<string, { field: string; message: string }> = {
  activities_name_key: { field: "name", message: "Ya hay una actividad con ese nombre." },
  extras_name_key: { field: "name", message: "Ya hay un adicional con ese nombre." },
  holidays_date_key: { field: "date", message: "Ya hay un feriado ese día. Si está oculto, volvé a mostrarlo." },
  seasons_no_overlap: { field: "startsOn", message: "Ya hay una temporada que incluye esas fechas." },
  schedule_slots_unique: { field: "startTime", message: "Esa actividad ya tiene ese horario en esta temporada." },
  schedule_slots_season_id_fkey: { field: "seasonId", message: "Esa temporada ya no existe. Recargá la página." },
  schedule_slots_activity_id_fkey: { field: "activityId", message: "Esa actividad ya no existe. Recargá la página." },
};

function writeFailure(err: unknown, context: Record<string, unknown>): ActionResult<never> {
  const e = err as { code?: string; message?: string };
  if (e?.code === "23505" || e?.code === "23P01" || e?.code === "23503") {
    const hit = Object.entries(CONSTRAINT_ERRORS).find(([name]) => e.message?.includes(`"${name}"`));
    if (hit) {
      const { field, message } = hit[1];
      return { ok: false, message, fieldErrors: { [field]: [message] } };
    }
  }
  return failure(err, context);
}

const notFound = (what: string): ActionResult<never> => ({ ok: false, message: `No encontramos ${what}. Recargá la página.` });

/** Crea o actualiza según venga el id. Cada action llama a requireRole antes. */
async function save<S extends z.ZodType>(
  schema: S,
  input: unknown,
  id: number | undefined,
  what: string,
  context: Record<string, unknown>,
  write: (data: z.output<S>, id?: number) => Promise<number | null>,
): Promise<ActionResult<{ id: number }>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);
  if (id !== undefined && !idSchema.safeParse(id).success) return notFound(what);

  let savedId: number | null;
  try {
    savedId = await write(parsed.data, id);
  } catch (err) {
    return writeFailure(err, { ...context, id });
  }
  if (savedId === null) return notFound(what);
  refresh();
  return { ok: true, data: { id: savedId } };
}

async function toggle(
  table: Parameters<typeof settings.setRowActive>[0],
  id: number,
  active: boolean,
  what: string,
  context: Record<string, unknown>,
): Promise<ActionResult> {
  if (!idSchema.safeParse(id).success) return notFound(what);
  if (typeof active !== "boolean") return { ok: false, message: "Revisá los datos e intentá de nuevo." };

  try {
    if (!(await settings.setRowActive(table, id, active))) return notFound(what);
  } catch (err) {
    return failure(err, { ...context, id });
  }
  refresh();
  return { ok: true, data: undefined };
}

export async function saveActivity(input: ActivityInput, id?: number): Promise<ActionResult<{ id: number }>> {
  const me = await requireRole("admin");
  return save(activitySchema, input, id, "esa actividad", { action: "saveActivity", actorId: me.id }, settings.saveActivityRow);
}

export async function saveExtra(input: ExtraInput, id?: number): Promise<ActionResult<{ id: number }>> {
  const me = await requireRole("admin");
  return save(extraSchema, input, id, "ese adicional", { action: "saveExtra", actorId: me.id }, settings.saveExtraRow);
}

export async function saveSeason(input: SeasonInput, id?: number): Promise<ActionResult<{ id: number }>> {
  const me = await requireRole("admin");
  return save(seasonSchema, input, id, "esa temporada", { action: "saveSeason", actorId: me.id }, settings.saveSeasonRow);
}

export async function saveAccount(input: AccountInput, id?: number): Promise<ActionResult<{ id: number }>> {
  const me = await requireRole("admin");
  return save(accountSchema, input, id, "esa cuenta", { action: "saveAccount", actorId: me.id }, settings.saveAccountRow);
}

export async function setActivityActive(id: number, active: boolean): Promise<ActionResult> {
  const me = await requireRole("admin");
  return toggle("activities", id, active, "esa actividad", { action: "setActivityActive", actorId: me.id });
}

export async function setExtraActive(id: number, active: boolean): Promise<ActionResult> {
  const me = await requireRole("admin");
  return toggle("extras", id, active, "ese adicional", { action: "setExtraActive", actorId: me.id });
}

export async function setAccountActive(id: number, active: boolean): Promise<ActionResult> {
  const me = await requireRole("admin");
  return toggle("accounts", id, active, "esa cuenta", { action: "setAccountActive", actorId: me.id });
}

export async function addScheduleSlot(input: ScheduleSlotInput): Promise<ActionResult<{ id: number }>> {
  const me = await requireRole("admin");

  const parsed = scheduleSlotSchema.safeParse(input);
  if (!parsed.success) return invalidInput(parsed.error);

  let id: number;
  try {
    id = await settings.insertScheduleSlot(parsed.data);
  } catch (err) {
    return writeFailure(err, { action: "addScheduleSlot", actorId: me.id, seasonId: parsed.data.seasonId, activityId: parsed.data.activityId });
  }
  refresh();
  return { ok: true, data: { id } };
}

export async function removeScheduleSlot(id: number): Promise<ActionResult> {
  const me = await requireRole("admin");
  if (!idSchema.safeParse(id).success) return notFound("ese horario");

  try {
    if (!(await settings.deleteScheduleSlot(id))) return notFound("ese horario");
  } catch (err) {
    return failure(err, { action: "removeScheduleSlot", actorId: me.id, id });
  }
  refresh();
  return { ok: true, data: undefined };
}

export async function deleteSeason(id: number): Promise<ActionResult> {
  const me = await requireRole("admin");
  if (!idSchema.safeParse(id).success) return notFound("esa temporada");

  try {
    if (!(await settings.deleteSeasonRow(id))) return notFound("esa temporada");
  } catch (err) {
    return failure(err, { action: "deleteSeason", actorId: me.id, id });
  }
  refresh();
  return { ok: true, data: undefined };
}

/** Sin id crea; con id solo cambia el nombre (la fecha no se edita). */
export async function saveHoliday(input: HolidayInput, id?: number): Promise<ActionResult<{ id: number }>> {
  const me = await requireRole("admin");
  return save(holidaySchema, input, id, "ese feriado", { action: "saveHoliday", actorId: me.id }, settings.saveHolidayRow);
}

/** Quitar un feriado es ocultarlo: nunca se borra, así un importado no vuelve al traer el año de nuevo. */
export async function setHolidayActive(id: number, active: boolean): Promise<ActionResult> {
  const me = await requireRole("admin");
  return toggle("holidays", id, active, "ese feriado", { action: "setHolidayActive", actorId: me.id });
}
