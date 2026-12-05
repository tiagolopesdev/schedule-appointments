"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Appointment, Business, Customer, DayOverride, Professional, Service, isObjectId } from "@/domain/models";
import { bookableStarts } from "@/domain/availability/engine";
import { MAX_SERVICES_PER_BOOKING, combineServices, parseServiceIds } from "@/domain/booking/selection";
import { isValidISODate, nowMinutes, todayISO, toHHMM, toMin, weekdayOf } from "@/shared/utils/dates";
import { onlyDigits, plain } from "@/shared/utils/format";
import type { AppointmentStatus, AppointmentT, BusinessT, OverrideT, ProfessionalT, ServiceT } from "@/domain/types";
import type { FormState } from "@/shared/utils/form-state";
import { authed, str } from "@/modules/admin/actions/helpers";

async function computeStarts(businessId: string, serviceIds: string[], professionalId: string, date: string) {
  const [b, docs, p] = await Promise.all([
    Business.findById(businessId).lean(),
    Service.find({ _id: { $in: serviceIds }, businessId }).lean(),
    Professional.findOne({ _id: professionalId, businessId }).lean(),
  ]);
  if (!b || !p) return null;
  const found = plain<ServiceT[]>(docs);
  const ordered = serviceIds.map((id) => found.find((x) => x._id === id));
  if (ordered.some((x) => !x)) return null;
  const service = combineServices(ordered as ServiceT[]); // soma durações/preços; intervalo após = o maior
  if (!service) return null;
  const business = plain<BusinessT>(b);
  const pro = plain<ProfessionalT>(p);
  const [appts, ov] = await Promise.all([
    Appointment.find({ businessId, professionalId, date }).lean(),
    DayOverride.findOne({ businessId, professionalId, date }).lean(),
  ]);
  const starts = bookableStarts({
    date,
    weekday: weekdayOf(date),
    weekly: pro.weekly,
    override: ov ? plain<OverrideT>(ov) : null,
    rules: business.rules,
    appointments: plain<AppointmentT[]>(appts),
    durationMin: service.durationMin,
    bufferMin: service.bufferMin,
    today: todayISO(business.timezone),
    nowMin: nowMinutes(business.timezone),
    ignoreAdvance: true, // o próprio negócio pode encaixar sem a antecedência mínima
  });
  return { business, service, pro, starts };
}

/** Horários livres para o formulário de novo agendamento (1 a 3 serviços em sequência). */
export async function getSlotsAction(serviceIdsRaw: string[], professionalId: string, date: string): Promise<string[]> {
  const session = await authed();
  const serviceIds = parseServiceIds(serviceIdsRaw);
  if (!serviceIds || !isObjectId(professionalId) || !isValidISODate(date)) return [];
  const r = await computeStarts(session.businessId, serviceIds, professionalId, date);
  return r ? r.starts.map(toHHMM) : [];
}

export async function createAppointmentAction(_: FormState, fd: FormData): Promise<FormState> {
  const session = await authed();
  const serviceIds = parseServiceIds(str(fd, "serviceIds"));
  const professionalId = str(fd, "professionalId");
  const date = str(fd, "date");
  const time = str(fd, "time");
  const name = str(fd, "customerName");
  const phone = onlyDigits(str(fd, "customerPhone"));
  const notes = str(fd, "notes");

  if (!serviceIds) return { error: `Escolha de 1 a ${MAX_SERVICES_PER_BOOKING} serviços.` };
  if (!isObjectId(professionalId)) return { error: "Escolha a profissional." };
  if (!isValidISODate(date)) return { error: "Escolha a data." };
  if (!time) return { error: "Escolha um horário." };
  if (!name) return { error: "Informe o nome do cliente." };
  if (phone.length < 10 || phone.length > 11) return { error: "Telefone com DDD, só números (10 ou 11 dígitos)." };

  const r = await computeStarts(session.businessId, serviceIds, professionalId, date);
  if (!r) return { error: "Dados inválidos." };
  if (!r.service.professionalIds.includes(professionalId)) return { error: "Essa profissional não realiza todos os serviços escolhidos." };
  const start = toMin(time);
  if (!r.starts.includes(start)) return { error: "Esse horário acabou de ficar indisponível. Escolha outro." };

  let customer = await Customer.findOne({ businessId: session.businessId, phone });
  if (!customer) customer = await Customer.create({ businessId: session.businessId, name, phone });
  if (customer.blocked) return { error: "Este cliente está bloqueado. Desbloqueie no perfil dele para agendar." };

  const appt = await Appointment.create({
    businessId: session.businessId,
    professionalId,
    serviceId: serviceIds[0],
    customerId: customer._id,
    serviceName: r.service.name,
    items: r.service.items,
    date,
    start,
    end: start + r.service.durationMin,
    bufferMin: r.service.bufferMin,
    priceCents: r.service.priceCents,
    status: "confirmed",
    source: "admin",
    notes,
  });
  revalidatePath("/admin", "layout");
  redirect(`/admin/agendamentos/${appt._id}`);
}

const ALLOWED: AppointmentStatus[] = ["confirmed", "completed", "cancelled", "no_show"];

export async function setAppointmentStatusAction(fd: FormData) {
  const session = await authed();
  const id = str(fd, "id");
  const status = str(fd, "status") as AppointmentStatus;
  if (!isObjectId(id) || !ALLOWED.includes(status)) return;
  const appt = await Appointment.findOne({ _id: id, businessId: session.businessId });
  if (!appt || appt.status === status) return;

  const wasNoShow = appt.status === "no_show";
  appt.status = status;
  await appt.save();

  // Contagem de faltas + bloqueio automático
  if (status === "no_show" || wasNoShow) {
    const customer = await Customer.findById(appt.customerId);
    const business = await Business.findById(session.businessId).lean<{ rules: { autoBlockAfterNoShows: number } }>();
    if (customer && business) {
      customer.noShows = Math.max(0, customer.noShows + (status === "no_show" ? 1 : -1));
      const limit = business.rules.autoBlockAfterNoShows;
      if (status === "no_show" && limit > 0 && customer.noShows >= limit && !customer.blocked) {
        customer.blocked = true;
        customer.blockedReason = `Bloqueio automático: ${customer.noShows} faltas`;
      }
      await customer.save();
    }
  }
  revalidatePath("/admin", "layout");
}
