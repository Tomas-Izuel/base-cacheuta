import Image from "next/image";

/** Marco de las pantallas sin menú: el mismo gris claro del panel y una sola tarjeta blanca, centrada. */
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
    <main className="grid min-h-dvh place-items-center bg-chrome p-4 sm:p-8">
      <div className="surface flex w-full max-w-md flex-col gap-6 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col items-center gap-4 text-center">
          <Image src="/brand/base-cacheuta.svg" alt="Base Cacheuta" width={64} height={67} priority />
          <div>
            <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em] text-balance">{title}</h1>
            {description && <p className="mt-1 text-muted-foreground text-balance">{description}</p>}
          </div>
        </div>
        {children}
      </div>
    </main>
  );
}
