import { SettingsNav } from "@/views/panel/settings-nav";

// La navegación vive en el layout: no se vuelve a montar al pasar de una pantalla de Ajustes a otra.
// En escritorio es una segunda columna a la izquierda, angosta, para que el contenido no pierda ancho.
export default function SettingsLayout({ children }: LayoutProps<"/ajustes">) {
  return (
    <div className="lg:grid lg:grid-cols-[12rem_minmax(0,1fr)]">
      <SettingsNav />
      <div className="min-w-0">{children}</div>
    </div>
  );
}
