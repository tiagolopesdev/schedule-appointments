import NextLink from "next/link";
import { Box, Button, IconButton, Paper, Stack, Typography } from "@mui/material";
import AddRounded from "@mui/icons-material/AddRounded";
import LogoutRounded from "@mui/icons-material/LogoutRounded";
import MonthCalendar from "@/shared/components/MonthCalendar";
import { Content, EmptyState, LinkChips, ListCard, PageHeader, Row, SectionTitle } from "@/shared/components/ui";
import { StatusChip } from "@/modules/admin/components/StatusChip";
import { dayCounts, dayStatus, loadDayData } from "@/domain/availability/queries";
import { loadContext } from "@/modules/admin/data/context";
import { isValidISODate, monthDates, monthOf, shiftMonth, shortDate, toHHMM, weekRange } from "@/shared/utils/dates";
import { Customer } from "@/domain/models";
import { plain } from "@/shared/utils/format";
import { C } from "@/shared/theme/colors";
import type { CustomerT } from "@/domain/types";
import type { DayStatus } from "@/domain/availability/engine";
import { logoutAction } from "@/modules/admin/auth/actions";
import { PendingRegion } from "@/shared/components/navigation-feedback";
import { InstallPrompt } from "@/shared/components/pwa";

type SP = Promise<{ mes?: string; dia?: string; pro?: string }>;

export default async function AgendaPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const ctx = await loadContext();
  const { business, activePros, today } = ctx;

  const proFilter = activePros.find((p) => p._id === sp.pro) ? sp.pro! : "all";
  const shownPros = proFilter === "all" ? activePros : activePros.filter((p) => p._id === proFilter);
  const day = sp.dia && isValidISODate(sp.dia) ? sp.dia : today;
  const month = sp.mes && /^\d{4}-\d{2}$/.test(sp.mes) ? sp.mes : monthOf(day);

  const href = (o: { mes?: string; dia?: string; pro?: string }) => {
    const p = new URLSearchParams();
    p.set("mes", o.mes ?? month);
    p.set("dia", o.dia ?? day);
    if ((o.pro ?? proFilter) !== "all") p.set("pro", o.pro ?? proFilter);
    return `/admin?${p.toString()}`;
  };

  const week = weekRange(today);
  const [monthC, weekC, dayData] = await Promise.all([
    dayCounts(business, shownPros, monthDates(month)),
    dayCounts(business, activePros, week),
    loadDayData(business._id, shownPros.map((p) => p._id), [day]),
  ]);
  const statuses: Record<string, DayStatus> = {};
  for (const d of monthDates(month)) statuses[d] = dayStatus(d, today, business, monthC[d]);

  const todayCount = (await loadDayData(business._id, activePros.map((p) => p._id), [today])).appts.filter((a) => a.status !== "cancelled").length;
  const wk = Object.values(weekC).reduce((acc, c) => ({ open: acc.open + c.total - c.blocked, booked: acc.booked + c.booked }), { open: 0, booked: 0 });
  const occupancy = wk.open ? Math.round((wk.booked / wk.open) * 100) : 0;

  const appts = dayData.appts.filter((a) => a.status !== "hold" || (a.holdExpiresAt && new Date(a.holdExpiresAt) > new Date()));
  const customers = plain<CustomerT[]>(await Customer.find({ _id: { $in: appts.map((a) => a.customerId) } }).lean());
  const dc = (await dayCounts(business, shownPros, [day]))[day];
  const firstPro = shownPros[0];

  return (
    <>
      <PageHeader
        title={business.name}
        subtitle="Painel do negócio"
        action={
          <Stack direction="row" spacing={1}>
            <form action={logoutAction}>
              <IconButton type="submit" aria-label="Sair" sx={{ border: `1px solid ${C.border}`, bgcolor: C.surface }}>
                <LogoutRounded fontSize="small" />
              </IconButton>
            </form>
            <NextLink href={`/admin/agendamentos/novo?data=${day}${proFilter !== "all" ? `&pro=${proFilter}` : ""}`} aria-label="Novo agendamento">
              <Box sx={{ width: 40, height: 40, borderRadius: "50%", bgcolor: C.primary, color: "#fff", display: "grid", placeItems: "center" }}>
                <AddRounded />
              </Box>
            </NextLink>
          </Stack>
        }
      />
      <Content>
        {activePros.length === 0 ? (
          <Paper variant="outlined" sx={{ p: 2.5 }}>
            <Typography variant="h3" gutterBottom>Comece pela equipe</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Cadastre quem atende (pode ser você) para a agenda começar a funcionar.
            </Typography>
            <NextLink href="/admin/equipe/novo"><Button variant="contained">Adicionar profissional</Button></NextLink>
          </Paper>
        ) : null}

        <Stack direction="row" spacing={1.25}>
          <Paper sx={{ flex: 1, p: 1.75, bgcolor: C.primary, color: "#fff", borderRadius: 1 }}>
            <Typography sx={{ fontSize: 12, opacity: 0.85 }}>Hoje</Typography>
            <Typography sx={{ fontSize: 20, fontWeight: 700 }}>{todayCount} {todayCount === 1 ? "cliente" : "clientes"}</Typography>
          </Paper>
          <Paper variant="outlined" sx={{ flex: 1, p: 1.75, borderRadius: 1 }}>
            <Typography sx={{ fontSize: 12, color: C.text2 }}>Ocupação (semana)</Typography>
            <Typography sx={{ fontSize: 20, fontWeight: 700 }}>{occupancy}%</Typography>
          </Paper>
        </Stack>

        <InstallPrompt
          id="admin"
          title="Instale o painel no celular"
          description="Abra a agenda direto da tela inicial, como um aplicativo."
        />

        <NextLink href={`/${business.slug}`} target="_blank">
          <Paper variant="outlined" sx={{ px: 2, py: 1.25, display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 12, color: C.text2 }}>Link para seus clientes agendarem</Typography>
              <Typography sx={{ fontSize: 14, fontWeight: 600, color: C.primary }} noWrap>/{business.slug}</Typography>
            </Box>
            <Typography sx={{ fontSize: 13, fontWeight: 600, color: C.primary }}>Abrir</Typography>
          </Paper>
        </NextLink>

        {activePros.length > 1 && (
          <LinkChips
            items={[
              { label: "Todas", href: href({ pro: "all" }), active: proFilter === "all" },
              ...activePros.map((p) => ({ label: p.name.split(" ")[0], href: href({ pro: p._id }), active: proFilter === p._id, color: p.color })),
            ]}
          />
        )}

        <MonthCalendar
          month={month}
          statuses={statuses}
          selected={day}
          hrefForDay={(d) => href({ dia: d, mes: month })}
          prevHref={href({ mes: shiftMonth(month, -1) })}
          nextHref={href({ mes: shiftMonth(month, 1) })}
        />

        <PendingRegion label="Carregando agenda…">
          <Stack spacing={2}>
        <SectionTitle
          action={
            firstPro && (
              <NextLink href={`/admin/disponibilidade/${day}?pro=${firstPro._id}`}>
                <Typography sx={{ fontSize: 13, fontWeight: 600, color: C.primary }}>Editar dia</Typography>
              </NextLink>
            )
          }
        >
          {shortDate(day)} · {dc ? `${dc.booked} de ${dc.total - dc.blocked} horários ocupados` : "sem expediente"}
        </SectionTitle>

        <ListCard>
          {appts.length === 0 && <EmptyState>Nenhum agendamento neste dia.</EmptyState>}
          {appts.map((a) => {
            const pro = activePros.find((p) => p._id === a.professionalId) ?? ctx.pros.find((p) => p._id === a.professionalId);
            const cust = customers.find((c) => c._id === a.customerId);
            return (
              <Row key={a._id} href={`/admin/agendamentos/${a._id}`}>
                <Box sx={{ width: 4, alignSelf: "stretch", borderRadius: 2, bgcolor: pro?.color ?? C.primary, opacity: a.status === "cancelled" ? 0.3 : 1 }} />
                <Typography sx={{ width: 48, fontWeight: 700, color: a.status === "cancelled" ? C.muted : C.primary }}>{toHHMM(a.start)}</Typography>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="h3" noWrap sx={{ textDecoration: a.status === "cancelled" ? "line-through" : "none" }}>{cust?.name ?? "Cliente"}</Typography>
                  <Typography variant="body2" color="text.secondary" noWrap>
                    {a.serviceName}{activePros.length > 1 && pro ? ` · ${pro.name.split(" ")[0]}` : ""}
                  </Typography>
                </Box>
                {a.status !== "confirmed" && <StatusChip status={a.status} />}
              </Row>
            );
          })}
        </ListCard>
          </Stack>
        </PendingRegion>
      </Content>
    </>
  );
}
