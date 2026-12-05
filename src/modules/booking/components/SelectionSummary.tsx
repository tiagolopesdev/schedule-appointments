import NextLink from "next/link";
import { Box, Stack, Typography } from "@mui/material";
import ContentCutRounded from "@mui/icons-material/ContentCutRounded";
import { C } from "@/shared/theme/colors";
import { durationLabel, formatMoney } from "@/shared/utils/format";
import { ProAvatar } from "@/shared/components/ui";

/** Faixa com os serviços (e a profissional) escolhidos, com links para trocar. */
export default function SelectionSummary(props: {
  selection: { name: string; durationMin: number; priceCents: number; items?: { name: string; durationMin: number }[] };
  pro?: { name: string; color: string };
  changeServicesHref?: string;
  changeProHref?: string;
}) {
  const items = props.selection.items ?? [];
  return (
    <Box sx={{ bgcolor: C.soft, borderRadius: "14px", px: 1.75, py: 1.25, color: C.primary }}>
      {items.length > 1 ? (
        <Stack spacing={0.5}>
          {items.map((it, i) => (
            <Stack key={i} direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
              <ContentCutRounded sx={{ fontSize: 16 }} />
              <Typography sx={{ flex: 1, fontSize: 14, fontWeight: 600 }} noWrap>{it.name}</Typography>
              <Typography sx={{ fontSize: 13 }}>{durationLabel(it.durationMin)}</Typography>
            </Stack>
          ))}
          <Stack direction="row" sx={{ justifyContent: "space-between", pt: 0.5, borderTop: `1px solid ${C.primary}22` }}>
            <Typography sx={{ fontSize: 13, fontWeight: 600 }}>Total · {durationLabel(props.selection.durationMin)}</Typography>
            <Typography sx={{ fontSize: 13, fontWeight: 700 }}>{formatMoney(props.selection.priceCents)}</Typography>
          </Stack>
        </Stack>
      ) : (
        <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
          <ContentCutRounded sx={{ fontSize: 18 }} />
          <Typography sx={{ flex: 1, fontWeight: 600, fontSize: 14 }} noWrap>{props.selection.name}</Typography>
          <Typography sx={{ fontSize: 13, fontWeight: 500, flexShrink: 0 }}>
            {durationLabel(props.selection.durationMin)} · {formatMoney(props.selection.priceCents)}
          </Typography>
        </Stack>
      )}
      {props.changeServicesHref && (
        <NextLink href={props.changeServicesHref}>
          <Typography sx={{ fontSize: 13, fontWeight: 600, textDecoration: "underline", pt: 0.75 }}>Alterar serviços</Typography>
        </NextLink>
      )}
      {props.pro && (
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", pt: 1 }}>
          <ProAvatar name={props.pro.name} color={props.pro.color} size={22} />
          <Typography sx={{ flex: 1, fontSize: 13 }}>com {props.pro.name}</Typography>
          {props.changeProHref && (
            <NextLink href={props.changeProHref}>
              <Typography sx={{ fontSize: 13, fontWeight: 600, textDecoration: "underline" }}>Trocar</Typography>
            </NextLink>
          )}
        </Stack>
      )}
    </Box>
  );
}
