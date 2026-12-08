import type { MetadataRoute } from "next";

// Manifest do PWA do painel (instalado pela dona/dono). Fica fora de /admin para não
// passar pelo proxy de login: o navegador busca o manifest sem cookies de sessão.
export function GET() {
  const manifest: MetadataRoute.Manifest = {
    id: "/admin",
    name: "Painel · Agendamentos",
    short_name: "Painel",
    description: "Agenda, horários, serviços e clientes do seu negócio.",
    lang: "pt-BR",
    start_url: "/admin?source=pwa",
    scope: "/admin",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FAF8F5",
    theme_color: "#2F5D50",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Novo agendamento", short_name: "Encaixe", url: "/admin/agendamentos/novo", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Horários", url: "/admin/disponibilidade", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
  return Response.json(manifest, {
    headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" },
  });
}
