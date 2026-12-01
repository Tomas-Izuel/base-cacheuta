import "server-only";
import * as settings from "@/models/settings.model";
import type { Account, Activity, Extra, ScheduleSlot, Season } from "@/models/types";
import { requireRole } from "./session.controller";

export async function listActivities(): Promise<Activity[]> {
  await requireRole("admin");
  return settings.listActivities();
}

export async function listExtras(): Promise<Extra[]> {
  await requireRole("admin");
  return settings.listExtras();
}

export async function listSeasons(): Promise<(Season & { slots: (ScheduleSlot & { activityName: string })[] })[]> {
  await requireRole("admin");
  return settings.listSeasons();
}

export async function listAccounts(): Promise<Account[]> {
  await requireRole("admin");
  return settings.listAccounts();
}
