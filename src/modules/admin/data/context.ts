import { redirect } from "next/navigation";
import { connectDB } from "@/shared/lib/db";
import { Business, Professional, Service } from "@/domain/models";
import { requireSession, type Session } from "@/modules/admin/auth/session";
import { plain } from "@/shared/utils/format";
import { todayISO } from "@/shared/utils/dates";
import type { BusinessT, ProfessionalT, ServiceT } from "@/domain/types";

export type AdminContext = {
  session: Session;
  business: BusinessT;
  pros: ProfessionalT[]; // todos (inclui quem não atende)
  activePros: ProfessionalT[]; // só quem atende clientes
  services: ServiceT[];
  today: string;
};

/** Carrega o negócio logado + equipe + serviços. Usado no topo de cada página do painel. */
export async function loadContext(): Promise<AdminContext> {
  const session = await requireSession();
  await connectDB();
  const [b, pros, services] = await Promise.all([
    Business.findById(session.businessId).lean(),
    Professional.find({ businessId: session.businessId }).sort({ createdAt: 1 }).lean(),
    Service.find({ businessId: session.businessId }).sort({ createdAt: 1 }).lean(),
  ]);
  if (!b) redirect("/admin/login");
  const business = plain<BusinessT>(b);
  const allPros = plain<ProfessionalT[]>(pros);
  return {
    session,
    business,
    pros: allPros,
    activePros: allPros.filter((p) => p.active),
    services: plain<ServiceT[]>(services),
    today: todayISO(business.timezone),
  };
}

/** Escolhe o profissional a partir do ?pro= da URL (ou o primeiro que atende). */
export function pickPro(ctx: AdminContext, proParam?: string | string[]): ProfessionalT | null {
  const id = Array.isArray(proParam) ? proParam[0] : proParam;
  return ctx.activePros.find((p) => p._id === id) ?? ctx.activePros[0] ?? ctx.pros[0] ?? null;
}
