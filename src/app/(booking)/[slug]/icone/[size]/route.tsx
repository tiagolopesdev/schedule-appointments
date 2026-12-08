import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { getPublicBusiness } from "@/modules/booking/data/business";

const SIZES = new Set([180, 192, 512]);

// Inter Bold (mesma fonte do app; licença OFL em assets/fonts/Inter-LICENSE.txt)
const interBold = readFile(join(process.cwd(), "assets/fonts/Inter-Bold.otf"));

// Ícone do app de cada negócio: a inicial do nome sobre a cor da marca.
// /studio-bella/icone/192  ·  ?maskable=1 deixa a letra menor (área segura do Android)
export async function GET(request: Request, { params }: { params: Promise<{ slug: string; size: string }> }) {
  const { slug, size: raw } = await params;
  const size = Number(raw);
  if (!SIZES.has(size)) return new Response("Not found", { status: 404 });
  const data = await getPublicBusiness(slug);
  if (!data) return new Response("Not found", { status: 404 });
  const maskable = new URL(request.url).searchParams.has("maskable");
  const letter = data.business.name.trim().charAt(0).toUpperCase() || "A";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
          background: "#2F5D50", color: "#FFFFFF", fontSize: size * (maskable ? 0.42 : 0.56), lineHeight: 1,
          fontFamily: "Inter", fontWeight: 700,
        }}
      >
        {letter}
      </div>
    ),
    {
      width: size,
      height: size,
      fonts: [{ name: "Inter", data: await interBold, weight: 700, style: "normal" }],
      headers: { "Cache-Control": "public, max-age=86400" },
    },
  );
}
