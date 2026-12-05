import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import "dayjs/locale/pt-br";

dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.locale("pt-br");

export { dayjs };

export const DEFAULT_TZ = "America/Sao_Paulo";

// Datas são guardadas como "YYYY-MM-DD" e horários como minutos desde 00:00,
// sempre no fuso do negócio. Isso evita bugs de fuso horário no cálculo da agenda.

export const WEEKDAYS = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
export const WEEKDAYS_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function toMin(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function toHHMM(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

export function isValidHHMM(v: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}

export function isValidISODate(v: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(v) && dayjs(v, "YYYY-MM-DD").isValid();
}

export function todayISO(tz: string = DEFAULT_TZ): string {
  return dayjs().tz(tz).format("YYYY-MM-DD");
}

export function nowMinutes(tz: string = DEFAULT_TZ): number {
  const n = dayjs().tz(tz);
  return n.hour() * 60 + n.minute();
}

export function weekdayOf(iso: string): number {
  return dayjs(iso).day();
}

export function addDays(iso: string, n: number): string {
  return dayjs(iso).add(n, "day").format("YYYY-MM-DD");
}

export function monthOf(iso: string): string {
  return iso.slice(0, 7);
}

export function monthDates(ym: string): string[] {
  const first = dayjs(`${ym}-01`);
  const n = first.daysInMonth();
  return Array.from({ length: n }, (_, i) => first.add(i, "day").format("YYYY-MM-DD"));
}

export function shiftMonth(ym: string, delta: number): string {
  return dayjs(`${ym}-01`).add(delta, "month").format("YYYY-MM");
}

export function monthLabel(ym: string): string {
  const s = dayjs(`${ym}-01`).format("MMMM YYYY");
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "Quinta, 10 de dezembro" */
export function longDate(iso: string): string {
  const s = dayjs(iso).format("dddd, D [de] MMMM");
  const cap = s.charAt(0).toUpperCase() + s.slice(1);
  return cap.replace("-feira", "");
}

/** "Qui, 10/12" */
export function shortDate(iso: string): string {
  const d = dayjs(iso);
  return `${WEEKDAYS_SHORT[d.day()]}, ${d.format("DD/MM")}`;
}

export function weekRange(iso: string): string[] {
  const start = dayjs(iso).startOf("week");
  return Array.from({ length: 7 }, (_, i) => start.add(i, "day").format("YYYY-MM-DD"));
}
