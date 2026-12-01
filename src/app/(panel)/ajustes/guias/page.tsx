import { requireRole } from "@/controllers/session.controller";
import { listGuides } from "@/controllers/guides.controller";
import { GuidesView } from "@/views/guides/guides-view";

export const metadata = { title: "Guías" };

export default async function GuidesSettingsPage() {
  await requireRole("admin");
  const { guides, linkableUsers } = await listGuides();
  return <GuidesView guides={guides} linkableUsers={linkableUsers} />;
}
