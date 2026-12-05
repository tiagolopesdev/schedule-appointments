"use server";

import { randomBytes } from "crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { Appointment, Customer, DayOverride, OtpCode, Professional, isObjectId } from "@/domain/models";
import { bookableStarts, isOccupying } from "@/domain/availability/engine";
import { LIMIT_MESSAGES, canCustomerCancel, checkBookingLimits } from "@/domain/booking/limits";
import { parseServiceIds } from "@/domain/booking/selection";
import type { AppointmentT, OverrideT, ProfessionalT } from "@/domain/types";
import { connectDB } from "@/shared/lib/db";
import { hit } from "@/shared/lib/rate-limit";
import { verifyCaptcha } from "@/shared/lib/captcha";
import { generateOtp, getMessagingProvider, hashOtp } from "@/shared/lib/messaging";
import { signToken, verifyToken } from "@/shared/lib/jwt";
import { isValidHHMM, isValidISODate, nowMinutes, shortDate, todayISO, toHHMM, toMin, weekdayOf } from "@/shared/utils/dates";
import { onlyDigits, plain } from "@/shared/utils/format";
import { getPublicBusiness, getSelectionWithPros } from "@/modules/booking/data/business";
import type { BookingFormState } from "@/modules/booking/types";

const OTP_TTL_MIN = 10;
const OTP_MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_S = 60;
const DEVICE_DAYS = 30;

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const showDevCode = () => process.env.NODE_ENV !== "production" || process.env.OTP_DEV_SHOW_CODE === "true";
const maskPhone = (p: string) => `(${p.slice(0, 2)}) •••••-${p.slice(-4)}`;
const deviceCookie = (businessId: string) => `bk_device_${businessId}`;

async function clientIp(): Promise<string> {
  const h = await headers();
  return (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
}

async function baseUrl(): Promise<string> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

/**
 * Outro agendamento ativo ocupando o mesmo horário (proteção contra duas reservas simultâneas).
 * Com onlyOlder, só conta quem reservou antes (o ObjectId cresce com o tempo): assim, de duas
 * reservas simultâneas, a primeira fica e a segunda desiste.
 */
async function hasConflict(
  appt: { _id: unknown; professionalId: unknown; date: string; start: number; end: number; bufferMin: number },
  onlyOlder = false,
) {
  const myId = String(appt._id);
  const others = plain<AppointmentT[]>(
    await Appointment.find({ professionalId: appt.professionalId, date: appt.date, _id: { $ne: appt._id } }).lean(),
  );
  const mine = { start: appt.start, end: appt.end + appt.bufferMin };
  return others.some(
    (o) => (!onlyOlder || o._id < myId) && isOccupying(o) && o.start < mine.end && o.end + (o.bufferMin ?? 0) > mine.start,
  );
}

/** Confirma o agendamento, marca o telefone como verificado, lembra o aparelho e redireciona. */
async function finalize(slug: string, apptId: string, verifiedNow: boolean): Promise<string> {
  const appt = await Appointment.findById(apptId);
  if (!appt || appt.status !== "hold") throw new Error("hold-not-found");
  appt.status = "confirmed";
  appt.holdExpiresAt = null;
  await appt.save();

  const customer = await Customer.findById(appt.customerId);
  if (customer && verifiedNow) {
    customer.phoneVerifiedAt = new Date();
    await customer.save();
  }
  if (customer) {
    const token = await signToken({ kind: "device", phone: customer.phone, businessId: String(appt.businessId) }, `${DEVICE_DAYS}d`);
    (await cookies()).set(deviceCookie(String(appt.businessId)), token, {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: DEVICE_DAYS * 86400,
    });
    const link = `${await baseUrl()}/${slug}/agendamento/${appt._id}?c=${appt.manageToken}`;
    try {
      await getMessagingProvider().sendText(
        customer.phone,
        `Agendamento confirmado: ${appt.serviceName}, ${shortDate(appt.date)} às ${toHHMM(appt.start)}. Ver ou cancelar: ${link}`,
      );
    } catch (err) {
      console.error("[booking] falha ao enviar confirmação:", err); // não impede a confirmação
    }
  }
  await OtpCode.deleteMany({ appointmentId: appt._id });
  return `/${slug}/agendamento/${appt._id}?c=${appt.manageToken}`;
}

async function sendCode(appt: { _id: unknown; businessId: unknown }, phone: string, businessName: string) {
  const code = generateOtp();
  const now = new Date();
  await OtpCode.findOneAndUpdate(
    { appointmentId: appt._id },
    {
      $set: {
        businessId: appt.businessId, phone, codeHash: hashOtp(code, phone), attempts: 0,
        expiresAt: new Date(now.getTime() + OTP_TTL_MIN * 60000), lastSentAt: now,
      },
    },
    { upsert: true },
  );
  await getMessagingProvider().sendText(phone, `${code} é o seu código para confirmar o agendamento em ${businessName}. Válido por ${OTP_TTL_MIN} minutos.`);
  return code;
}

// ---------------------------------------------------------------------------
// 1) Cliente informa nome + WhatsApp: reserva o horário por alguns minutos e envia o código
export async function startBookingAction(_: BookingFormState, fd: FormData): Promise<BookingFormState> {
  const slug = str(fd, "slug");
  const serviceIds = parseServiceIds(str(fd, "serviceIds"));
  const professionalId = str(fd, "professionalId");
  const date = str(fd, "date");
  const time = str(fd, "time");
  const name = str(fd, "name");
  const phone = onlyDigits(str(fd, "phone"));

  if (name.length < 2) return { error: "Informe seu nome." };
  if (phone.length < 10 || phone.length > 11) return { error: "Informe seu WhatsApp com DDD (ex.: 11 98765-4321)." };
  if (!serviceIds || !isObjectId(professionalId) || !isValidISODate(date) || !isValidHHMM(time)) {
    return { error: "Dados do agendamento inválidos. Volte e escolha o horário de novo." };
  }

  let redirectTo: string | null = null;
  try {
    const data = await getSelectionWithPros(slug, serviceIds);
    if (!data) return { error: "Algum serviço escolhido não está mais disponível. Volte e escolha de novo." };
    const { business, selection } = data;
    if (!selection.professionalIds.includes(professionalId)) return { error: "Essa profissional não faz todos os serviços escolhidos." };

    // Anti-abuso: limite de tentativas por IP e por telefone + captcha (se configurado)
    const ip = await clientIp();
    if (!(await hit(`hold:ip:${ip}`, 20, 3600)) || !(await hit(`hold:phone:${business._id}:${phone}`, 8, 3600))) {
      return { error: "Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente de novo." };
    }
    if (!(await verifyCaptcha(fd.get("cf-turnstile-response") as string | null, ip))) {
      return { error: "Não conseguimos confirmar que você não é um robô. Recarregue a página e tente de novo." };
    }

    await connectDB();
    const proDoc = await Professional.findOne({ _id: professionalId, businessId: business._id, active: true }).lean();
    if (!proDoc) return { error: "Profissional indisponível." };
    const pro = plain<ProfessionalT>(proDoc);

    // O horário ainda está livre?
    const today = todayISO(business.timezone);
    const [appts, ov] = await Promise.all([
      Appointment.find({ businessId: business._id, professionalId, date }).lean(),
      DayOverride.findOne({ businessId: business._id, professionalId, date }).lean(),
    ]);
    const starts = bookableStarts({
      date, weekday: weekdayOf(date), weekly: pro.weekly, override: ov ? plain<OverrideT>(ov) : null,
      rules: business.rules, appointments: plain<AppointmentT[]>(appts),
      durationMin: selection.durationMin, bufferMin: selection.bufferMin, today, nowMin: nowMinutes(business.timezone),
    });
    const start = toMin(time);
    if (!starts.includes(start)) return { error: "Esse horário acabou de ser reservado. Volte e escolha outro." };

    // Cliente + limites
    let customer = await Customer.findOne({ businessId: business._id, phone });
    if (!customer) customer = await Customer.create({ businessId: business._id, name, phone });
    const [futureCount, sameDayCount] = await Promise.all([
      Appointment.countDocuments({ customerId: customer._id, status: "confirmed", date: { $gte: today } }),
      Appointment.countDocuments({ customerId: customer._id, status: "confirmed", date }),
    ]);
    const limit = checkBookingLimits({ rules: business.rules, customerBlocked: customer.blocked, futureCount, sameDayCount });
    if (limit) return { error: LIMIT_MESSAGES[limit] };

    // Reserva temporária (substitui reservas pendentes anteriores deste cliente)
    await Appointment.deleteMany({ customerId: customer._id, status: "hold" });
    const holdExpiresAt = new Date(Date.now() + business.rules.holdMinutes * 60000);
    const appt = await Appointment.create({
      businessId: business._id, professionalId, serviceId: selection.serviceIds[0], customerId: customer._id,
      serviceName: selection.name, items: selection.items,
      date, start, end: start + selection.durationMin, bufferMin: selection.bufferMin,
      priceCents: selection.priceCents, status: "hold", holdExpiresAt, source: "online",
      manageToken: randomBytes(18).toString("base64url"),
    });
    if (await hasConflict(appt, true)) {
      await Appointment.deleteOne({ _id: appt._id });
      return { error: "Esse horário acabou de ser reservado. Volte e escolha outro." };
    }

    // Aparelho já verificado para este telefone, ou negócio sem exigência de código → confirma direto
    const deviceToken = (await cookies()).get(deviceCookie(business._id))?.value;
    const device = deviceToken ? await verifyToken(deviceToken) : null;
    const trusted = device?.kind === "device" && device.phone === phone && device.businessId === business._id;
    if (trusted || !business.rules.requirePhoneVerification) {
      redirectTo = await finalize(slug, String(appt._id), false);
    } else {
      if (!(await hit(`otp:phone:${phone}`, 5, 3600))) {
        await Appointment.deleteOne({ _id: appt._id });
        return { error: "Muitos códigos enviados para este número. Tente novamente em 1 hora." };
      }
      let code: string;
      try {
        code = await sendCode(appt, phone, business.name);
      } catch (err) {
        console.error("[booking] falha ao enviar código:", err);
        await Appointment.deleteOne({ _id: appt._id });
        return { error: "Não conseguimos enviar o código agora. Tente de novo em instantes." };
      }
      return {
        step: "code",
        appointmentId: String(appt._id),
        holdExpiresAt: holdExpiresAt.toISOString(),
        phoneMasked: maskPhone(phone),
        devCode: showDevCode() ? code : undefined,
      };
    }
  } catch (err) {
    console.error("[booking] falha ao reservar:", err);
    return { error: "Não foi possível reservar agora. Tente de novo em instantes." };
  }
  redirect(redirectTo!);
}

// ---------------------------------------------------------------------------
// 2) Cliente digita o código
export async function verifyCodeAction(prev: BookingFormState, fd: FormData): Promise<BookingFormState> {
  const slug = str(fd, "slug");
  const appointmentId = str(fd, "appointmentId");
  const code = onlyDigits(str(fd, "code"));
  const keep = { step: "code" as const, appointmentId, holdExpiresAt: prev?.holdExpiresAt, phoneMasked: prev?.phoneMasked, devCode: prev?.devCode };
  if (!isObjectId(appointmentId)) return { error: "Reserva inválida. Recomece o agendamento." };
  if (code.length !== 6) return { ...keep, error: "Digite os 6 números do código." };

  let redirectTo: string;
  try {
    await connectDB();
    const appt = await Appointment.findById(appointmentId);
    if (!appt || appt.status !== "hold") return { error: "Essa reserva não está mais ativa. Recomece o agendamento." };
    const otp = await OtpCode.findOne({ appointmentId });
    if (!otp) return { ...keep, error: "Peça um novo código." };
    if (otp.attempts >= OTP_MAX_ATTEMPTS) {
      await Appointment.deleteOne({ _id: appt._id });
      await OtpCode.deleteOne({ _id: otp._id });
      return { error: "Muitas tentativas erradas. Recomece o agendamento." };
    }
    if (otp.expiresAt < new Date()) return { ...keep, error: "O código expirou. Toque em “Reenviar código”." };
    if (otp.codeHash !== hashOtp(code, otp.phone)) {
      otp.attempts += 1;
      await otp.save();
      const left = OTP_MAX_ATTEMPTS - otp.attempts;
      return { ...keep, error: left > 0 ? `Código incorreto. ${left} tentativa${left > 1 ? "s" : ""} restante${left > 1 ? "s" : ""}.` : "Código incorreto." };
    }
    // Reserva expirou enquanto digitava? Só confirma se ninguém pegou o horário.
    if (appt.holdExpiresAt && appt.holdExpiresAt < new Date() && (await hasConflict(appt))) {
      await Appointment.deleteOne({ _id: appt._id });
      return { error: "O tempo da reserva acabou e o horário foi ocupado. Escolha outro horário." };
    }
    redirectTo = await finalize(slug, appointmentId, true);
  } catch (err) {
    console.error("[booking] falha ao verificar código:", err);
    return { ...keep, error: "Não foi possível confirmar agora. Tente de novo." };
  }
  redirect(redirectTo);
}

// ---------------------------------------------------------------------------
// 3) Reenviar código (com espera mínima entre envios)
export async function resendCodeAction(prev: BookingFormState, fd: FormData): Promise<BookingFormState> {
  const appointmentId = str(fd, "appointmentId");
  const keep = { step: "code" as const, appointmentId, holdExpiresAt: prev?.holdExpiresAt, phoneMasked: prev?.phoneMasked, devCode: prev?.devCode };
  try {
    await connectDB();
    const appt = await Appointment.findById(appointmentId);
    if (!appt || appt.status !== "hold") return { error: "Essa reserva não está mais ativa. Recomece o agendamento." };
    const otp = await OtpCode.findOne({ appointmentId });
    if (otp && Date.now() - otp.lastSentAt.getTime() < RESEND_COOLDOWN_S * 1000) {
      return { ...keep, error: `Aguarde ${RESEND_COOLDOWN_S} segundos para reenviar.` };
    }
    const customer = await Customer.findById(appt.customerId);
    if (!customer || !(await hit(`otp:phone:${customer.phone}`, 5, 3600))) {
      return { ...keep, error: "Muitos códigos enviados para este número. Tente novamente em 1 hora." };
    }
    const data = await getPublicBusiness(str(fd, "slug"));
    // Estende a reserva temporária para dar tempo de usar o novo código
    const minutes = data?.business.rules.holdMinutes ?? 10;
    if (!(await hasConflict(appt))) {
      appt.holdExpiresAt = new Date(Date.now() + minutes * 60000);
      await appt.save();
    }
    const code = await sendCode(appt, customer.phone, data?.business.name ?? "");
    return { ...keep, holdExpiresAt: appt.holdExpiresAt?.toISOString(), devCode: showDevCode() ? code : undefined, resentAt: Date.now() };
  } catch (err) {
    console.error("[booking] falha ao reenviar código:", err);
    return { ...keep, error: "Não foi possível reenviar agora." };
  }
}

// ---------------------------------------------------------------------------
// 4) Cancelar pelo link recebido
export async function cancelBookingAction(fd: FormData) {
  const slug = str(fd, "slug");
  const id = str(fd, "id");
  const token = str(fd, "c");
  if (!isObjectId(id) || !token) return;
  const data = await getPublicBusiness(slug);
  if (!data) return;
  await connectDB();
  const appt = await Appointment.findOne({ _id: id, businessId: data.business._id, manageToken: token });
  if (!appt) return;
  const tz = data.business.timezone;
  const ok = canCustomerCancel({
    status: appt.status, date: appt.date, start: appt.start,
    today: todayISO(tz), nowMin: nowMinutes(tz), minAdvanceHours: data.business.rules.minAdvanceHours,
  });
  if (ok) {
    appt.status = "cancelled";
    await appt.save();
  }
  redirect(`/${slug}/agendamento/${id}?c=${encodeURIComponent(token)}`);
}
