import { dayjs, toHHMM } from "@/shared/utils/dates";

/** Link "Adicionar ao Google Agenda" (horário convertido do fuso do negócio para UTC). */
export function googleCalendarUrl(args: {
  title: string;
  details?: string;
  location?: string;
  date: string;
  start: number;
  end: number;
  timezone: string;
}): string {
  const fmt = (min: number) => dayjs.tz(`${args.date} ${toHHMM(min)}`, "YYYY-MM-DD HH:mm", args.timezone).utc().format("YYYYMMDD[T]HHmmss[Z]");
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: args.title,
    dates: `${fmt(args.start)}/${fmt(args.end)}`,
  });
  if (args.details) p.set("details", args.details);
  if (args.location) p.set("location", args.location);
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
