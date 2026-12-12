import type { SVGProps } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Teléfono guardado (solo dígitos, o con + si se cargó internacional) → número de wa.me. Uno local se toma como
 * celular argentino: sin el 0 de larga distancia y con 549 adelante.
 * shortcut: un número cargado con el 15 del celular ("26115…") no se corrige; si pasa seguido, sacar el 15 al validar.
 */
function waNumber(phone: string): string {
  if (phone.startsWith("+")) return phone.slice(1);
  if (phone.startsWith("54")) return phone;
  return `549${phone.replace(/^0/, "")}`;
}

const WHATSAPP_PATH =
  "M307.546 52.566C273.709 18.684 228.706.017 180.756 0 81.951 0 1.538 80.404 1.504 179.235c-.017 31.594 8.242 62.432 23.928 89.609L0 361.736l95.024-24.925c26.179 14.285 55.659 21.805 85.655 21.814h.077c98.788 0 179.21-80.413 179.244-179.244.017-47.898-18.608-92.926-52.454-126.807v-.008Zm-126.79 275.788h-.06c-26.73-.008-52.952-7.194-75.831-20.765l-5.44-3.231-56.391 14.791 15.05-54.981-3.542-5.638c-14.912-23.721-22.793-51.139-22.776-79.286.035-82.14 66.867-148.973 149.051-148.973 39.793.017 77.198 15.53 105.328 43.695 28.131 28.157 43.61 65.596 43.593 105.398-.035 82.149-66.867 148.982-148.982 148.982v.008Zm81.719-111.577c-4.478-2.243-26.497-13.073-30.606-14.568-4.108-1.496-7.09-2.243-10.073 2.243-2.982 4.487-11.568 14.577-14.181 17.559-2.613 2.991-5.226 3.361-9.704 1.117-4.477-2.243-18.908-6.97-36.02-22.226-13.313-11.878-22.304-26.54-24.916-31.027-2.613-4.486-.275-6.91 1.959-9.136 2.011-2.011 4.478-5.234 6.721-7.847 2.244-2.613 2.983-4.486 4.478-7.469 1.496-2.991.748-5.603-.369-7.847-1.118-2.243-10.073-24.289-13.812-33.253-3.636-8.732-7.331-7.546-10.073-7.692-2.613-.13-5.595-.155-8.586-.155-2.991 0-7.839 1.118-11.947 5.604-4.108 4.486-15.677 15.324-15.677 37.361s16.047 43.344 18.29 46.335c2.243 2.991 31.585 48.225 76.51 67.632 10.684 4.615 19.029 7.374 25.535 9.437 10.727 3.412 20.49 2.931 28.208 1.779 8.604-1.289 26.498-10.838 30.228-21.298 3.73-10.46 3.73-19.433 2.613-21.298-1.117-1.865-4.108-2.991-8.586-5.234l.008-.017Z";

function WhatsAppIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg fill="none" viewBox="0 0 360 362" aria-hidden {...props}>
      <path fill="#25D366" fillRule="evenodd" clipRule="evenodd" d={WHATSAPP_PATH} />
    </svg>
  );
}

/**
 * Botón "Escribir por WhatsApp": abre el chat con ese teléfono y, si hay `text`, con el mensaje ya escrito.
 * Dice qué hace en palabras, no con el número: el número solo no se entendía como botón.
 */
export function WhatsAppLink({ phone, text, className }: { phone: string; text?: string; className?: string }) {
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return (
    <a
      href={`https://wa.me/${waNumber(phone)}${query}`}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(buttonVariants({ variant: "outline" }), "w-fit", className)}
    >
      <WhatsAppIcon />
      Escribir por WhatsApp
    </a>
  );
}

/** El saludo de una reserva: "Hola, te escribimos de Base Cacheuta por tu reserva para Rafting del día …". */
export function bookingWhatsAppText(activityName: string, dayLong: string, time: string): string {
  return `Hola, te escribimos de Base Cacheuta por tu reserva para ${activityName} del día ${dayLong} a las ${time}.`;
}
