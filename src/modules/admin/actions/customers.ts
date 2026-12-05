"use server";

import { revalidatePath } from "next/cache";
import { Customer, isObjectId } from "@/domain/models";
import { authed, str } from "@/modules/admin/actions/helpers";

export async function toggleCustomerBlockAction(fd: FormData) {
  const session = await authed();
  const id = str(fd, "id");
  if (!isObjectId(id)) return;
  const c = await Customer.findOne({ _id: id, businessId: session.businessId });
  if (!c) return;
  c.blocked = !c.blocked;
  c.blockedReason = c.blocked ? "Bloqueado manualmente" : "";
  if (!c.blocked) c.noShows = 0; // ao desbloquear, zera a contagem para não bloquear de novo na próxima falta
  await c.save();
  revalidatePath("/admin", "layout");
}
