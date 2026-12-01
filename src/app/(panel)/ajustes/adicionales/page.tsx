import { listExtras } from "@/controllers/settings.controller";
import { ExtrasView } from "@/views/settings/extras-view";

export const metadata = { title: "Adicionales" };

export default async function ExtrasPage() {
  return <ExtrasView extras={await listExtras()} />;
}
