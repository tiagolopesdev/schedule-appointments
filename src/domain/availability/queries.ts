import { Appointment, DayOverride } from "@/domain/models";
import { bookableStarts, daySlots, statusFromCounts, type DayStatus } from "@/domain/availability/engine";
import type { AppointmentT, BusinessT, OverrideT, ProfessionalT } from "@/domain/types";
import { plain } from "@/shared/utils/format";
import { addDays, weekdayOf } from "@/shared/utils/dates";

// Consultas de disponibilidade usadas pelo admin (agenda) e pelo booking (calendário do cliente).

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

export type ServiceAvailability = {
  status: Record<string, DayStatus>;
  starts: Record<string, number[]>; // horários de início possíveis por dia
};

/**
 * Disponibilidade de UM serviço com UMA profissional, dia a dia (visão do cliente).
 * Um dia só fica "disponível" se couber o serviço inteiro (duração + intervalo após)
 * e respeitar a antecedência mínima e a janela da agenda.
 */
export async function serviceAvailability(args: {
  business: Pick<BusinessT, "_id" | "rules">;
  pro: ProfessionalT;
  service: { durationMin: number; bufferMin: number };
  dates: string[];
  today: string;
  nowMin: number;
}): Promise<ServiceAvailability> {
  const { business, pro, service, today } = args;
  const lastDay = addDays(today, business.rules.maxDaysAhead);
  const inWindow = args.dates.filter((d) => d >= today && d <= lastDay);
  const { appts, overrides } = await loadDayData(business._id, [pro._id], inWindow);
  const out: ServiceAvailability = { status: {}, starts: {} };
  for (const d of args.dates) {
    if (d < today) { out.status[d] = "past"; out.starts[d] = []; continue; }
    if (d > lastDay) { out.status[d] = "closed"; out.starts[d] = []; continue; }
    const dayAppts = appts.filter((a) => a.date === d);
    const override = overrides.find((o) => o.date === d) ?? null;
    const weekday = weekdayOf(d);
    const starts = bookableStarts({
      date: d, weekday, weekly: pro.weekly, override, rules: business.rules, appointments: dayAppts,
      durationMin: service.durationMin, bufferMin: service.bufferMin, today, nowMin: args.nowMin,
    });
    const slots = daySlots({ weekday, weekly: pro.weekly, override, rules: business.rules, appointments: dayAppts });
    const free = slots.filter((s) => s.status === "free").length;
    out.starts[d] = starts;
    const byCount = statusFromCounts(slots.length, free);
    if (slots.length === 0) out.status[d] = "closed";
    else if (starts.length === 0) out.status[d] = "full"; // tem expediente, mas o serviço não cabe
    else out.status[d] = byCount === "full" ? "few" : byCount;
  }
  return out;
}
