import Image from "next/image";

/** Marco de las pantallas sin menú: el degradé de la marca de fondo y el formulario en una tarjeta blanca. */
export function AuthFrame({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="grid min-h-dvh place-items-center p-4 sm:p-8" style={{ background: "var(--brand-band)" }}>
      <div className="flex w-full max-w-md flex-col gap-6 rounded-2xl bg-card p-6 shadow-[0_18px_40px_-24px_rgb(118_22_78/0.7)] sm:p-8">
        <Image src="/brand/base-cacheuta.svg" alt="Base Cacheuta" width={88} height={92} priority className="mx-auto" />
        <div>
          <h1 className="text-[1.75rem] leading-tight font-semibold text-balance">{title}</h1>
          {description && <p className="mt-1 text-muted-foreground">{description}</p>}
        </div>
        {children}
      </div>
    </main>
  );
}
