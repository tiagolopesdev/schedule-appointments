import NextLink from "next/link";
import { notFound } from "next/navigation";
import { Box, Button, Stack, Typography } from "@mui/material";
import CheckRounded from "@mui/icons-material/CheckRounded";
import EventBusyRounded from "@mui/icons-material/EventBusyRounded";
import EventRounded from "@mui/icons-material/EventRounded";
import ScheduleRounded from "@mui/icons-material/ScheduleRounded";
import PaymentsRounded from "@mui/icons-material/PaymentsRounded";
import PlaceOutlined from "@mui/icons-material/PlaceOutlined";
import { Content, ListCard, ProAvatar, Row } from "@/shared/components/ui";
import { C } from "@/shared/theme/colors";
import { longDate, nowMinutes, todayISO, toHHMM } from "@/shared/utils/dates";
import { formatMoney, plain, whatsappLink } from "@/shared/utils/format";
import { connectDB } from "@/shared/lib/db";
import { Appointment, Professional, isObjectId } from "@/domain/models";
import { canCustomerCancel } from "@/domain/booking/limits";
import { googleCalendarUrl } from "@/domain/booking/calendar";
import type { AppointmentT } from "@/domain/types";
import { getPublicBusiness } from "@/modules/booking/data/business";
import CancelBooking from "./CancelBooking";
import { InstallPrompt } from "@/shared/components/pwa";

type Props = { params: Promise<{ slug: string; id: string }>; searchParams: Promise<{ c?: string }> };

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

// Página do agendamento (link enviado ao cliente). Só abre com o token secreto ?c=.
export default async function AppointmentScreen({ params, searchParams }: Props) {
  const { slug, id } = await params;
  const { c } = await searchParams;
  const data = await getPublicBusiness(slug);
  if (!data || !isObjectId(id) || !c) notFound();
  await connectDB();
  const doc = await Appointment.findOne({ _id: id, businessId: data.business._id, manageToken: c }).lean();
  if (!doc) notFound();
  const a = plain<AppointmentT>(doc);
  const pro = plain<{ name: string; color: string } | null>(await Professional.findById(a.professionalId, { name: 1, color: 1 }).lean());
  const { business } = data;
  const tz = business.timezone;
  const cancellable = canCustomerCancel({
    status: a.status, date: a.date, start: a.start, today: todayISO(tz), nowMin: nowMinutes(tz), minAdvanceHours: business.rules.minAdvanceHours,
  });

  const head =
    a.status === "cancelled"
      ? { bg: C.fullBg, fg: C.text2, icon: <EventBusyRounded sx={{ fontSize: 40 }} />, title: "Agendamento cancelado", text: "Esse horário foi liberado." }
      : a.status === "hold"
        ? { bg: C.fewBg, fg: C.fewFg, icon: <ScheduleRounded sx={{ fontSize: 40 }} />, title: "Aguardando confirmação", text: "Confirme o código enviado para concluir." }
        : a.status === "confirmed"
          ? { bg: C.availBg, fg: C.availFg, icon: <CheckRounded sx={{ fontSize: 44 }} />, title: "Horário reservado!", text: `${longDate(a.date)} às ${toHHMM(a.start)}` }
          : { bg: C.soft, fg: C.primary, icon: <CheckRounded sx={{ fontSize: 44 }} />, title: a.status === "completed" ? "Atendimento concluído" : "Agendamento encerrado", text: longDate(a.date) };

  return (
    <Box sx={{ pt: 5 }}>
      <Content>
        <Stack spacing={1.25} sx={{ alignItems: "center", textAlign: "center", pb: 1 }}>
          <Box sx={{ width: 88, height: 88, borderRadius: "50%", bgcolor: head.bg, color: head.fg, display: "grid", placeItems: "center" }}>{head.icon}</Box>
          <Typography variant="h1">{head.title}</Typography>
          <Typography variant="body2" color="text.secondary">{head.text}</Typography>
        </Stack>

        <ListCard>
          <Info icon={<EventRounded fontSize="small" />} label={a.serviceName} value={longDate(a.date)} />
          <Info icon={<ScheduleRounded fontSize="small" />} label="Horário" value={`${toHHMM(a.start)} – ${toHHMM(a.end)}`} />
          {pro && (
            <Row>
              <ProAvatar name={pro.name} color={pro.color} size={40} />
              <Box sx={{ flex: 1 }}>
                <Typography variant="body2" color="text.secondary">Profissional</Typography>
                <Typography variant="h3">{pro.name}</Typography>
              </Box>
            </Row>
          )}
          <Info icon={<PaymentsRounded fontSize="small" />} label="Valor" value={`${formatMoney(a.priceCents)} · pagar no local`} />
          {business.address && <Info icon={<PlaceOutlined fontSize="small" />} label={business.name} value={business.address} />}
        </ListCard>

        {a.status === "confirmed" && (
          <a
            href={googleCalendarUrl({
              title: `${a.serviceName} · ${business.name}`,
              details: pro ? `Com ${pro.name}` : undefined,
              location: business.address || undefined,
              date: a.date, start: a.start, end: a.end, timezone: tz,
            })}
            target="_blank"
            rel="noreferrer"
          >
            <Button variant="outlined" fullWidth sx={{ height: 48 }}>Adicionar ao Google Agenda</Button>
          </a>
        )}
        {business.phone && (
          <a href={whatsappLink(business.phone)} target="_blank" rel="noreferrer">
            <Button variant="outlined" fullWidth sx={{ height: 48 }}>Falar com {business.name}</Button>
          </a>
        )}
        {a.status === "confirmed" && (
          <InstallPrompt
            id={`booking-${business.slug}`}
            title={`Instale o app de ${business.name}`}
            description="Na próxima vez, é só tocar no ícone para agendar."
          />
        )}
        {cancellable && <CancelBooking slug={slug} id={a._id} token={c} />}
        {a.status === "confirmed" && !cancellable && (
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center" }}>
            Faltam menos de {business.rules.minAdvanceHours}h: para cancelar, fale com o estabelecimento.
          </Typography>
        )}
        <NextLink href={`/${slug}`}>
          <Button fullWidth variant={a.status === "cancelled" ? "contained" : "text"} sx={{ height: 48 }}>
            {a.status === "cancelled" ? "Agendar outro horário" : "Voltar ao início"}
          </Button>
        </NextLink>
        <Typography variant="body2" sx={{ color: C.muted, textAlign: "center" }}>
          Guarde este link: é por ele que você vê ou cancela o agendamento.
        </Typography>
      </Content>
    </Box>
  );
}
