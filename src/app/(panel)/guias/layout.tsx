import { GuidesNav } from "@/views/guides/guides-nav";

// El control vive acá, y no en cada pantalla, para que no se vuelva a montar y su píldora se deslice al cambiar.
export default function GuidesLayout({ children }: LayoutProps<"/guias">) {
  return (
    <>
      <div className="mx-auto w-full max-w-5xl px-4 pt-4 sm:px-6 lg:px-8 lg:pt-6">
        <GuidesNav />
      </div>
      {children}
    </>
  );
}
