import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BookingShell from "@/modules/booking/components/BookingShell";
import { getPublicBusiness } from "@/modules/booking/data/business";

type Props = { children: React.ReactNode; params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Omit<Props, "children">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicBusiness(slug);
  if (!data) return { title: "Página não encontrada" };
  const name = data.business.name;
  return {
    title: `${name} · Agendamento online`,
    description: `Agende seu horário em ${name}.`,
    // PWA: cada negócio vira um app próprio na tela inicial da cliente
    manifest: `/${slug}/manifest.webmanifest`,
    appleWebApp: { capable: true, title: name, statusBarStyle: "default" },
    icons: { apple: `/${slug}/icone/180` },
  };
}

// Página pública do negócio: app.com/[slug]. Slug inexistente ou reservado → 404.
export default async function BookingLayout({ children, params }: Props) {
  const { slug } = await params;
  if (!(await getPublicBusiness(slug))) notFound();
  return <BookingShell>{children}</BookingShell>;
}
