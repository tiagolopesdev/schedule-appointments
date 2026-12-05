import { notFound } from "next/navigation";
import { Box, Button, Chip, Paper, Stack, Typography } from "@mui/material";
import VerifiedRounded from "@mui/icons-material/VerifiedRounded";
import { Content, EmptyState, ListCard, PageHeader, Row, SectionTitle } from "@/shared/components/ui";
import { StatusChip } from "@/modules/admin/components/StatusChip";
import { loadContext } from "@/modules/admin/data/context";
import { Appointment, Customer, isObjectId } from "@/domain/models";
import { formatPhone, plain, whatsappLink } from "@/shared/utils/format";
import { shortDate, toHHMM } from "@/shared/utils/dates";
import { C } from "@/shared/theme/colors";
import type { AppointmentT, CustomerT } from "@/domain/types";
import { toggleCustomerBlockAction } from "@/modules/admin/actions/customers";
import { InlineSubmitButton } from "@/shared/components/form";

export default async function ClientePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await loadContext();
  if (!isObjectId(id)) notFound();
  const doc = await Customer.findOne({ _id: id, businessId: ctx.business._id }).lean();
  if (!doc) notFound();
  const c = plain<CustomerT>(doc);
  const appts = plain<AppointmentT[]>(await Appointment.find({ customerId: c._id }).sort({ date: -1, start: -1 }).limit(50).lean());

  const done = appts.filter((a) => a.status === "completed").length;
  const cancelled = appts.filter((a) => a.status === "cancelled").length;
  const next = [...appts].reverse().find((a) => a.date >= ctx.today && a.status === "confirmed");

  return (
    <>
      <PageHeader title={c.name} subtitle={formatPhone(c.phone)} backHref="/admin/clientes" />
      <Content>
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
          {c.phoneVerifiedAt ? (
            <Chip size="small" icon={<VerifiedRounded sx={{ fontSize: 16 }} />} label="WhatsApp verificado" sx={{ bgcolor: C.availBg, color: C.availFg, "& .MuiChip-icon": { color: C.availFg } }} />
          ) : (
            <Chip size="small" label="Cadastrado pelo negócio" sx={{ bgcolor: C.fullBg, color: C.text2 }} />
          )}
          {c.blocked && <Chip size="small" label={c.blockedReason || "Bloqueado"} sx={{ bgcolor: C.dangerBg, color: C.dangerFg }} />}
        </Stack>

        <Stack direction="row" spacing={1}>
          {[
            { n: done, l: "atendimentos", fg: C.text },
            { n: c.noShows, l: "faltas", fg: c.noShows ? C.dangerFg : C.text },
            { n: cancelled, l: "cancelamentos", fg: C.text },
          ].map((x) => (
            <Paper key={x.l} variant="outlined" sx={{ flex: 1, py: 1.5, textAlign: "center", borderRadius: 4 }}>
              <Typography sx={{ fontSize: 20, fontWeight: 700, color: x.fg }}>{x.n}</Typography>
              <Typography sx={{ fontSize: 12, color: C.text2 }}>{x.l}</Typography>
            </Paper>
          ))}
        </Stack>

        {next && (
          <Paper sx={{ p: 2, bgcolor: C.soft, borderRadius: 4 }}>
            <Typography sx={{ fontSize: 12, color: C.primary, fontWeight: 500 }}>Próximo agendamento</Typography>
            <Typography sx={{ fontWeight: 700, color: C.primary }}>{shortDate(next.date)} · {toHHMM(next.start)} · {next.serviceName}</Typography>
          </Paper>
        )}

        <SectionTitle>Histórico</SectionTitle>
        <ListCard>
          {appts.length === 0 && <EmptyState>Sem agendamentos.</EmptyState>}
          {appts.map((a) => {
            const pro = ctx.pros.find((p) => p._id === a.professionalId);
            return (
              <Row key={a._id} href={`/admin/agendamentos/${a._id}`}>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="h3" noWrap>{a.serviceName}</Typography>
                  <Typography variant="body2" color="text.secondary" noWrap>
                    {shortDate(a.date)} · {toHHMM(a.start)}{pro && ctx.pros.length > 1 ? ` · ${pro.name.split(" ")[0]}` : ""}
                  </Typography>
                </Box>
                <StatusChip status={a.status} />
              </Row>
            );
          })}
        </ListCard>

        <a href={whatsappLink(c.phone)} target="_blank" rel="noreferrer">
          <Button fullWidth variant="outlined" sx={{ height: 48 }}>Chamar no WhatsApp</Button>
        </a>
        <form action={toggleCustomerBlockAction}>
          <input type="hidden" name="id" value={c._id} />
          <InlineSubmitButton fullWidth variant={c.blocked ? "contained" : "outlined"} color={c.blocked ? "primary" : "error"} sx={{ height: 48 }}>
            {c.blocked ? "Desbloquear cliente" : "Bloquear cliente"}
          </InlineSubmitButton>
        </form>
        <Box>
          <Typography variant="body2" color="text.secondary">
            Cliente bloqueado não consegue agendar online nem ser encaixado pelo painel.
          </Typography>
        </Box>
      </Content>
    </>
  );
}
