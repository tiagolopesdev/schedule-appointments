import NextLink from "next/link";
import { Box, Paper, Stack, Typography } from "@mui/material";
import ChevronLeftRounded from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import { C } from "@/lib/colors";
import { dayjs, monthDates, monthLabel } from "@/lib/dates";
import type { DayStatus } from "@/lib/availability";

const STYLE: Record<DayStatus | "selected", { bg: string; fg: string; dot?: string; strike?: boolean; weight?: number }> = {
  available: { bg: C.availBg, fg: C.availFg, dot: C.availFg },
  few: { bg: C.fewBg, fg: C.fewFg, dot: C.fewFg },
  full: { bg: C.fullBg, fg: C.fullFg, strike: true },
  closed: { bg: "transparent", fg: C.muted, weight: 400 },
  past: { bg: "transparent", fg: C.muted, weight: 400 },
  selected: { bg: C.primary, fg: C.onPrimary, dot: C.onPrimary },
};

export const LEGEND: { status: DayStatus; label: string }[] = [
  { status: "available", label: "Disponível" },
  { status: "few", label: "Poucas vagas" },
  { status: "full", label: "Lotado" },
  { status: "closed", label: "Fechado" },
];

/** Calendário do mês com o status de cada dia (cores do protótipo). */
export default function MonthCalendar(props: {
  month: string; // YYYY-MM
  statuses: Record<string, DayStatus>;
  selected?: string;
  hrefForDay: (date: string) => string;
  prevHref?: string;
  nextHref?: string;
}) {
  const dates = monthDates(props.month);
  const lead = dayjs(dates[0]).day();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...dates];
  while (cells.length % 7) cells.push(null);

  return (
    <Paper variant="outlined" sx={{ p: 1.5 }}>
      <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", px: 0.5, pb: 1 }}>
        {props.prevHref ? (
          <NextLink href={props.prevHref} replace scroll={false} aria-label="Mês anterior"><ChevronLeftRounded sx={{ display: "block" }} /></NextLink>
        ) : <ChevronLeftRounded sx={{ color: C.muted }} />}
        <Typography sx={{ fontWeight: 700, fontSize: 15 }}>{monthLabel(props.month)}</Typography>
        {props.nextHref ? (
          <NextLink href={props.nextHref} replace scroll={false} aria-label="Próximo mês"><ChevronRightRounded sx={{ display: "block" }} /></NextLink>
        ) : <ChevronRightRounded sx={{ color: C.muted }} />}
      </Stack>
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0.75 }}>
        {["D", "S", "T", "Q", "Q", "S", "S"].map((w, i) => (
          <Typography key={i} sx={{ textAlign: "center", fontSize: 11, fontWeight: 600, color: C.text2 }}>{w}</Typography>
        ))}
        {cells.map((d, i) => {
          if (!d) return <Box key={i} />;
          const st = d === props.selected ? "selected" : props.statuses[d] ?? "closed";
          const s = STYLE[st];
          return (
            <NextLink key={d} href={props.hrefForDay(d)} replace scroll={false}>
              <Box
                sx={{
                  aspectRatio: "1 / 1.05", maxHeight: 52, borderRadius: "12px", bgcolor: s.bg, color: s.fg,
                  display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "2px",
                }}
              >
                <Typography sx={{ fontSize: 15, fontWeight: s.weight ?? 600, lineHeight: 1, textDecoration: s.strike ? "line-through" : "none" }}>
                  {Number(d.slice(8))}
                </Typography>
                <Box sx={{ width: 5, height: 5, borderRadius: "50%", bgcolor: s.dot ?? "transparent" }} />
              </Box>
            </NextLink>
          );
        })}
      </Box>
      <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1.5, pt: 1.5, px: 0.5 }}>
        {LEGEND.map((l) => (
          <Stack key={l.status} direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
            <Box sx={{ width: 12, height: 12, borderRadius: "4px", bgcolor: STYLE[l.status].bg === "transparent" ? C.surface : STYLE[l.status].bg, border: `1px solid ${STYLE[l.status].fg}` }} />
            <Typography sx={{ fontSize: 12, color: C.text2 }}>{l.label}</Typography>
          </Stack>
        ))}
      </Stack>
    </Paper>
  );
}
