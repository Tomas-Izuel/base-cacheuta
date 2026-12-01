// Ajustes: actividades, adicionales, temporadas con sus horarios y cuentas. Solo admin (RLS).
// Todo con la sesión de quien llama: Postgres sabe quién actuó (created_by lo pone la base).
// Los errores de restricciones (nombre repetido, temporada solapada) suben tal cual para que
// la action los traduzca a un error de campo.
import "server-only";
import type { Tables, TablesInsert } from "@/lib/database.types";
import { formatTime } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { z } from "zod";
import type { accountSchema, activitySchema, extraSchema, scheduleSlotSchema, seasonSchema } from "./settings.schema";
import type { Account, Activity, Extra, ScheduleSlot, Season } from "./types";

// Hoy hay un puñado de filas; el tope evita que PostgREST trunque en silencio.
const LIST_LIMIT = 200;

type ActiveTable = "activities" | "extras" | "accounts";
type WritableTable = ActiveTable | "seasons";

const toActivity = (r: Omit<Tables<"activities">, "created_at" | "created_by">): Activity => ({
  id: r.id,
  name: r.name,
  priceCents: r.price_cents,
  capacity: r.capacity,
  guideRateCents: r.guide_rate_cents,
  active: r.active,
});

const toExtra = (r: Omit<Tables<"extras">, "created_at" | "created_by">): Extra => ({
  id: r.id,
  name: r.name,
  priceCents: r.price_cents,
  active: r.active,
});

const toAccount = (r: Omit<Tables<"accounts">, "created_at" | "created_by">): Account => ({
  id: r.id,
  label: r.label,
  holderName: r.holder_name,
  alias: r.alias,
  cbu: r.cbu,
  active: r.active,
});

export async function listActivities(): Promise<Activity[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activities")
    .select("id, name, price_cents, capacity, guide_rate_cents, active")
    .order("name")
    .order("id")
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data.map(toActivity);
}

export async function listExtras(): Promise<Extra[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("extras")
    .select("id, name, price_cents, active")
    .order("name")
    .order("id")
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data.map(toExtra);
}

export async function listAccounts(): Promise<Account[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("accounts")
    .select("id, label, holder_name, alias, cbu, active")
    .order("label")
    .order("id")
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data.map(toAccount);
}

/** Temporadas por fecha de inicio, cada una con sus horarios (por actividad y hora) en una sola consulta. */
export async function listSeasons(): Promise<(Season & { slots: (ScheduleSlot & { activityName: string })[] })[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("seasons")
    .select("id, name, starts_on, ends_on, schedule_slots(id, season_id, activity_id, start_time, activities(name))")
    .order("starts_on")
    .order("id")
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data.map((s) => ({
    id: s.id,
    name: s.name,
    startsOn: s.starts_on,
    endsOn: s.ends_on,
    // shortcut: los horarios no se paginan (actividades x horarios de una temporada son decenas); el orden por nombre de actividad se hace acá porque PostgREST no ordena por una tabla embebida de segundo nivel.
    slots: s.schedule_slots
      .map((slot) => ({
        id: slot.id,
        seasonId: slot.season_id,
        activityId: slot.activity_id,
        startTime: formatTime(slot.start_time),
        activityName: slot.activities.name,
      }))
      .sort((a, b) => a.activityName.localeCompare(b.activityName, "es") || a.startTime.localeCompare(b.startTime)),
  }));
}

/** Crea (sin id) o actualiza. Devuelve el id, o null si el id a actualizar no existe. */
async function upsertRow<T extends WritableTable>(table: T, values: TablesInsert<T>, id?: number): Promise<number | null> {
  const supabase = await createClient();
  // El tipado genérico de supabase-js no resuelve `from(T)`: los valores ya vienen tipados por TablesInsert<T>.
  const query = supabase.from(table as WritableTable);
  const { data, error } =
    id === undefined
      ? await query.insert(values as never).select("id").single()
      : await query.update(values as never).eq("id", id).select("id").maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

export const saveActivityRow = (v: z.output<typeof activitySchema>, id?: number) =>
  upsertRow("activities", { name: v.name, price_cents: v.price, capacity: v.capacity, guide_rate_cents: v.guideRate }, id);

export const saveExtraRow = (v: z.output<typeof extraSchema>, id?: number) =>
  upsertRow("extras", { name: v.name, price_cents: v.price }, id);

export const saveSeasonRow = (v: z.output<typeof seasonSchema>, id?: number) =>
  upsertRow("seasons", { name: v.name, starts_on: v.startsOn, ends_on: v.endsOn }, id);

export const saveAccountRow = (v: z.output<typeof accountSchema>, id?: number) =>
  upsertRow("accounts", { label: v.label, holder_name: v.holderName, alias: v.alias, cbu: v.cbu }, id);

/** Activar o desactivar. false = no existe. */
export async function setRowActive(table: ActiveTable, id: number, active: boolean): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.from(table).update({ active }).eq("id", id).select("id");
  if (error) throw error;
  return data.length > 0;
}

export async function insertScheduleSlot(v: z.output<typeof scheduleSlotSchema>): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("schedule_slots")
    .insert({ season_id: v.seasonId, activity_id: v.activityId, start_time: v.startTime })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

/** false = no existe. Borrar un horario no toca salidas ya creadas. */
export async function deleteScheduleSlot(id: number): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("schedule_slots").delete().eq("id", id).select("id");
  if (error) throw error;
  return data.length > 0;
}

/** false = no existe. La base borra en cascada los horarios de la temporada. */
export async function deleteSeasonRow(id: number): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("seasons").delete().eq("id", id).select("id");
  if (error) throw error;
  return data.length > 0;
}
