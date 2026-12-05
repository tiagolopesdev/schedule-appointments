import NextLink from "next/link";
import { notFound } from "next/navigation";
import { Box, Stack, Typography } from "@mui/material";
import WbSunnyOutlined from "@mui/icons-material/WbSunnyOutlined";
import WbTwilightRounded from "@mui/icons-material/WbTwilightRounded";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import { Content, EmptyState, PageHeader, SectionTitle } from "@/shared/components/ui";
import MonthCalendar from "@/shared/components/MonthCalendar";
import { C } from "@/shared/theme/colors";
import { addDays, isValidISODate, longDate, monthDates, monthOf, nowMinutes, shiftMonth, todayISO, toHHMM } from "@/shared/utils/dates";
import { serviceAvailability } from "@/domain/availability/queries";
import { parseServiceIds } from "@/domain/booking/selection";
import { getSelectionWithPros } from "@/modules/booking/data/business";
import SelectionSummary from "@/modules/booking/components/SelectionSummary";
import { LinkPendingOverlay, PendingRegion } from "@/shared/components/navigation-feedback";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ servicos?: string; pro?: string; data?: string; mes?: string }>;
};

const PERIODS = [
  { label: "Manhã", icon: <WbSunnyOutlined sx={{ fontSize: 16 }} />, from: 0, to: 12 * 60 },
  { label: "Tarde", icon: <WbTwilightRounded sx={{ fontSize: 16 }} />, from: 12 * 60, to: 18 * 60 },
  { label: "Noite", icon: <DarkModeOutlined sx={{ fontSize: 16 }} />, from: 18 * 60, to: 24 * 60 },
];

// Etapa "Escolha a data e o horário": calendário com o status de cada dia + horários livres do dia.
export default async function ScheduleScreen({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const ids = parseServiceIds(sp.servicos);
  if (!ids) notFound();
  const data = await getSelectionWithPros(slug, ids);
  if (!data) notFound();
  const { business, selection, pros } = data;
  const servicos = ids.join(",");
  const pro = pros.find((p) => p._id === sp.pro) ?? (pros.length === 1 ? pros[0] : undefined);
  if (!pro) notFound();

  const tz = business.timezone;
  const today = todayISO(tz);
  const lastDay = addDays(today, business.rules.maxDaysAhead);
  const month = sp.mes && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : monthOf(sp.data && isValidISODate(sp.data) ? sp.data : today);
  const av = await serviceAvailability({
    business, pro, service: selection, dates: monthDates(month), today, nowMin: nowMinutes(tz),
  });
  // Dia selecionado: o da URL ou o primeiro com horário neste mês
  const day =
    sp.data && isValidISODate(sp.data) && monthOf(sp.data) === month
      ? sp.data
      : monthDates(month).find((d) => av.starts[d]?.length) ?? (month === monthOf(today) ? today : `${month}-01`);
  const starts = av.starts[day] ?? [];

  const base = `/${slug}/horario`;
  const href = (o: { data?: string; mes?: string }) => {
    const p = new URLSearchParams({ servicos, pro: pro._id });
    if (o.mes ?? month) p.set("mes", o.mes ?? month);
    if (o.data) p.set("data", o.data);
    return `${base}?${p.toString()}`;
  };
  const confirmHref = (t: number) =>
    `/${slug}/confirmar?${new URLSearchParams({ servicos, pro: pro._id, data: day, hora: toHHMM(t) }).toString()}`;

  return (
    <>
      <PageHeader
        title="Escolha o horário"
        subtitle={business.name}
        backHref={pros.length > 1 ? `/${slug}/profissional?servicos=${servicos}` : `/${slug}?servicos=${servicos}`}
      />
      <Content>
        <SelectionSummary
          selection={selection}
          pro={pro}
          changeServicesHref={`/${slug}?servicos=${servicos}`}
          changeProHref={pros.length > 1 ? `/${slug}/profissional?servicos=${servicos}` : undefined}
        />
        <MonthCalendar
          month={month}
          statuses={av.status}
          selected={day}
          hrefForDay={(d) => href({ data: d })}
          prevHref={month > monthOf(today) ? href({ mes: shiftMonth(month, -1) }) : undefined}
          nextHref={shiftMonth(month, 1) <= monthOf(lastDay) ? href({ mes: shiftMonth(month, 1) }) : undefined}
        />

        <PendingRegion label="Carregando horários…">
          <Stack spacing={2}>
        <SectionTitle
          action={<Typography variant="body2" color="text.secondary">{starts.length ? `${starts.length} horário${starts.length > 1 ? "s" : ""}` : ""}</Typography>}
        >
          {longDate(day)}
        </SectionTitle>

        {starts.length === 0 ? (
          <Box sx={{ border: `1px solid ${C.border}`, borderRadius: "18px", bgcolor: C.surface }}>
            <EmptyState>
              {day < today ? "Esse dia já passou." : av.status[day] === "closed" ? "Não há atendimento neste dia." : "Não há horários livres neste dia. Escolha outro dia no calendário."}
            </EmptyState>
          </Box>
        ) : (
          PERIODS.map((p) => {
            const list = starts.filter((t) => t >= p.from && t < p.to);
            if (!list.length) return null;
            return (
              <Stack key={p.label} spacing={1}>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", color: C.text2 }}>
                  {p.icon}
                  <Typography sx={{ fontSize: 13, fontWeight: 600 }}>{p.label}</Typography>
                </Stack>
                <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1.25 }}>
                  {list.map((t) => (
                    <NextLink key={t} href={confirmHref(t)}>
                      <Box
                        sx={{
                          position: "relative",
                          height: 44, borderRadius: "12px", border: `1px solid ${C.border}`, bgcolor: C.surface,
                          display: "grid", placeItems: "center", fontWeight: 500, fontSize: 15,
                          "&:hover": { borderColor: C.primary, bgcolor: C.soft },
                        }}
                      >
                        {toHHMM(t)}
                        <LinkPendingOverlay color={C.primary} />
                      </Box>
                    </NextLink>
                  ))}
                </Box>
              </Stack>
            );
          })
        )}
          </Stack>
        </PendingRegion>
      </Content>
    </>
  );
}
