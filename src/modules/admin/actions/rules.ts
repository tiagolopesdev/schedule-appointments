"use server";

import { revalidatePath } from "next/cache";
import { Business } from "@/domain/models";
import { isValidHHMM, toMin } from "@/shared/utils/dates";
import type { FormState } from "@/shared/utils/form-state";
import { authed, bool, int, str } from "@/modules/admin/actions/helpers";

export async function saveRulesAction(_: FormState, fd: FormData): Promise<FormState> {
  const session = await authed();
  const slotIntervalMin = int(fd, "slotIntervalMin", 30);
  const hasBreak = bool(fd, "hasBreak");
  const breakStart = str(fd, "breakStart");
  const breakEnd = str(fd, "breakEnd");

  if (![10, 15, 20, 30, 60].includes(slotIntervalMin)) return { error: "Intervalo entre horários inválido." };
  if (hasBreak) {
    if (!isValidHHMM(breakStart) || !isValidHHMM(breakEnd) || toMin(breakEnd) <= toMin(breakStart)) {
      return { error: "Pausa inválida: o fim precisa ser depois do início." };
    }
  }
  const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

  await Business.updateOne(
    { _id: session.businessId },
    {
      $set: {
        rules: {
          slotIntervalMin,
          breakStart: hasBreak ? breakStart : null,
          breakEnd: hasBreak ? breakEnd : null,
          minAdvanceHours: clamp(int(fd, "minAdvanceHours", 2), 0, 72),
          maxDaysAhead: clamp(int(fd, "maxDaysAhead", 60), 1, 365),
          requirePhoneVerification: bool(fd, "requirePhoneVerification"),
          maxFutureBookingsPerCustomer: clamp(int(fd, "maxFutureBookingsPerCustomer", 2), 0, 20),
          maxBookingsPerDay: clamp(int(fd, "maxBookingsPerDay", 1), 0, 10),
          holdMinutes: clamp(int(fd, "holdMinutes", 10), 3, 30),
          autoBlockAfterNoShows: clamp(int(fd, "autoBlockAfterNoShows", 3), 0, 20),
        },
      },
    },
  );
  revalidatePath("/admin", "layout");
  return { ok: "Regras salvas." };
}
