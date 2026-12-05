import type { RulesT } from "@/domain/types";

// Regras anti-abuso do agendamento online (funções puras, testadas em limits.test.ts).

export type LimitError = "blocked" | "max_future" | "max_per_day";

export const LIMIT_MESSAGES: Record<LimitError, string> = {
  // Mensagem neutra: não revela ao cliente que ele foi bloqueado
  blocked: "Não foi possível concluir o agendamento online. Entre em contato com o estabelecimento.",
  max_future: "Você já tem o máximo de agendamentos futuros permitidos. Cancele um deles ou fale com o estabelecimento.",
  max_per_day: "Você já tem um agendamento neste dia.",
};

export function checkBookingLimits(args: {
  rules: Pick<RulesT, "maxFutureBookingsPerCustomer" | "maxBookingsPerDay">;
  customerBlocked: boolean;
  futureCount: number; // agendamentos confirmados de hoje em diante
  sameDayCount: number; // agendamentos confirmados no dia escolhido
}): LimitError | null {
  if (args.customerBlocked) return "blocked";
  const { maxFutureBookingsPerCustomer: maxFuture, maxBookingsPerDay: maxDay } = args.rules;
  if (maxFuture > 0 && args.futureCount >= maxFuture) return "max_future";
  if (maxDay > 0 && args.sameDayCount >= maxDay) return "max_per_day";
  return null;
}

/** O cliente pode cancelar pelo link até a antecedência mínima antes do horário. */
export function canCustomerCancel(args: {
  status: string;
  date: string;
  start: number;
  today: string;
  nowMin: number;
  minAdvanceHours: number;
}): boolean {
  if (args.status !== "confirmed") return false;
  if (args.date > args.today) {
    // Dia seguinte em diante: só importa se a antecedência atravessa a meia-noite
    const minutesUntil = (Date.parse(args.date) - Date.parse(args.today)) / 60000 + args.start - args.nowMin;
    return minutesUntil >= args.minAdvanceHours * 60;
  }
  if (args.date < args.today) return false;
  return args.start - args.nowMin >= args.minAdvanceHours * 60;
}
