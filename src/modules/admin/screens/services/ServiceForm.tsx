"use client";

import { useActionState, useState } from "react";
import { Avatar, Box, Chip, InputAdornment, Paper, Stack, Switch, TextField, Typography } from "@mui/material";
import CheckRounded from "@mui/icons-material/CheckRounded";
import { saveServiceAction } from "@/modules/admin/actions/services";
import { FormMessage, SubmitButton } from "@/shared/components/form";
import { C } from "@/shared/theme/colors";
import type { ServiceT } from "@/domain/types";

const DURATIONS = [15, 30, 45, 60, 90];

function ChipOption({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <Chip
      clickable
      onClick={onClick}
      label={label}
      sx={{ height: 38, borderRadius: "10px", bgcolor: on ? C.primary : C.surface, color: on ? "#fff" : C.text, border: `1px solid ${on ? C.primary : C.border}`, "&:hover": { bgcolor: on ? C.primary : C.soft } }}
    />
  );
}

export default function ServiceForm(props: {
  service?: ServiceT;
  pros: { _id: string; name: string; color: string; active: boolean }[];
  categories: string[];
  slotIntervalMin: number;
}) {
  const s = props.service;
  const [state, action] = useActionState(saveServiceAction, undefined);
  const [duration, setDuration] = useState<number>(s?.durationMin ?? 30);
  const [customDuration, setCustomDuration] = useState(s ? !DURATIONS.includes(s.durationMin) : false);
  const [category, setCategory] = useState(s?.category ?? "");
  const [who, setWho] = useState<string[]>(s?.professionalIds ?? (props.pros.length === 1 ? [props.pros[0]._id] : []));
  const blocks = Math.ceil(duration / props.slotIntervalMin);

  return (
    <form action={action}>
      {s && <input type="hidden" name="id" value={s._id} />}
      <input type="hidden" name="durationMin" value={duration} />
      <input type="hidden" name="category" value={category} />
      {who.map((id) => <input key={id} type="hidden" name="professionalIds" value={id} />)}
      <Stack spacing={2.25}>
        <FormMessage state={state} />
        <TextField name="name" label="Nome do serviço" required defaultValue={s?.name} />
        <TextField name="description" label="Descrição (aparece para o cliente)" multiline minRows={2} defaultValue={s?.description} />

        <Stack spacing={1}>
          <Typography variant="subtitle2">Duração</Typography>
          <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
            {DURATIONS.map((d) => (
              <ChipOption key={d} on={!customDuration && duration === d} label={`${d} min`} onClick={() => { setCustomDuration(false); setDuration(d); }} />
            ))}
            <ChipOption on={customDuration} label="Outro" onClick={() => setCustomDuration(true)} />
          </Stack>
          {customDuration && (
            <TextField
              type="number"
              size="small"
              label="Minutos"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value) || 0)}
              slotProps={{ htmlInput: { min: 5, max: 600, step: 5 } }}
              sx={{ maxWidth: 160 }}
            />
          )}
          <Typography variant="body2" sx={{ color: C.muted }}>
            Ocupa {blocks} horário{blocks === 1 ? "" : "s"} de {props.slotIntervalMin} min na agenda
          </Typography>
        </Stack>

        <Stack direction="row" spacing={1.5}>
          <TextField
            name="price"
            label="Preço"
            inputMode="decimal"
            defaultValue={s ? (s.priceCents / 100).toFixed(2).replace(".", ",") : ""}
            slotProps={{ input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> } }}
          />
          <TextField
            name="bufferMin"
            label="Intervalo após"
            type="number"
            defaultValue={s?.bufferMin ?? 0}
            helperText="Limpeza/preparo"
            slotProps={{ input: { endAdornment: <InputAdornment position="end">min</InputAdornment> }, htmlInput: { min: 0, max: 120, step: 5 } }}
          />
        </Stack>

        <Stack spacing={1}>
          <Typography variant="subtitle2">Categoria</Typography>
          <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
            {props.categories.map((c) => (
              <ChipOption key={c} on={category === c} label={c} onClick={() => setCategory(category === c ? "" : c)} />
            ))}
          </Stack>
          <TextField size="small" label="Ou digite uma categoria" value={category} onChange={(e) => setCategory(e.target.value)} />
        </Stack>

        <Stack spacing={1}>
          <Typography variant="subtitle2">Quem realiza</Typography>
          <Stack direction="row" useFlexGap spacing={1} sx={{ flexWrap: "wrap" }}>
            {props.pros.map((p) => {
              const on = who.includes(p._id);
              return (
                <Chip
                  key={p._id}
                  clickable
                  onClick={() => setWho(on ? who.filter((x) => x !== p._id) : [...who, p._id])}
                  avatar={<Avatar sx={{ bgcolor: `${p.color} !important`, color: "#fff !important" }}>{p.name[0]}</Avatar>}
                  label={<Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>{p.name.split(" ")[0]}{on && <CheckRounded sx={{ fontSize: 16 }} />}</Box>}
                  sx={{ height: 38, borderRadius: 99, bgcolor: on ? C.soft : C.surface, color: on ? C.primary : C.text, border: `1px solid ${on ? C.primary : C.border}`, opacity: p.active ? 1 : 0.6 }}
                />
              );
            })}
          </Stack>
          <Typography variant="body2" sx={{ color: C.muted }}>Com só uma profissional, o cliente pula a etapa de escolha.</Typography>
        </Stack>

        <Paper variant="outlined" sx={{ px: 2, py: 1.25 }}>
          <Stack direction="row" sx={{ alignItems: "center" }}>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h3">Visível para clientes</Typography>
              <Typography variant="body2" color="text.secondary">Desligue para pausar sem excluir</Typography>
            </Box>
            <Switch name="visible" defaultChecked={s?.visible ?? true} />
          </Stack>
        </Paper>

        <SubmitButton>Salvar serviço</SubmitButton>
      </Stack>
    </form>
  );
}
