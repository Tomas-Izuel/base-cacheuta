import { listActivities } from "@/controllers/settings.controller";
import { ActivitiesView } from "@/views/settings/activities-view";

export const metadata = { title: "Actividades" };

export default async function ActivitiesPage() {
  return <ActivitiesView activities={await listActivities()} />;
}
