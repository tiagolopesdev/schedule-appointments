"use server";

import { revalidatePath } from "next/cache";
import { DayOverride, Professional, isObjectId } from "@/domain/models";
import { isValidHHMM, isValidISODate, toMin, WEEKDAYS } from "@/shared/utils/dates";
import type { FormState } from "@/shared/utils/form-state";
import { authed, bool, str } from "@/modules/admin/actions/helpers";

async function ownPro(businessId: string, proId: string) {
  if (!isObjectId(proId)) return null;
  return Professional.findOne({ _id: proId, businessId });
}

export async function saveWeeklyAction(_: FormState, fd: FormData): Promise<FormState> {
  const session = await authed();
  const pro = await ownPro(session.businessId, str(fd, "professionalId"));
  if (!pro) return { error: "Profissional não encontrada." };

  const weekly = [];
  for (let d = 0; d < 7; d++) {
    const enabled = bool(fd, `enabled_${d}`);
    const start = str(fd, `start_${d}`) || "09:00";
    const end = str(fd, `end_${d}`) || "18:00";
    if (enabled) {
      if (!isValidHHMM(start) || !isValidHHMM(end)) return { error: `${WEEKDAYS[d]}: horário inválido.` };
      if (toMin(end) <= toMin(start)) return { error: `${WEEKDAYS[d]}: o fim precisa ser depois do início.` };
    }
    weekly.push({ weekday: d, enabled, start, end });
  }
  pro.weekly = weekly;
  await pro.save();
  revalidatePath("/admin", "layout");
  return { ok: "Disponibilidade salva." };
}

export async function saveDayAction(_: FormState, fd: FormData): Promise<FormState> {
  const session = await authed();
  const pro = await ownPro(session.businessId, str(fd, "professionalId"));
  const date = str(fd, "date");
  if (!pro || !isValidISODate(date)) return { error: "Dados inválidos." };

  const open = bool(fd, "open");
  const start = str(fd, "start");
  const end = str(fd, "end");
  const custom = bool(fd, "custom");
  if (open && custom) {
    if (!isValidHHMM(start) || !isValidHHMM(end)) return { error: "Horário especial inválido." };
    if (toMin(end) <= toMin(start)) return { error: "O fim precisa ser depois do início." };
  }
  await DayOverride.findOneAndUpdate(
    { businessId: session.businessId, professionalId: pro._id, date },
    { $set: { closed: !open, start: open && custom ? start : null, end: open && custom ? end : null } },
    { upsert: true },
  );
  revalidatePath("/admin", "layout");
  return { ok: "Dia atualizado." };
}

export async function toggleBlockAction(fd: FormData) {
  const session = await authed();
  const pro = await ownPro(session.businessId, str(fd, "professionalId"));
  const date = str(fd, "date");
  const time = str(fd, "time");
  if (!pro || !isValidISODate(date) || !isValidHHMM(time)) return;
  const filter = { businessId: session.businessId, professionalId: pro._id, date };
  const existing = await DayOverride.findOne(filter);
  if (existing?.blocked?.includes(time)) {
    await DayOverride.updateOne(filter, { $pull: { blocked: time } });
  } else {
    await DayOverride.updateOne(filter, { $addToSet: { blocked: time } }, { upsert: true });
  }
  revalidatePath("/admin", "layout");
}

export async function resetDayAction(fd: FormData) {
  const session = await authed();
  const pro = await ownPro(session.businessId, str(fd, "professionalId"));
  const date = str(fd, "date");
  if (!pro || !isValidISODate(date)) return;
  await DayOverride.deleteOne({ businessId: session.businessId, professionalId: pro._id, date });
  revalidatePath("/admin", "layout");
}
