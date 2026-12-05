import { notFound } from "next/navigation";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import ContentCutRounded from "@mui/icons-material/ContentCutRounded";
import EventRounded from "@mui/icons-material/EventRounded";
import ScheduleRounded from "@mui/icons-material/ScheduleRounded";
import PersonRounded from "@mui/icons-material/PersonRounded";
import PaymentsRounded from "@mui/icons-material/PaymentsRounded";
import { Content, ListCard, PageHeader, ProAvatar, Row, SectionTitle } from "@/shared/components/ui";
import { StatusChip } from "@/modules/admin/components/StatusChip";
import { loadContext } from "@/modules/admin/data/context";
import { Appointment, Customer, isObjectId } from "@/domain/models";
import { durationLabel, formatMoney, formatPhone, plain, whatsappLink } from "@/shared/utils/format";
import { longDate, toHHMM } from "@/shared/utils/dates";
import { C } from "@/shared/theme/colors";
import type { AppointmentT, CustomerT } from "@/domain/types";
import { setAppointmentStatusAction } from "@/modules/admin/actions/agenda";
import { InlineSubmitButton } from "@/shared/components/form";

function InfoRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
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

function StatusButton({ id, status, label, color }: { id: string; status: string; label: string; color?: "primary" | "error" | "inherit" }) {
  return (
    <form action={setAppointmentStatusAction} style={{ flex: 1 }}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="status" value={status} />
      <InlineSubmitButton fullWidth variant={status === "completed" ? "contained" : "outlined"} color={color ?? "primary"} sx={{ height: 44 }}>
        {label}
      </InlineSubmitButton>
    </form>
  );
}

export default async function AgendamentoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await loadContext();
  if (!isObjectId(id)) notFound();
  const doc = await Appointment.findOne({ _id: id, businessId: ctx.business._id }).lean();
  if (!doc) notFound();
  const a = plain<AppointmentT>(doc);
  const c = plain<CustomerT | null>(await Customer.findById(a.customerId).lean());
  const pro = ctx.pros.find((p) => p._id === a.professionalId);

  return (
    <>
      <PageHeader title="Agendamento" subtitle={`${longDate(a.date)} · ${toHHMM(a.start)}`} backHref={`/admin?dia=${a.date}`} action={<StatusChip status={a.status} />} />
      <Content>
        <ListCard>
          {a.items && a.items.length > 1 ? (
            <InfoRow
              icon={<ContentCutRounded fontSize="small" />}
              label={`${a.items.length} serviços em sequência · ${durationLabel(a.end - a.start)}`}
              value={a.items.map((i) => `${i.name} (${durationLabel(i.durationMin)})`).join(" + ")}
            />
          ) : (
            <InfoRow icon={<ContentCutRounded fontSize="small" />} label="Serviço" value={`${a.serviceName} · ${durationLabel(a.end - a.start)}`} />
          )}
          <InfoRow icon={<EventRounded fontSize="small" />} label="Data" value={longDate(a.date)} />
          <InfoRow icon={<ScheduleRounded fontSize="small" />} label="Horário" value={`${toHHMM(a.start)} – ${toHHMM(a.end)}`} />
          {pro && (
            <Row>
              <ProAvatar name={pro.name} color={pro.color} size={40} />
              <Box sx={{ flex: 1 }}>
                <Typography variant="body2" color="text.secondary">Profissional</Typography>
                <Typography variant="h3">{pro.name}</Typography>
              </Box>
            </Row>
          )}
          <InfoRow icon={<PaymentsRounded fontSize="small" />} label="Valor" value={`${formatMoney(a.priceCents)} · pagar no local`} />
        </ListCard>

        {c && (
          <>
            <SectionTitle>Cliente</SectionTitle>
            <ListCard>
              <Row href={`/admin/clientes/${c._id}`}>
                <Box sx={{ width: 40, height: 40, borderRadius: "12px", bgcolor: c.blocked ? C.dangerBg : C.soft, color: c.blocked ? C.dangerFg : C.primary, display: "grid", placeItems: "center" }}>
                  <PersonRounded fontSize="small" />
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="h3">{c.name}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {formatPhone(c.phone)}{c.noShows ? ` · ${c.noShows} falta${c.noShows > 1 ? "s" : ""}` : ""}{c.blocked ? " · bloqueado" : ""}
                  </Typography>
                </Box>
              </Row>
            </ListCard>
            <a href={whatsappLink(c.phone)} target="_blank" rel="noreferrer">
              <Button fullWidth variant="outlined" sx={{ height: 44 }}>Chamar no WhatsApp</Button>
            </a>
          </>
        )}

        {a.notes && (
          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="subtitle2" gutterBottom>Observação</Typography>
            <Typography variant="body2">{a.notes}</Typography>
          </Paper>
        )}

        <SectionTitle>Atualizar status</SectionTitle>
        {a.status === "confirmed" || a.status === "hold" ? (
          <Stack spacing={1}>
            <StatusButton id={a._id} status="completed" label="Marcar como concluído" />
            <Stack direction="row" spacing={1}>
              <StatusButton id={a._id} status="no_show" label="Cliente faltou" color="error" />
              <StatusButton id={a._id} status="cancelled" label="Cancelar" color="inherit" />
            </Stack>
          </Stack>
        ) : (
          <StatusButton id={a._id} status="confirmed" label="Voltar para confirmado" />
        )}
        <Typography variant="body2" color="text.secondary">
          Faltas contam para o bloqueio automático (regra atual: após {ctx.business.rules.autoBlockAfterNoShows} faltas).
        </Typography>
      </Content>
    </>
  );
}
