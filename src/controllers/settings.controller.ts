import "server-only";
import * as settings from "@/models/settings.model";
import { todayInArgentina } from "@/lib/dates";
import type { Account, Activity, Extra, Holiday, Promo, ScheduleSlot, Season } from "@/models/types";
import { requireRole } from "./session.controller";

export async function listActivities(): Promise<Activity[]> {
  await requireRole("admin");
  return settings.listActivities();
}

export async function listExtras(): Promise<Extra[]> {
  await requireRole("admin");
  return settings.listExtras();
}

export async function listPromos(): Promise<Promo[]> {
  await requireRole("admin");
  return settings.listPromos();
}

export async function listSeasons(): Promise<(Season & { slots: (ScheduleSlot & { activityName: string })[] })[]> {
  await requireRole("admin");
  return settings.listSeasons();
}

export async function listAccounts(): Promise<Account[]> {
  await requireRole("admin");
  return settings.listAccounts();
}

export async function listHolidays(year: number): Promise<Holiday[]> {
  await requireRole("admin");
  return settings.listHolidays(year);
}

/** Activos desde el 1 de enero del año pasado, para el calendario del marco. */
export async function listActiveHolidays(): Promise<{ date: string; name: string }[]> {
  await requireRole("admin");
  return settings.listActiveHolidays(`${Number(todayInArgentina().slice(0, 4)) - 1}-01-01`);
}
