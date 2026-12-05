import { cache } from "react";
import { connectDB } from "@/shared/lib/db";
import { plain } from "@/shared/utils/format";
import { Business, Professional, Service } from "@/domain/models";
import { isValidBusinessSlug } from "@/domain/business/reserved-slugs";
import { combineServices } from "@/domain/booking/selection";
import type { BusinessT, ProfessionalT, ServiceT } from "@/domain/types";

/** Dados públicos de um negócio: só o que o cliente pode ver. */
export type PublicBusiness = {
  business: Pick<BusinessT, "_id" | "name" | "slug" | "category" | "address" | "phone" | "timezone" | "rules">;
  services: Pick<ServiceT, "_id" | "name" | "description" | "durationMin" | "priceCents" | "bufferMin" | "category" | "professionalIds">[];
  professionals: Pick<ProfessionalT, "_id" | "name" | "color">[];
};

/**
 * Carrega o negócio pelo slug da URL. Retorna null se não existir.
 * `cache` evita consultar o banco duas vezes na mesma requisição (layout + página).
 */
export const getPublicBusiness = cache(async (slug: string): Promise<PublicBusiness | null> => {
  if (!isValidBusinessSlug(slug)) return null;
  await connectDB();
  const b = await Business.findOne({ slug }).lean();
  if (!b) return null;
  const business = plain<BusinessT>(b);
  const [services, pros] = await Promise.all([
    Service.find({ businessId: business._id, visible: true }).sort({ createdAt: 1 }).lean(),
    Professional.find({ businessId: business._id, active: true }).sort({ createdAt: 1 }).lean(),
  ]);
  const professionals = plain<ProfessionalT[]>(pros).map(({ _id, name, color }) => ({ _id, name, color }));
  const proIds = new Set(professionals.map((p) => p._id));
  return {
    business: {
      _id: business._id,
      name: business.name,
      slug: business.slug,
      category: business.category,
      address: business.address,
      phone: business.phone,
      timezone: business.timezone,
      rules: business.rules,
    },
    // Só serviços com alguém que atende de fato
    services: plain<ServiceT[]>(services)
      .map((s) => ({ ...s, professionalIds: s.professionalIds.filter((id) => proIds.has(id)) }))
      .filter((s) => s.professionalIds.length > 0)
      .map(({ _id, name, description, durationMin, priceCents, bufferMin, category, professionalIds }) => ({
        _id, name, description, durationMin, priceCents, bufferMin, category, professionalIds,
      })),
    professionals,
  };
});

/**
 * Serviços escolhidos (até 3) combinados + profissionais que fazem TODOS eles,
 * com a agenda semanal (uso só no servidor). Null se algum serviço não existir/não estiver visível.
 */
export async function getSelectionWithPros(slug: string, serviceIds: string[]) {
  const data = await getPublicBusiness(slug);
  if (!data) return null;
  const picked = serviceIds.map((id) => data.services.find((s) => s._id === id));
  if (picked.some((s) => !s)) return null;
  const selected = picked as PublicBusiness["services"];
  const selection = combineServices(selected);
  if (!selection) return null;
  await connectDB();
  const pros = plain<ProfessionalT[]>(
    await Professional.find({ _id: { $in: selection.professionalIds }, businessId: data.business._id, active: true }).sort({ createdAt: 1 }).lean(),
  );
  return { ...data, selected, selection, pros };
}
