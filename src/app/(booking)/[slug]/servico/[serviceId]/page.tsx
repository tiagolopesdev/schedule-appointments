import { permanentRedirect } from "next/navigation";

// Rota antiga (um serviço por agendamento). Mantida só para não quebrar links já enviados.
export default async function LegacyServiceRoute({ params }: { params: Promise<{ slug: string; serviceId: string }> }) {
  const { slug, serviceId } = await params;
  permanentRedirect(`/${slug}/profissional?servicos=${encodeURIComponent(serviceId)}`);
}
