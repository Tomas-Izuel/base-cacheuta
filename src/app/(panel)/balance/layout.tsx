import { getBalanceFrame } from "@/controllers/finance.controller";
import { BalanceChrome } from "@/views/finance/balance-chrome";

// El encabezado vive acá, y no en cada pantalla, para que no se vuelva a montar al pasar de Resultados a Ingresos o
// Egresos ni al cambiar el período (que está en la dirección): solo cambia el cuerpo.
export default async function BalanceLayout({ children }: LayoutProps<"/balance">) {
  return (
    <>
      <BalanceChrome {...await getBalanceFrame()} />
      {children}
    </>
  );
}
