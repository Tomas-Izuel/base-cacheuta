import { LogOut } from "lucide-react";
import { signOut } from "@/controllers/auth.actions";
import { cn } from "@/lib/utils";

/** "Salir" como formulario: funciona aun antes de que cargue el JavaScript. */
export function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className={cn("flex h-11 items-center gap-3 rounded-xl px-2 font-medium hover:bg-muted", className)}
      >
        <LogOut className="size-5" aria-hidden />
        Salir
      </button>
    </form>
  );
}
