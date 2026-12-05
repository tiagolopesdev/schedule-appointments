import NextLink from "next/link";
import { notFound } from "next/navigation";
import { Box, Button, Stack, Typography } from "@mui/material";
import LockOutlined from "@mui/icons-material/LockOutlined";
import { Content, EmptyState, ListCard, PageHeader, SectionTitle } from "@/shared/components/ui";
import { ProSelect } from "@/modules/admin/components/ProSelect";
import { loadContext, pickPro } from "@/modules/admin/data/context";
import { loadDayData } from "@/domain/availability/queries";
import { daySlots } from "@/domain/availability/engine";
import { isValidISODate, longDate, toHHMM, weekdayOf } from "@/shared/utils/dates";
import { Customer } from "@/domain/models";
import { plain } from "@/shared/utils/format";
import { C } from "@/shared/theme/colors";
import type { CustomerT } from "@/domain/types";
import { resetDayAction, toggleBlockAction } from "@/modules/admin/actions/availability";
import DayForm from "@/modules/admin/screens/availability/DayForm";
import { PendingRegion } from "@/shared/components/navigation-feedback";
import { InlineSubmitButton } from "@/shared/components/form";

export default async function EditarDiaPage({ params, searchParams }: { params: Promise<{ data: string }>; searchParams: Promise<{ pro?: string }> }) {
  const { data: date } = await params;
  const sp = await searchParams;
  if (!isValidISODate(date)) notFound();
  const ctx = await loadContext();
  const pro = pickPro(ctx, sp.pro);
  if (!pro) notFound();

  const { appts, overrides } = await loadDayData(ctx.business._id, [pro._id], [date]);
  const override = overrides[0] ?? null;
  const slots = daySlots({ weekday: weekdayOf(date), weekly: pro.weekly, override, rules: ctx.business.rules, appointments: appts });
  const customers = plain<CustomerT[]>(await Customer.find({ _id: { $in: appts.map((a) => a.customerId) } }).lean());
  const weekly = pro.weekly.find((w) => w.weekday === weekdayOf(date));
  const defaultLabel = weekly?.enabled ? `${weekly.start} – ${weekly.end}` : "fechado";
  const count = { free: 0, booked: 0, blocked: 0 };
  slots.forEach((s) => count[s.status]++);

  return (
    <>
      <PageHeader title={longDate(date)} subtitle={`${pro.name} · exceções só deste dia`} backHref={`/admin/disponibilidade?pro=${pro._id}`} />
      <Content>
        <ProSelect pros={ctx.activePros} value={pro._id} label="Profissional" />
        <DayForm
          key={`${pro._id}-${date}-${override?._id ?? "none"}`}
          professionalId={pro._id}
          date={date}
          open={!override?.closed}
          custom={Boolean(override?.start)}
          start={override?.start ?? weekly?.start ?? "09:00"}
          end={override?.end ?? weekly?.end ?? "18:00"}
          defaultLabel={defaultLabel}
        />

        <Stack direction="row" spacing={1}>
          {[
            { n: count.free, l: "livres", bg: C.availBg, fg: C.availFg },
            { n: count.booked, l: "reservados", bg: C.soft, fg: C.primary },
            { n: count.blocked, l: "bloqueados", bg: C.fullBg, fg: C.text2 },
          ].map((x) => (
            <Box key={x.l} sx={{ flex: 1, bgcolor: x.bg, color: x.fg, borderRadius: "10px", py: 1, textAlign: "center" }}>
              <Typography component="span" sx={{ fontWeight: 700 }}>{x.n}</Typography>{" "}
              <Typography component="span" sx={{ fontSize: 12, fontWeight: 500 }}>{x.l}</Typography>
            </Box>
          ))}
        </Stack>

        <PendingRegion label="Carregando horários…">
          <Stack spacing={2}>
        <SectionTitle>Horários do dia</SectionTitle>
        <ListCard>
          {slots.length === 0 && <EmptyState>Sem expediente neste dia.</EmptyState>}
          {slots.map((s) => {
            const hh = toHHMM(s.time);
            const appt = s.appointmentId ? appts.find((a) => a._id === s.appointmentId) : undefined;
            const cust = appt ? customers.find((c) => c._id === appt.customerId) : undefined;
            const label = s.status === "booked" ? "Reservado" : s.status === "free" ? "Livre" : "Bloqueado";
            const color = s.status === "booked" ? C.primary : s.status === "free" ? C.availFg : C.fullFg;
            const body = (
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", px: 2, py: 1.25, minHeight: 52 }}>
                <Typography sx={{ width: 52, fontWeight: 700, color: s.status === "blocked" ? C.muted : C.text }}>{hh}</Typography>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontSize: 13, fontWeight: 600, color }}>{label}</Typography>
                  {appt && <Typography variant="body2" color="text.secondary" noWrap>{cust?.name ?? "Cliente"} · {appt.serviceName}</Typography>}
                </Box>
                {s.status !== "booked" && (
                  <form action={toggleBlockAction}>
                    <input type="hidden" name="professionalId" value={pro._id} />
                    <input type="hidden" name="date" value={date} />
                    <input type="hidden" name="time" value={hh} />
                    {s.status === "free" ? (
                      <InlineSubmitButton size="small" color="inherit" startIcon={<LockOutlined fontSize="small" />} sx={{ color: C.text2 }}>Bloquear</InlineSubmitButton>
                    ) : (
                      <InlineSubmitButton size="small">Liberar</InlineSubmitButton>
                    )}
                  </form>
                )}
              </Stack>
            );
            return appt ? <NextLink key={s.time} href={`/admin/agendamentos/${appt._id}`} style={{ display: "block" }}>{body}</NextLink> : <div key={s.time}>{body}</div>;
          })}
        </ListCard>
          </Stack>
        </PendingRegion>

        <NextLink href={`/admin/agendamentos/novo?data=${date}&pro=${pro._id}`}>
          <Button variant="outlined" fullWidth sx={{ height: 48 }}>Encaixar agendamento neste dia</Button>
        </NextLink>
        {override && (
          <form action={resetDayAction}>
            <input type="hidden" name="professionalId" value={pro._id} />
            <input type="hidden" name="date" value={date} />
            <InlineSubmitButton color="inherit" fullWidth sx={{ color: C.text2 }}>Desfazer exceções deste dia</InlineSubmitButton>
          </form>
        )}
      </Content>
    </>
  );
}
