import { redirect } from "next/navigation";
import { connectDB } from "./db";
import { Appointment, Business, DayOverride, Professional, Service } from "./models";
import { requireSession, type Session } from "./session";
import { plain } from "./format";
import { daySlots, statusFromCounts, type DayStatus } from "./availability";
import { addDays, todayISO, weekdayOf } from "./dates";
import type { AppointmentT, BusinessT, OverrideT, ProfessionalT, ServiceT } from "./types";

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

export type DayCount = { total: number; free: number; booked: number; blocked: number };

export async function loadDayData(businessId: string, proIds: string[], dates: string[]) {
  if (!proIds.length || !dates.length) return { appts: [] as AppointmentT[], overrides: [] as OverrideT[] };
  const filter = { businessId, professionalId: { $in: proIds }, date: { $in: dates } };
  const [appts, overrides] = await Promise.all([
    Appointment.find(filter).sort({ start: 1 }).lean(),
    DayOverride.find(filter).lean(),
  ]);
  return { appts: plain<AppointmentT[]>(appts), overrides: plain<OverrideT[]>(overrides) };
}

/** Contagem de blocos livres/ocupados por dia, somando os profissionais informados. */
export async function dayCounts(
  business: BusinessT,
  pros: ProfessionalT[],
  dates: string[],
): Promise<Record<string, DayCount>> {
  const out: Record<string, DayCount> = {};
  for (const d of dates) out[d] = { total: 0, free: 0, booked: 0, blocked: 0 };
  const { appts, overrides } = await loadDayData(
    business._id,
    pros.map((p) => p._id),
    dates,
  );
  for (const d of dates) {
    for (const p of pros) {
      const slots = daySlots({
        weekday: weekdayOf(d),
        weekly: p.weekly,
        override: overrides.find((o) => o.professionalId === p._id && o.date === d) ?? null,
        rules: business.rules,
        appointments: appts.filter((a) => a.professionalId === p._id && a.date === d),
      });
      const c = out[d];
      c.total += slots.length;
      for (const s of slots) c[s.status === "free" ? "free" : s.status === "booked" ? "booked" : "blocked"]++;
    }
  }
  return out;
}

export function dayStatus(date: string, today: string, business: BusinessT, c?: DayCount): DayStatus {
  if (date < today) return "past";
  if (date > addDays(today, business.rules.maxDaysAhead)) return "closed";
  if (!c) return "closed";
  return statusFromCounts(c.total, c.free);
}
