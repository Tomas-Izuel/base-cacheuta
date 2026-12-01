import { requireSession } from "@/controllers/session.controller";
import { ChangePasswordView } from "@/views/auth/change-password-view";

export const metadata = { title: "Cambiar contraseña" };

// requireSession y no requireRole: con contraseña temporal esta es la única pantalla permitida.
export default async function ChangePasswordPage() {
  const user = await requireSession();
  return <ChangePasswordView forced={user.mustChangePassword} />;
}
