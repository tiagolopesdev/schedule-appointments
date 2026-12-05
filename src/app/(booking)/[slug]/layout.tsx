import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BookingShell from "@/modules/booking/components/BookingShell";
import { getPublicBusiness } from "@/modules/booking/data/business";

type Props = { children: React.ReactNode; params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Omit<Props, "children">): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPublicBusiness(slug);
  return { title: data ? `${data.business.name} · Agendamento online` : "Página não encontrada" };
}

// Página pública do negócio: app.com/[slug]. Slug inexistente ou reservado → 404.
export default async function BookingLayout({ children, params }: Props) {
  const { slug } = await params;
  if (!(await getPublicBusiness(slug))) notFound();
  return <BookingShell>{children}</BookingShell>;
}
