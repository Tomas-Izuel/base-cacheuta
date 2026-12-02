// "Nueva reserva" y cada reserva se abren como cajón sobre el día. La interceptación vive acá y no en la raíz del panel para que
// solo aplique al venir de la agenda: en la página completa o en Guías y Ajustes es una navegación normal.
export default function DayLayout({ children, drawer }: LayoutProps<"/dia/[fecha]">) {
  return (
    <>
      {children}
      {drawer}
    </>
  );
}
