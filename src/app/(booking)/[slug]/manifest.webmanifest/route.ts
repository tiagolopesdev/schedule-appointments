import type { MetadataRoute } from "next";
import { getPublicBusiness } from "@/modules/booking/data/business";

// Manifest do PWA de cada negócio: a cliente instala "Studio Bella" na tela inicial
// e o app abre direto em /studio-bella.
export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPublicBusiness(slug);
  if (!data) return new Response("Not found", { status: 404 });
  const name = data.business.name;
  const manifest: MetadataRoute.Manifest = {
    id: `/${slug}`,
    name,
    short_name: name.length > 12 ? name.split(" ")[0].slice(0, 12) : name,
    description: `Agende seu horário em ${name}.`,
    lang: "pt-BR",
    start_url: `/${slug}?source=pwa`,
    scope: `/${slug}`,
    display: "standalone",
    orientation: "portrait",
    background_color: "#FAF8F5",
    theme_color: "#2F5D50",
    icons: [
      { src: `/${slug}/icone/192`, sizes: "192x192", type: "image/png", purpose: "any" },
      { src: `/${slug}/icone/512`, sizes: "512x512", type: "image/png", purpose: "any" },
      { src: `/${slug}/icone/512?maskable=1`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return Response.json(manifest, {
    headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" },
  });
}
