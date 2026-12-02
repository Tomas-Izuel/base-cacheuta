"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CircleCheckIcon, InfoIcon, TriangleAlertIcon, OctagonXIcon, Loader2Icon } from "lucide-react"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      // Solo modo claro (DESIGN.md).
      theme="light"
      className="toaster group"
      containerAriaLabel="Avisos"
      // Tres a la vista, y el aire entre avisos al abrirse (la pila de bencho.dev); el estilo vive en globals.css.
      visibleToasts={3}
      gap={10}
      // Seis segundos: leer un aviso con acción lleva más que los cuatro de fábrica.
      duration={6000}
      // En celular el menú de abajo mide 4rem: el aviso queda encima.
      mobileOffset={{ left: 16, right: 16, bottom: "calc(4.5rem + env(safe-area-inset-bottom))" }}
      icons={{
        success: (
          <CircleCheckIcon className="size-5" />
        ),
        info: (
          <InfoIcon className="size-5" />
        ),
        warning: (
          <TriangleAlertIcon className="size-5" />
        ),
        error: (
          <OctagonXIcon className="size-5" />
        ),
        loading: (
          <Loader2Icon className="size-5 animate-spin" />
        ),
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius-3xl)",
          "--width": "24rem",
          fontFamily: "var(--font-sans)",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
