import type { WeeklyT } from "@/domain/types";

/** Expediente inicial de um profissional novo: Ter–Sex 09–19, Sáb 08–14. */
export function defaultWeekly(): WeeklyT[] {
  return [
    { weekday: 0, enabled: false, start: "09:00", end: "18:00" },
    { weekday: 1, enabled: false, start: "09:00", end: "18:00" },
    { weekday: 2, enabled: true, start: "09:00", end: "19:00" },
    { weekday: 3, enabled: true, start: "09:00", end: "19:00" },
    { weekday: 4, enabled: true, start: "09:00", end: "19:00" },
    { weekday: 5, enabled: true, start: "09:00", end: "19:00" },
    { weekday: 6, enabled: true, start: "08:00", end: "14:00" },
  ];
}
