import { TriangleAlert } from "lucide-react";

/** Error de todo el formulario, para lo que no pertenece a un campo. Los de campo van debajo de su input. */
export function FormAlert({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex gap-3 rounded-xl bg-danger-soft p-3 text-danger">
      <TriangleAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
      <p>{message}</p>
    </div>
  );
}
