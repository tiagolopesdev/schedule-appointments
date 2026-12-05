import NextLink from "next/link";
import { notFound } from "next/navigation";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import EventRounded from "@mui/icons-material/EventRounded";
import ScheduleRounded from "@mui/icons-material/ScheduleRounded";
import PaymentsRounded from "@mui/icons-material/PaymentsRounded";
import { Content, ListCard, PageHeader, ProAvatar, Row } from "@/shared/components/ui";
import { C } from "@/shared/theme/colors";
import { isValidHHMM, isValidISODate, longDate, nowMinutes, todayISO, toHHMM, toMin } from "@/shared/utils/dates";
import { formatMoney } from "@/shared/utils/format";
import { captchaSiteKey, isCaptchaEnabled } from "@/shared/lib/captcha";
import { serviceAvailability } from "@/domain/availability/queries";
import { parseServiceIds } from "@/domain/booking/selection";
import { getSelectionWithPros } from "@/modules/booking/data/business";
import SelectionSummary from "@/modules/booking/components/SelectionSummary";
import BookingForm from "./BookingForm";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ servicos?: string; pro?: string; data?: string; hora?: string }>;
};

function Info({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <Row>
      <Box sx={{ width: 40, height: 40, borderRadius: "12px", bgcolor: C.soft, color: C.primary, display: "grid", placeItems: "center" }}>{icon}</Box>
      <Box sx={{ flex: 1 }}>
        <Typography variant="body2" color="text.secondary">{label}</Typography>
        <Typography variant="h3">{value}</Typography>
      </Box>
    </Row>
  );
}

// Etapa "Revisar e confirmar": resumo + nome/WhatsApp + código de verificação.
export default async function ConfirmScreen({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const ids = parseServiceIds(sp.servicos);
  if (!ids || !sp.pro || !sp.data || !sp.hora || !isValidISODate(sp.data) || !isValidHHMM(sp.hora)) notFound();
  const data = await getSelectionWithPros(slug, ids);
  if (!data) notFound();
  const { business, selection } = data;
  const servicos = ids.join(",");
  const pro = data.pros.find((p) => p._id === sp.pro);
  if (!pro) notFound();

  const tz = business.timezone;
  const today = todayISO(tz);
  const av = await serviceAvailability({ business, pro, service: selection, dates: [sp.data], today, nowMin: nowMinutes(tz) });
  const start = toMin(sp.hora);
  const stillFree = av.starts[sp.data]?.includes(start);
  const backHref = `/${slug}/horario?${new URLSearchParams({ servicos, pro: pro._id, data: sp.data }).toString()}`;

  return (
    <>
      <PageHeader title="Revisar agendamento" subtitle={business.name} backHref={backHref} />
      <Content>
        <ListCard>
          <Info icon={<EventRounded fontSize="small" />} label="Data" value={longDate(sp.data)} />
          <Info icon={<ScheduleRounded fontSize="small" />} label="Horário" value={`${sp.hora} – ${toHHMM(start + selection.durationMin)}`} />
          <Row>
            <ProAvatar name={pro.name} color={pro.color} size={40} />
            <Box sx={{ flex: 1 }}>
              <Typography variant="body2" color="text.secondary">Profissional</Typography>
              <Typography variant="h3">{pro.name}</Typography>
            </Box>
          </Row>
          <Info icon={<PaymentsRounded fontSize="small" />} label="Valor" value={`${formatMoney(selection.priceCents)} · pagar no local`} />
        </ListCard>
        <SelectionSummary selection={selection} />

        {stillFree ? (
          <BookingForm
            slug={slug}
            serviceIds={servicos}
            professionalId={pro._id}
            date={sp.data}
            time={sp.hora}
            holdMinutes={business.rules.holdMinutes}
            captchaSiteKey={isCaptchaEnabled() ? captchaSiteKey : ""}
          />
        ) : (
          <Paper variant="outlined" sx={{ p: 2.5 }}>
            <Stack spacing={1.5}>
              <Typography variant="h3">Esse horário não está mais disponível</Typography>
              <Typography variant="body2" color="text.secondary">Alguém reservou antes ou o horário já passou. Escolha outro.</Typography>
              <NextLink href={backHref}><Button variant="contained" fullWidth>Ver outros horários</Button></NextLink>
            </Stack>
          </Paper>
        )}
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center" }}>
          Cancelamento pelo link até {business.rules.minAdvanceHours}h antes do horário.
        </Typography>
      </Content>
    </>
  );
}
