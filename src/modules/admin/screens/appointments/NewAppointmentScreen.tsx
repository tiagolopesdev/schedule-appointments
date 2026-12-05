import NextLink from "next/link";
import { Button, Paper, Typography } from "@mui/material";
import { Content, PageHeader } from "@/shared/components/ui";
import { loadContext } from "@/modules/admin/data/context";
import { isValidISODate } from "@/shared/utils/dates";
import NewAppointmentForm from "@/modules/admin/screens/appointments/NewAppointmentForm";

type SP = Promise<{ data?: string; pro?: string }>;

export default async function NovoAgendamentoPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const ctx = await loadContext();
  const date = sp.data && isValidISODate(sp.data) && sp.data >= ctx.today ? sp.data : ctx.today;
  const services = ctx.services.filter((s) => s.professionalIds.some((id) => ctx.activePros.some((p) => p._id === id)));

  return (
    <>
      <PageHeader title="Novo agendamento" subtitle="Encaixe feito pelo próprio negócio" backHref={`/admin?dia=${date}`} />
      <Content>
        {services.length === 0 ? (
          <Paper variant="outlined" sx={{ p: 2.5 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Cadastre pelo menos um serviço com uma profissional em “Quem realiza”.
            </Typography>
            <NextLink href="/admin/servicos/novo"><Button variant="contained">Novo serviço</Button></NextLink>
          </Paper>
        ) : (
          <NewAppointmentForm
            services={services.map((s) => ({ _id: s._id, name: s.name, durationMin: s.durationMin, priceCents: s.priceCents, professionalIds: s.professionalIds }))}
            pros={ctx.activePros.map((p) => ({ _id: p._id, name: p.name, color: p.color }))}
            defaultDate={date}
            defaultPro={sp.pro}
            minDate={ctx.today}
          />
        )}
      </Content>
    </>
  );
}
