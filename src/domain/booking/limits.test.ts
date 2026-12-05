// Testes das regras anti-abuso (sem banco). Rode com: npm test
import { canCustomerCancel, checkBookingLimits } from "@/domain/booking/limits";

let fails = 0;
const eq = (n: string, a: unknown, b: unknown) => {
  const ok = JSON.stringify(a) === JSON.stringify(b);
  if (!ok) { fails++; console.log("FAIL", n, JSON.stringify(a), "!=", JSON.stringify(b)); } else console.log("ok", n);
};
const rules = { maxFutureBookingsPerCustomer: 2, maxBookingsPerDay: 1 };
eq("livre", checkBookingLimits({ rules, customerBlocked: false, futureCount: 1, sameDayCount: 0 }), null);
eq("bloqueado vem primeiro", checkBookingLimits({ rules, customerBlocked: true, futureCount: 0, sameDayCount: 0 }), "blocked");
eq("limite futuro", checkBookingLimits({ rules, customerBlocked: false, futureCount: 2, sameDayCount: 0 }), "max_future");
eq("limite por dia", checkBookingLimits({ rules, customerBlocked: false, futureCount: 1, sameDayCount: 1 }), "max_per_day");
eq("0 = sem limite", checkBookingLimits({ rules: { maxFutureBookingsPerCustomer: 0, maxBookingsPerDay: 0 }, customerBlocked: false, futureCount: 9, sameDayCount: 9 }), null);
const base = { status: "confirmed", today: "2026-12-10", minAdvanceHours: 2 };
eq("cancela hoje com folga", canCustomerCancel({ ...base, date: "2026-12-10", start: 15 * 60, nowMin: 12 * 60 }), true);
eq("não cancela em cima da hora", canCustomerCancel({ ...base, date: "2026-12-10", start: 13 * 60, nowMin: 12 * 60 }), false);
eq("amanhã cedo, agora 23h", canCustomerCancel({ ...base, date: "2026-12-11", start: 30, nowMin: 23 * 60 }), false);
eq("amanhã à tarde", canCustomerCancel({ ...base, date: "2026-12-11", start: 15 * 60, nowMin: 23 * 60 }), true);
eq("já cancelado", canCustomerCancel({ ...base, status: "cancelled", date: "2026-12-12", start: 600, nowMin: 0 }), false);
console.log(fails ? `${fails} FALHAS` : "TODOS OK");
process.exit(fails ? 1 : 0);
