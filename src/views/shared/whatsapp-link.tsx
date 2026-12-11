import { MessageCircle } from "lucide-react";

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

/** Abre el chat de WhatsApp con ese teléfono y, si hay `text`, con el mensaje ya escrito. */
export function WhatsAppLink({ phone, text, className }: { phone: string; text?: string; className?: string }) {
  const query = text ? `?text=${encodeURIComponent(text)}` : "";
  return (
    <a href={`https://wa.me/${waNumber(phone)}${query}`} target="_blank" rel="noopener noreferrer" className={className}>
      <MessageCircle className="size-4" aria-hidden />
      {phone}
      <span className="sr-only"> (abre WhatsApp)</span>
    </a>
  );
}

/** El saludo de una reserva: "Hola, te escribimos de Base Cacheuta por tu reserva para Rafting del día …". */
export function bookingWhatsAppText(activityName: string, dayLong: string, time: string): string {
  return `Hola, te escribimos de Base Cacheuta por tu reserva para ${activityName} del día ${dayLong} a las ${time}.`;
}
