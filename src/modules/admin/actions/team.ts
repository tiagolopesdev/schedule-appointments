"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Professional, Service, isObjectId } from "@/domain/models";
import { defaultWeekly } from "@/domain/business/defaults";
import { onlyDigits } from "@/shared/utils/format";
import { PRO_COLORS } from "@/shared/theme/colors";
import type { FormState } from "@/shared/utils/form-state";
import { authed, bool, str } from "@/modules/admin/actions/helpers";

export async function saveProfessionalAction(_: FormState, fd: FormData): Promise<FormState> {
  const session = await authed();
  const id = str(fd, "id");
  const name = str(fd, "name");
  const phone = onlyDigits(str(fd, "phone"));
  const color = PRO_COLORS.includes(str(fd, "color")) ? str(fd, "color") : PRO_COLORS[0];
  const active = bool(fd, "active");
  const serviceIds = fd.getAll("serviceIds").map(String).filter(isObjectId);

  if (!name) return { error: "Informe o nome." };
  if (phone && (phone.length < 10 || phone.length > 11)) return { error: "WhatsApp com DDD (10 ou 11 dígitos)." };

  let proId: string;
  if (id) {
    if (!isObjectId(id)) return { error: "Profissional inválida." };
    const r = await Professional.updateOne(
      { _id: id, businessId: session.businessId },
      { $set: { name, phone, color, active } },
    );
    if (!r.matchedCount) return { error: "Profissional não encontrada." };
    proId = id;
  } else {
    const p = await Professional.create({
      businessId: session.businessId,
      name,
      phone,
      color,
      active,
      weekly: defaultWeekly(),
    });
    proId = String(p._id);
  }

  // "Serviços que realiza": sincroniza Service.professionalIds
  await Service.updateMany(
    { businessId: session.businessId, _id: { $in: serviceIds } },
    { $addToSet: { professionalIds: proId } },
  );
  await Service.updateMany(
    { businessId: session.businessId, _id: { $nin: serviceIds } },
    { $pull: { professionalIds: proId } },
  );

  revalidatePath("/admin", "layout");
  redirect("/admin/equipe");
}
