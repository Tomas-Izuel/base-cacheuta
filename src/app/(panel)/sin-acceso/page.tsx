import { redirect } from "next/navigation";
import { requireSession } from "@/controllers/session.controller";
import { NoAccessView } from "@/views/panel/no-access-view";

export const metadata = { title: "Sin acceso" };

// requireSession y no requireRole: requireRole manda acá a quien no alcanza, sería un bucle.
export default async function NoAccessPage() {
  const user = await requireSession();
  if (user.mustChangePassword) redirect("/cambiar-contrasena");
  return <NoAccessView />;
}
