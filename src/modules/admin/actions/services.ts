"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Professional, Service, isObjectId } from "@/domain/models";
import { parseMoney } from "@/shared/utils/format";
import type { FormState } from "@/shared/utils/form-state";
import { authed, bool, int, str } from "@/modules/admin/actions/helpers";

export async function saveServiceAction(_: FormState, fd: FormData): Promise<FormState> {
  const session = await authed();
  const id = str(fd, "id");
  const name = str(fd, "name");
  const durationMin = int(fd, "durationMin", 0);
  const priceCents = parseMoney(str(fd, "price") || "0");
  const bufferMin = int(fd, "bufferMin", 0);
  const proIds = fd.getAll("professionalIds").map(String).filter(isObjectId);

  if (!name) return { error: "Informe o nome do serviço." };
  if (durationMin < 5 || durationMin > 600) return { error: "Duração entre 5 e 600 minutos." };
  if (!Number.isFinite(priceCents) || priceCents < 0) return { error: "Preço inválido." };
  if (bufferMin < 0 || bufferMin > 120) return { error: "Intervalo após: entre 0 e 120 minutos." };

  // Só aceita profissionais do próprio negócio
  const valid = await Professional.find({ businessId: session.businessId, _id: { $in: proIds } }, { _id: 1 }).lean();
  if (!valid.length) return { error: "Selecione pelo menos uma profissional em “Quem realiza”." };

  const data = {
    name,
    description: str(fd, "description"),
    durationMin,
    priceCents,
    bufferMin,
    category: str(fd, "category"),
    visible: bool(fd, "visible"),
    professionalIds: valid.map((v) => v._id),
  };
  if (id) {
    if (!isObjectId(id)) return { error: "Serviço inválido." };
    await Service.updateOne({ _id: id, businessId: session.businessId }, { $set: data });
  } else {
    await Service.create({ ...data, businessId: session.businessId });
  }
  revalidatePath("/admin", "layout");
  redirect("/admin/servicos");
}

export async function toggleServiceVisibleAction(fd: FormData) {
  const session = await authed();
  const id = str(fd, "id");
  if (!isObjectId(id)) return;
  const s = await Service.findOne({ _id: id, businessId: session.businessId });
  if (!s) return;
  s.visible = !s.visible;
  await s.save();
  revalidatePath("/admin", "layout");
}
