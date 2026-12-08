import type { Metadata } from "next";

// Metadados do PWA do painel (login, cadastro e telas logadas).
export const metadata: Metadata = {
  title: "Painel · Agendamentos",
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "Painel", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
