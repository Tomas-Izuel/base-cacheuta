import { cn } from "@/lib/utils";

/** Márgenes y separación de toda pantalla del panel que no es la vista del día. */
export function PageContainer({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-4 sm:px-6 lg:px-8 lg:py-6", className)}
      {...props}
    />
  );
}
