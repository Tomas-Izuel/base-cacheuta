import { AppShell } from "@/views/panel/app-shell";

// shortcut: usuario fijo hasta que T6 conecte la sesión.
export default function PanelLayout({ children }: LayoutProps<"/">) {
  return <AppShell user={{ name: "Administración" }}>{children}</AppShell>;
}
