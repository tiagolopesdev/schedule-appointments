import NextLink from "next/link";
import { Box, Button, Chip, Typography } from "@mui/material";
import { Content, EmptyState, ListCard, PageHeader, ProAvatar, Row } from "@/shared/components/ui";
import { loadContext } from "@/modules/admin/data/context";
import { WEEKDAYS_SHORT } from "@/shared/utils/dates";
import { C } from "@/shared/theme/colors";

export default async function EquipePage() {
  const ctx = await loadContext();
  return (
    <>
      <PageHeader title="Equipe" subtitle={`${ctx.business.name} · ${ctx.activePros.length} atendendo`} />
      <Content>
        <Box sx={{ bgcolor: C.soft, color: C.primary, borderRadius: "12px", px: 1.5, py: 1.25 }}>
          <Typography sx={{ fontSize: 12, fontWeight: 500 }}>
            Por enquanto as profissionais não têm login: você gerencia a agenda de todas.
          </Typography>
        </Box>
        <ListCard>
          {ctx.pros.length === 0 && <EmptyState>Ninguém na equipe ainda.</EmptyState>}
          {ctx.pros.map((p) => {
            const isMe = p.userId === ctx.session.userId;
            const services = ctx.services.filter((s) => s.professionalIds.includes(p._id)).length;
            const days = p.weekly.filter((w) => w.enabled).map((w) => WEEKDAYS_SHORT[w.weekday]).join(", ");
            return (
              <Row key={p._id} href={`/admin/equipe/${p._id}`}>
                <ProAvatar name={p.name} color={p.color} size={44} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                    <Typography variant="h3" noWrap>{p.name}</Typography>
                    {isMe && <Chip size="small" label="Você · Dona" sx={{ height: 20, fontSize: 11, bgcolor: C.soft, color: C.primary }} />}
                  </Box>
                  <Typography variant="body2" color="text.secondary" noWrap>
                    {p.active ? `${services} serviço${services === 1 ? "" : "s"} · ${days || "sem dias"}` : "Não atende clientes"}
                  </Typography>
                </Box>
              </Row>
            );
          })}
        </ListCard>
        <NextLink href="/admin/equipe/novo">
          <Button variant="contained" size="large" fullWidth>+ Adicionar profissional</Button>
        </NextLink>
      </Content>
    </>
  );
}
