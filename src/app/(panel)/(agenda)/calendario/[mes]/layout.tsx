// Igual que el día: "Nueva reserva" se abre como cajón sobre el mes.
export default function MonthLayout({ children, drawer }: LayoutProps<"/calendario/[mes]">) {
  return (
    <>
      {children}
      {drawer}
    </>
  );
}
