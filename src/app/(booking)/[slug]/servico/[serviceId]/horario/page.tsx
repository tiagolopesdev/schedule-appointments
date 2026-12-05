import { permanentRedirect } from "next/navigation";

// Rota antiga (um serviço por agendamento). Mantida só para não quebrar links já enviados.
export default async function LegacyScheduleRoute({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string; serviceId: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { slug, serviceId } = await params;
  const sp = await searchParams;
  const p = new URLSearchParams({ servicos: serviceId });
  for (const k of ["pro", "data", "mes"]) if (sp[k]) p.set(k, sp[k]!);
  permanentRedirect(`/${slug}/horario?${p.toString()}`);
}
