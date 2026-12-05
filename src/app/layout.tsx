import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import Providers from "@/shared/theme/Providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Agendamento de Atendimentos",
  description: "Agenda online para barbearias, estética e salões.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2F5D50",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
