import NextLink from "next/link";
import { Box, Button, Stack, Typography } from "@mui/material";
import ContentCutRounded from "@mui/icons-material/ContentCutRounded";
import VisibilityOffOutlined from "@mui/icons-material/VisibilityOffOutlined";
import { Content, EmptyState, ListCard, PageHeader } from "@/shared/components/ui";
import { loadContext } from "@/modules/admin/data/context";
import { durationLabel, formatMoney } from "@/shared/utils/format";
import { C } from "@/shared/theme/colors";
import VisibleToggle from "@/modules/admin/screens/services/VisibleToggle";

export default async function ServicosPage() {
  const ctx = await loadContext();
  const visible = ctx.services.filter((s) => s.visible).length;
  const hidden = ctx.services.length - visible;

  return (
    <>
      <PageHeader title="Serviços" subtitle={`${visible} ativo${visible === 1 ? "" : "s"}${hidden ? ` · ${hidden} oculto${hidden === 1 ? "" : "s"}` : ""}`} />
      <Content>
        <Box sx={{ bgcolor: C.soft, color: C.primary, borderRadius: "12px", px: 1.5, py: 1.25 }}>
          <Typography sx={{ fontSize: 12, fontWeight: 500 }}>A duração define quantos horários o serviço ocupa na agenda.</Typography>
        </Box>
        <ListCard>
          {ctx.services.length === 0 && <EmptyState>Nenhum serviço cadastrado ainda.</EmptyState>}
          {ctx.services.map((s) => {
            const who = ctx.pros.filter((p) => s.professionalIds.includes(p._id)).map((p) => p.name.split(" ")[0]);
            return (
              <Stack key={s._id} direction="row" spacing={1.5} sx={{ alignItems: "center", pl: 2, pr: 1, py: 1.25 }}>
                <NextLink href={`/admin/servicos/${s._id}`} style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", gap: 12 }}>
                  <Box sx={{ width: 40, height: 40, flexShrink: 0, borderRadius: "12px", bgcolor: s.visible ? C.soft : C.fullBg, color: s.visible ? C.primary : C.fullFg, display: "grid", placeItems: "center" }}>
                    {s.visible ? <ContentCutRounded fontSize="small" /> : <VisibilityOffOutlined fontSize="small" />}
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="h3" noWrap sx={{ color: s.visible ? C.text : C.muted }}>{s.name}</Typography>
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {durationLabel(s.durationMin)} · {formatMoney(s.priceCents)}{who.length ? ` · ${who.join(", ")}` : " · sem profissional"}
                    </Typography>
                  </Box>
                </NextLink>
                <VisibleToggle id={s._id} visible={s.visible} />
              </Stack>
            );
          })}
        </ListCard>
        <NextLink href="/admin/servicos/novo">
          <Button variant="contained" size="large" fullWidth>+ Novo serviço</Button>
        </NextLink>
      </Content>
    </>
  );
}
