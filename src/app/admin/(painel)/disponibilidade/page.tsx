import NextLink from "next/link";
import { Box, Button, Paper, Typography } from "@mui/material";
import TuneRounded from "@mui/icons-material/TuneRounded";
import { Content, EmptyState, ListCard, PageHeader, Row, SectionTitle } from "@/components/ui";
import { ProSelect } from "@/components/client";
import { loadContext, pickPro } from "@/lib/data";
import { DayOverride } from "@/lib/models";
import { plain } from "@/lib/format";
import { shortDate } from "@/lib/dates";
import { C } from "@/lib/colors";
import type { OverrideT } from "@/lib/types";
import WeeklyForm from "./WeeklyForm";
import GoToDay from "./GoToDay";

export default async function DisponibilidadePage({ searchParams }: { searchParams: Promise<{ pro?: string }> }) {
  const sp = await searchParams;
  const ctx = await loadContext();
  const pro = pickPro(ctx, sp.pro);
  const r = ctx.business.rules;

  if (!pro) {
    return (
      <>
        <PageHeader title="Horários" />
        <Content>
          <Paper variant="outlined" sx={{ p: 2.5 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Cadastre uma profissional para definir horários.</Typography>
            <NextLink href="/admin/equipe/novo"><Button variant="contained">Adicionar profissional</Button></NextLink>
          </Paper>
        </Content>
      </>
    );
  }

  const overrides = plain<OverrideT[]>(
    await DayOverride.find({ businessId: ctx.business._id, professionalId: pro._id, date: { $gte: ctx.today } }).sort({ date: 1 }).limit(10).lean(),
  );

  return (
    <>
      <PageHeader title="Disponibilidade" subtitle="Horário semanal · vale para todas as semanas" />
      <Content>
        <ProSelect pros={ctx.activePros} value={pro._id} />
        {!pro.active && (
          <Typography variant="body2" sx={{ color: C.fewFg }}>
            {pro.name} está marcada como “não atende”. Os horários abaixo ficam guardados, mas não aparecem na agenda.
          </Typography>
        )}
        <WeeklyForm key={pro._id} professionalId={pro._id} weekly={pro.weekly} />

        <SectionTitle>Exceções por data (folga, horário especial, bloqueios)</SectionTitle>
        <GoToDay proId={pro._id} min={ctx.today} />
        <ListCard>
          {overrides.length === 0 && <EmptyState>Nenhuma exceção nos próximos dias.</EmptyState>}
          {overrides.map((o) => (
            <Row key={o._id} href={`/admin/disponibilidade/${o.date}?pro=${pro._id}`}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h3">{shortDate(o.date)}</Typography>
                <Typography variant="body2" color="text.secondary">
                  {o.closed ? "Fechado" : o.start ? `Horário especial ${o.start}–${o.end}` : "Horário normal"}
                  {o.blocked.length ? ` · ${o.blocked.length} bloqueio(s)` : ""}
                </Typography>
              </Box>
            </Row>
          ))}
        </ListCard>

        <SectionTitle>Regras (valem para o negócio todo)</SectionTitle>
        <ListCard>
          <Row href="/admin/regras">
            <Box sx={{ width: 40, height: 40, borderRadius: "12px", bgcolor: C.soft, color: C.primary, display: "grid", placeItems: "center" }}>
              <TuneRounded fontSize="small" />
            </Box>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h3">Regras de agendamento e segurança</Typography>
              <Typography variant="body2" color="text.secondary">
                Blocos de {r.slotIntervalMin} min · {r.breakStart ? `pausa ${r.breakStart}–${r.breakEnd}` : "sem pausa"} · até {r.maxFutureBookingsPerCustomer} por cliente
              </Typography>
            </Box>
          </Row>
        </ListCard>
      </Content>
    </>
  );
}
