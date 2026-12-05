import NextLink from "next/link";
import { notFound, redirect } from "next/navigation";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import { Content, ListCard, PageHeader, ProAvatar, SectionTitle } from "@/shared/components/ui";
import { C } from "@/shared/theme/colors";
import { addDays, nowMinutes, shortDate, todayISO, toHHMM } from "@/shared/utils/dates";
import { serviceAvailability } from "@/domain/availability/queries";
import { parseServiceIds } from "@/domain/booking/selection";
import { getSelectionWithPros } from "@/modules/booking/data/business";
import SelectionSummary from "@/modules/booking/components/SelectionSummary";
import { LinkPendingOverlay } from "@/shared/components/navigation-feedback";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ servicos?: string }> };

// Etapa "Escolha a profissional" (/[slug]/profissional?servicos=a,b).
// Só aparece quem faz TODOS os serviços escolhidos; com uma só, pula direto para os horários.
export default async function ProfessionalScreen({ params, searchParams }: Props) {
  const { slug } = await params;
  const ids = parseServiceIds((await searchParams).servicos);
  if (!ids) notFound();
  const data = await getSelectionWithPros(slug, ids);
  if (!data) notFound();
  const { business, selection, pros } = data;
  const servicos = ids.join(",");
  const changeServicesHref = `/${slug}?servicos=${servicos}`;

  if (pros.length === 0) {
    return (
      <>
        <PageHeader title="Escolha a profissional" subtitle={business.name} backHref={changeServicesHref} />
        <Content>
          <SelectionSummary selection={selection} />
          <Paper variant="outlined" sx={{ p: 2.5 }}>
            <Stack spacing={1.5}>
              <Typography variant="h3">Esses serviços são feitos por profissionais diferentes</Typography>
              <Typography variant="body2" color="text.secondary">Agende cada um separadamente.</Typography>
              <NextLink href={changeServicesHref}><Button variant="contained" fullWidth>Alterar serviços</Button></NextLink>
            </Stack>
          </Paper>
        </Content>
      </>
    );
  }
  if (pros.length === 1) redirect(`/${slug}/horario?servicos=${servicos}&pro=${pros[0]._id}`);

  // Próximo horário livre de cada uma para a duração total (próximos 14 dias)
  const today = todayISO(business.timezone);
  const dates = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const next = await Promise.all(
    pros.map(async (p) => {
      const av = await serviceAvailability({ business, pro: p, service: selection, dates, today, nowMin: nowMinutes(business.timezone) });
      const d = dates.find((x) => av.starts[x]?.length);
      return d ? `${d === today ? "Hoje" : shortDate(d)}, ${toHHMM(av.starts[d][0])}` : null;
    }),
  );

  return (
    <>
      <PageHeader title="Escolha a profissional" subtitle={business.name} backHref={changeServicesHref} />
      <Content>
        <SelectionSummary selection={selection} changeServicesHref={changeServicesHref} />
        <SectionTitle>Quem vai atender você</SectionTitle>
        <ListCard>
          {pros.map((p, i) => (
            <NextLink key={p._id} href={`/${slug}/horario?servicos=${servicos}&pro=${p._id}`} style={{ display: "block" }}>
              <Stack direction="row" spacing={1.5} sx={{ position: "relative", alignItems: "center", px: 2, py: 1.75 }}>
                <ProAvatar name={p.name} color={p.color} size={48} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="h3">{p.name}</Typography>
                  <Typography variant="body2" sx={{ color: next[i] ? C.availFg : C.text2 }}>
                    {next[i] ? `Próximo horário: ${next[i]}` : "Sem horários nos próximos 14 dias"}
                  </Typography>
                </Box>
                <ChevronRightRounded sx={{ color: C.muted }} />
                <LinkPendingOverlay color={C.primary} />
              </Stack>
            </NextLink>
          ))}
        </ListCard>
      </Content>
    </>
  );
}
