import type { Metadata } from "next";
import { Fugaz_One, Work_Sans } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

// Las dos fuentes del sitio de Base: Work Sans para todo, Fugaz One solo para la voz de marca.
const workSans = Work_Sans({
  variable: "--font-work-sans",
  subsets: ["latin"],
});

const fugazOne = Fugaz_One({
  variable: "--font-fugaz",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: { default: "Base Cacheuta", template: "%s · Base Cacheuta" },
  description: "Reservas, cobros y guías de Base Cacheuta",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es-AR"
      className={`${workSans.variable} ${fugazOne.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        {children}
        <Toaster />
      </body>
    </html>
  );
}
