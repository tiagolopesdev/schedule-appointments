"use client";

import { useActionState, useState } from "react";
import NextLink from "next/link";
import { Box, Checkbox, FormControlLabel, Paper, Stack, Switch, TextField, Typography } from "@mui/material";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import { saveProfessionalAction } from "@/modules/admin/actions/team";
import { FormMessage, SubmitButton } from "@/shared/components/form";
import { C, PRO_COLORS } from "@/shared/theme/colors";
import { durationLabel, formatPhone } from "@/shared/utils/format";
import type { ProfessionalT } from "@/domain/types";

export default function ProfessionalForm(props: {
  pro?: ProfessionalT;
  isMe: boolean;
  services: { _id: string; name: string; durationMin: number }[];
  selectedServiceIds: string[];
  usedColors: string[];
}) {
  const p = props.pro;
  const [state, action] = useActionState(saveProfessionalAction, undefined);
  const [color, setColor] = useState(p?.color ?? PRO_COLORS.find((c) => !props.usedColors.includes(c)) ?? PRO_COLORS[0]);
  const [name, setName] = useState(p?.name ?? "");

  return (
    <form action={action}>
      {p && <input type="hidden" name="id" value={p._id} />}
      <input type="hidden" name="color" value={color} />
      <Stack spacing={2.25}>
        <FormMessage state={state} />
        <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
          <Box sx={{ width: 64, height: 64, borderRadius: "50%", bgcolor: color, color: "#fff", display: "grid", placeItems: "center", fontSize: 26, fontWeight: 700, flexShrink: 0 }}>
            {(name.trim()[0] ?? "?").toUpperCase()}
          </Box>
          <TextField name="name" label="Nome" required value={name} onChange={(e) => setName(e.target.value)} />
        </Stack>
        <TextField name="phone" label="WhatsApp (com DDD)" inputMode="tel" defaultValue={p?.phone ? formatPhone(p.phone) : ""} />

        <Stack spacing={1}>
          <Typography variant="subtitle2">Cor na agenda</Typography>
          <Stack direction="row" spacing={1.25}>
            {PRO_COLORS.map((c) => (
              <Box
                key={c}
                component="button"
                type="button"
                aria-label={`Cor ${c}`}
                onClick={() => setColor(c)}
                sx={{ width: 34, height: 34, borderRadius: "50%", bgcolor: c, cursor: "pointer", border: "3px solid", borderColor: color === c ? C.text : "transparent", outline: `2px solid ${C.surface}`, outlineOffset: -5 }}
              />
            ))}
          </Stack>
        </Stack>

        <Paper variant="outlined" sx={{ px: 2, py: 1.25 }}>
          <Stack direction="row" sx={{ alignItems: "center" }}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h3">Atende clientes</Typography>
              <Typography variant="body2" color="text.secondary">
                {props.isMe ? "Você também aparece na agenda para agendamento" : "Aparece na agenda para agendamento"}
              </Typography>
            </Box>
            <Switch name="active" defaultChecked={p?.active ?? true} />
          </Stack>
        </Paper>

        <Stack spacing={0.5}>
          <Typography variant="subtitle2">Serviços que realiza</Typography>
          {props.services.length === 0 ? (
            <Typography variant="body2" color="text.secondary">Cadastre serviços na aba Serviços.</Typography>
          ) : (
            <Paper variant="outlined" sx={{ px: 1, py: 0.5 }}>
              {props.services.map((s) => (
                <FormControlLabel
                  key={s._id}
                  sx={{ display: "flex", m: 0 }}
                  control={<Checkbox name="serviceIds" value={s._id} defaultChecked={props.selectedServiceIds.includes(s._id)} />}
                  label={<Typography sx={{ fontSize: 14 }}>{s.name} <Typography component="span" variant="body2" color="text.secondary">· {durationLabel(s.durationMin)}</Typography></Typography>}
                />
              ))}
            </Paper>
          )}
        </Stack>

        {p && (
          <NextLink href={`/admin/disponibilidade?pro=${p._id}`}>
            <Paper variant="outlined" sx={{ px: 2, py: 1.5, display: "flex", alignItems: "center" }}>
              <Box sx={{ flex: 1 }}>
                <Typography variant="h3">Horário de atendimento</Typography>
                <Typography variant="body2" color="text.secondary">Dias, horários, folgas e bloqueios</Typography>
              </Box>
              <ChevronRightRounded sx={{ color: C.muted }} />
            </Paper>
          </NextLink>
        )}

        <SubmitButton>{p ? "Salvar alterações" : "Adicionar profissional"}</SubmitButton>
      </Stack>
    </form>
  );
}
