"use client";

import { useMemo, useState } from "react";
import NextLink from "next/link";
import { useSearchParams } from "next/navigation";
import { Box, Button, Paper, Stack, Typography } from "@mui/material";
import CheckRounded from "@mui/icons-material/CheckRounded";
import AddRounded from "@mui/icons-material/AddRounded";
import ScheduleRounded from "@mui/icons-material/ScheduleRounded";
import { C } from "@/shared/theme/colors";
import { durationLabel, formatMoney } from "@/shared/utils/format";
import { EmptyState } from "@/shared/components/ui";
import { MAX_SERVICES_PER_BOOKING, canAddService, combineServices, parseServiceIds } from "@/domain/booking/selection";
import { LinkPendingSwap } from "@/shared/components/navigation-feedback";

type Svc = {
  _id: string;
  name: string;
  description: string;
  durationMin: number;
  priceCents: number;
  bufferMin: number;
  professionalIds: string[];
};

/** Lista de serviços com seleção de até 3, e barra de resumo fixa no rodapé. */
export default function ServicePicker({ slug, services }: { slug: string; services: Svc[] }) {
  // "Alterar serviços" volta para cá com ?servicos= para manter a seleção
  const params = useSearchParams();
  const initial = (parseServiceIds(params.get("servicos")) ?? []).filter((id) => services.some((s) => s._id === id));
  const [selectedIds, setSelectedIds] = useState<string[]>(initial);
  const selected = useMemo(() => selectedIds.map((id) => services.find((s) => s._id === id)!).filter(Boolean), [selectedIds, services]);
  const combined = combineServices(selected);

  const toggle = (s: Svc) =>
    setSelectedIds((ids) => (ids.includes(s._id) ? ids.filter((x) => x !== s._id) : canAddService(selected, s) ? [...ids, s._id] : ids));

  return (
    <>
      <Paper variant="outlined" sx={{ overflow: "hidden", "& > *:not(:last-child)": { borderBottom: `1px solid ${C.border}` } }}>
        {services.length === 0 && <EmptyState>Nenhum serviço disponível para agendamento online no momento.</EmptyState>}
        {services.map((s) => {
          const on = selectedIds.includes(s._id);
          const allowed = on || canAddService(selected, s);
          const reason = !allowed
            ? selected.length >= MAX_SERVICES_PER_BOOKING
              ? `Máximo de ${MAX_SERVICES_PER_BOOKING} serviços por agendamento`
              : "Feito por outra profissional: agende separadamente"
            : null;
          return (
            <Box
              key={s._id}
              component="button"
              type="button"
              onClick={() => toggle(s)}
              disabled={!allowed}
              aria-pressed={on}
              sx={{
                display: "flex", width: "100%", alignItems: "center", gap: 1.5, px: 2, py: 1.5, textAlign: "left",
                border: 0, font: "inherit", color: "inherit", cursor: allowed ? "pointer" : "default",
                bgcolor: on ? C.soft : C.surface, opacity: allowed ? 1 : 0.55,
              }}
            >
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography variant="h3" noWrap>{s.name}</Typography>
                <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", color: C.text2 }}>
                  <ScheduleRounded sx={{ fontSize: 14 }} />
                  <Typography variant="body2">{durationLabel(s.durationMin)}</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: C.primary, pl: 1 }}>{formatMoney(s.priceCents)}</Typography>
                </Stack>
                {reason ? (
                  <Typography variant="body2" sx={{ color: C.fewFg, pt: 0.25 }}>{reason}</Typography>
                ) : s.description ? (
                  <Typography variant="body2" color="text.secondary" sx={{ pt: 0.5, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                    {s.description}
                  </Typography>
                ) : null}
              </Box>
              <Box
                sx={{
                  width: 32, height: 32, borderRadius: "50%", flexShrink: 0, display: "grid", placeItems: "center",
                  bgcolor: on ? C.primary : C.surface, color: on ? C.onPrimary : C.primary, border: `1.5px solid ${on ? C.primary : C.border}`,
                }}
              >
                {on ? <CheckRounded sx={{ fontSize: 18 }} /> : <AddRounded sx={{ fontSize: 18 }} />}
              </Box>
            </Box>
          );
        })}
      </Paper>

      {combined && (
        <Paper
          square
          sx={{ position: "sticky", bottom: 0, mx: -2.5, mt: 1, px: 2.5, py: 1.5, borderTop: `1px solid ${C.border}`, zIndex: 2 }}
        >
          <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: 13, color: C.text2 }}>
                {selected.length} serviço{selected.length > 1 ? "s" : ""} · {durationLabel(combined.durationMin)}
              </Typography>
              <Typography sx={{ fontWeight: 700, fontSize: 17 }}>{formatMoney(combined.priceCents)}</Typography>
            </Box>
            <NextLink href={`/${slug}/profissional?servicos=${selectedIds.join(",")}`}>
              <Button variant="contained" size="large" sx={{ px: 4, minWidth: 140 }}>
                <LinkPendingSwap size={20}>Continuar</LinkPendingSwap>
              </Button>
            </NextLink>
          </Stack>
        </Paper>
      )}
    </>
  );
}
