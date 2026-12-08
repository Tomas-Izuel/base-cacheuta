import { requireRole } from "@/controllers/session.controller";
import { listPromoters } from "@/controllers/promoters.controller";
import { PromotersView } from "@/views/promoters/promoters-view";

export const metadata = { title: "Folleteros" };

export default async function PromotersSettingsPage() {
  await requireRole("admin");
  return <PromotersView promoters={await listPromoters()} />;
}
