import { listActivities, listSeasons } from "@/controllers/settings.controller";
import { SeasonsView } from "@/views/settings/seasons-view";

export const metadata = { title: "Temporadas" };

export default async function SeasonsPage() {
  const [seasons, activities] = await Promise.all([listSeasons(), listActivities()]);
  return <SeasonsView seasons={seasons} activities={activities} />;
}
