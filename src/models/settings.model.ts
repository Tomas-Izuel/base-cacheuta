// Ajustes: actividades, adicionales, temporadas con sus horarios y cuentas. Solo admin (RLS).
// Todo con la sesión de quien llama: Postgres sabe quién actuó (created_by lo pone la base).
// Los errores de restricciones (nombre repetido, temporada solapada) suben tal cual para que
// la action los traduzca a un error de campo.
import "server-only";
import type { Tables, TablesInsert } from "@/lib/database.types";
import { formatTime } from "@/lib/dates";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { z } from "zod";
import type { accountSchema, activitySchema, extraSchema, holidaySchema, promoSchema, scheduleSlotSchema, seasonSchema } from "./settings.schema";
import type { Account, Activity, Extra, Holiday, Promo, ScheduleSlot, Season } from "./types";

// Hoy hay un puñado de filas; el tope evita que PostgREST trunque en silencio.
const LIST_LIMIT = 200;

type ActiveTable = "activities" | "extras" | "accounts" | "holidays" | "promos";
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

/** Promos por nombre, con las actividades y adicionales que incluyen (y sus nombres) en una sola consulta. */
export async function listPromos(): Promise<Promo[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("promos")
    .select("id, name, pricing, price_cents, max_passengers, active, promo_activities(activity_id, activities(name)), promo_extras(extra_id, extras(name))")
    .order("name")
    .order("id")
    .limit(LIST_LIMIT);
  if (error) throw error;
  // shortcut: los renglones de una promo (decenas como mucho) no se paginan; se ordenan acá porque PostgREST no ordena por una tabla embebida de segundo nivel.
  const byName = (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name, "es");
  return data.map((p) => ({
    id: p.id,
    name: p.name,
    pricing: p.pricing as Promo["pricing"],
    priceCents: p.price_cents,
    maxPassengers: p.max_passengers,
    active: p.active,
    activities: p.promo_activities.map((r) => ({ activityId: r.activity_id, name: r.activities.name })).sort(byName),
    extras: p.promo_extras.map((r) => ({ extraId: r.extra_id, name: r.extras.name })).sort(byName),
  }));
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

const toHoliday = (r: Pick<Tables<"holidays">, "id" | "date" | "name" | "imported" | "active">): Holiday => ({
  id: r.id,
  date: r.date,
  name: r.name,
  imported: r.imported,
  active: r.active,
});

const HOLIDAY_COLUMNS = "id, date, name, imported, active";

/** Todos los feriados del año (activos y ocultos), por fecha. Un año tiene unas 20 filas: entra en LIST_LIMIT. */
export async function listHolidays(year: number): Promise<Holiday[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("holidays")
    .select(HOLIDAY_COLUMNS)
    .gte("date", `${year}-01-01`)
    .lte("date", `${year}-12-31`)
    .order("date")
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data.map(toHoliday);
}

/** Solo los activos desde `from`, para marcar el calendario del marco. */
export async function listActiveHolidays(from: string): Promise<{ date: string; name: string }[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("holidays")
    .select("date, name")
    .eq("active", true)
    .gte("date", from)
    .order("date")
    .limit(LIST_LIMIT);
  if (error) throw error;
  return data;
}

/**
 * Trae un año: la RPC saca los importados que la fuente ya no publica y suma los nuevos, todo en una
 * transacción. Solo lo corre la tarea mensual, sin usuario: va con la clave de servicio, que la RPC acepta.
 */
export async function importHolidays(year: number, rows: { date: string; name: string }[]): Promise<{ added: number; removed: number }> {
  const { data, error } = await createAdminClient().rpc("import_holidays", { p_year: year, p_rows: rows });
  if (error) throw error;
  return data as { added: number; removed: number };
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

/** Sin id: inserta fecha y nombre. Con id: solo el nombre (la fecha no se edita; la base ni lo permite). */
export const saveHolidayRow = (v: z.output<typeof holidaySchema>, id?: number) =>
  upsertRow("holidays", (id === undefined ? { date: v.date, name: v.name } : { name: v.name }) as TablesInsert<"holidays">, id);

/** Crea (sin id) o reemplaza una promo con sus renglones, en una transacción (RPC). No toca `active`. Devuelve el id. */
export async function savePromoRow(v: z.output<typeof promoSchema>, id?: number): Promise<number> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("save_promo", {
    // Los tipos generados no admiten null en `p_id`; la función lo acepta (sin id crea). Tiene que ir null y no undefined:
    // undefined se cae del JSON y PostgREST busca una save_promo sin p_id (PGRST202).
    p_id: (id ?? null) as number,
    p_name: v.name,
    p_pricing: v.pricing,
    p_price_cents: v.price,
    p_max_passengers: v.maxPassengers as number,
    p_activity_ids: v.activityIds,
    p_extra_ids: v.extraIds,
  });
  if (error) throw error;
  return data;
}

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

/** false = no existe. Si la fila está en uso, el error de FK sube tal cual: lo decide la base, no un chequeo previo. */
async function deleteById(table: "seasons" | "promos" | "activities", id: number): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.from(table).delete().eq("id", id).select("id");
  if (error) throw error;
  return data.length > 0;
}

/** La base borra en cascada los horarios de la temporada. */
export const deleteSeasonRow = (id: number) => deleteById("seasons", id);

/** Solo una promo sin reservas; los renglones se van con ella. */
export const deletePromoRow = (id: number) => deleteById("promos", id);

/** Solo una actividad sin salidas, bajadas, egresos ni promos; sus horarios de plantilla se van con ella. */
export const deleteActivityRow = (id: number) => deleteById("activities", id);
