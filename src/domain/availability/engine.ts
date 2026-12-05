import { toHHMM, toMin } from "@/shared/utils/dates";

// Motor de disponibilidade: funções puras, sem acesso a banco.
// Horários livres = expediente do profissional (semanal ou exceção do dia)
//                   − pausa do negócio − horários bloqueados − agendamentos ativos.

export type Range = { start: number; end: number };

export type Rules = {
  slotIntervalMin: number;
  breakStart?: string | null;
  breakEnd?: string | null;
  minAdvanceHours: number;
  maxDaysAhead: number;
};

export type WeeklyEntry = { weekday: number; enabled: boolean; start: string; end: string };

export type DayOverrideInput = {
  closed: boolean;
  start?: string | null;
  end?: string | null;
  blocked: string[];
} | null;

export type BusyAppointment = {
  _id: string;
  start: number;
  end: number;
  bufferMin?: number;
  status: string;
  holdExpiresAt?: string | Date | null;
};

export type SlotStatus = "free" | "booked" | "blocked";
export type Slot = { time: number; status: SlotStatus; appointmentId?: string };
export type DayStatus = "available" | "few" | "full" | "closed" | "past";

/** Status que ocupam a agenda. "hold" só ocupa enquanto a reserva temporária não expira. */
export const OCCUPYING_STATUSES = ["hold", "confirmed", "completed", "no_show"];

export function isOccupying(a: BusyAppointment, now: Date = new Date()): boolean {
  if (!OCCUPYING_STATUSES.includes(a.status)) return false;
  if (a.status === "hold" && a.holdExpiresAt && new Date(a.holdExpiresAt) < now) return false;
  return true;
}

function subtract(ranges: Range[], cut: Range): Range[] {
  const out: Range[] = [];
  for (const r of ranges) {
    if (cut.end <= r.start || cut.start >= r.end) {
      out.push(r);
      continue;
    }
    if (cut.start > r.start) out.push({ start: r.start, end: cut.start });
    if (cut.end < r.end) out.push({ start: cut.end, end: r.end });
  }
  return out;
}

export function workingRanges(
  weekday: number,
  weekly: WeeklyEntry[],
  override: DayOverrideInput,
  rules: Rules,
): Range[] {
  if (override?.closed) return [];
  let start: number;
  let end: number;
  if (override?.start && override?.end) {
    start = toMin(override.start);
    end = toMin(override.end);
  } else {
    const w = weekly.find((x) => x.weekday === weekday);
    if (!w || !w.enabled) return [];
    start = toMin(w.start);
    end = toMin(w.end);
  }
  if (end <= start) return [];
  let ranges: Range[] = [{ start, end }];
  if (rules.breakStart && rules.breakEnd) {
    ranges = subtract(ranges, { start: toMin(rules.breakStart), end: toMin(rules.breakEnd) });
  }
  return ranges;
}

function busyRanges(appointments: BusyAppointment[], now: Date): (Range & { id: string })[] {
  return appointments
    .filter((a) => isOccupying(a, now))
    .map((a) => ({ id: String(a._id), start: a.start, end: a.end + (a.bufferMin ?? 0) }));
}

const overlaps = (a: Range, b: Range) => a.start < b.end && a.end > b.start;

/** Grade do dia em blocos do intervalo configurado (ex.: 30 min), com o status de cada bloco. */
export function daySlots(args: {
  weekday: number;
  weekly: WeeklyEntry[];
  override: DayOverrideInput;
  rules: Rules;
  appointments: BusyAppointment[];
  now?: Date;
}): Slot[] {
  const { rules } = args;
  const step = rules.slotIntervalMin;
  const ranges = workingRanges(args.weekday, args.weekly, args.override, rules);
  const busy = busyRanges(args.appointments, args.now ?? new Date());
  const blocked = new Set(args.override?.blocked ?? []);
  const slots: Slot[] = [];
  for (const r of ranges) {
    for (let t = r.start; t + step <= r.end; t += step) {
      const block = { start: t, end: t + step };
      const hit = busy.find((b) => overlaps(b, block));
      if (hit) slots.push({ time: t, status: "booked", appointmentId: hit.id });
      else if (blocked.has(toHHMM(t))) slots.push({ time: t, status: "blocked" });
      else slots.push({ time: t, status: "free" });
    }
  }
  return slots;
}

/** Horários de início possíveis para um serviço com determinada duração. */
export function bookableStarts(args: {
  date: string;
  weekday: number;
  weekly: WeeklyEntry[];
  override: DayOverrideInput;
  rules: Rules;
  appointments: BusyAppointment[];
  durationMin: number;
  bufferMin: number;
  today: string;
  nowMin: number;
  ignoreAdvance?: boolean;
  now?: Date;
}): number[] {
  const { rules, durationMin, bufferMin } = args;
  if (args.date < args.today) return [];
  const step = rules.slotIntervalMin;
  const ranges = workingRanges(args.weekday, args.weekly, args.override, rules);
  const busy = busyRanges(args.appointments, args.now ?? new Date());
  const blocked = (args.override?.blocked ?? []).map((b) => ({ start: toMin(b), end: toMin(b) + step }));
  const minStart =
    args.date === args.today ? args.nowMin + (args.ignoreAdvance ? 0 : rules.minAdvanceHours * 60) : -1;

  const out: number[] = [];
  for (const r of ranges) {
    for (let t = r.start; t + durationMin <= r.end; t += step) {
      if (t < minStart) continue;
      const need = { start: t, end: t + durationMin + bufferMin };
      if (busy.some((b) => overlaps(b, need))) continue;
      if (blocked.some((b) => overlaps(b, { start: t, end: t + durationMin }))) continue;
      out.push(t);
    }
  }
  return out;
}

export function statusFromCounts(total: number, free: number): DayStatus {
  if (total === 0) return "closed";
  if (free === 0) return "full";
  if (free / total <= 0.3) return "few";
  return "available";
}
