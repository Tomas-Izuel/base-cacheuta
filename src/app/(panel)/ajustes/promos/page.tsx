import { listActivities, listExtras, listPromos } from "@/controllers/settings.controller";
import { PromosView } from "@/views/settings/promos-view";

export const metadata = { title: "Promos" };

export default async function PromosPage() {
  const [promos, activities, extras] = await Promise.all([listPromos(), listActivities(), listExtras()]);
  return <PromosView promos={promos} activities={activities} extras={extras} />;
}
