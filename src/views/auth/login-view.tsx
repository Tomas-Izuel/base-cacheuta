import { AuthFrame } from "./auth-frame";
import { LoginForm } from "./login-form";

export function LoginView() {
  return (
    <AuthFrame title="Ingresar" description="Usá el mail y la contraseña que te dio Administración.">
      <LoginForm />
    </AuthFrame>
  );
}
