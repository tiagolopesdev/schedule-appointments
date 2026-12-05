"use client";

import { useActionState, useState } from "react";
import { Box, Collapse, MenuItem, Paper, Stack, Switch, TextField, Typography } from "@mui/material";
import { saveRulesAction } from "@/modules/admin/actions/rules";
import { FormMessage, SubmitButton } from "@/shared/components/form";
import { C } from "@/shared/theme/colors";
import type { RulesT } from "@/domain/types";

function Line({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", px: 2, py: 1.25, minHeight: 56 }}>
      <Box sx={{ flex: 1 }}>
        <Typography sx={{ fontWeight: 500, fontSize: 14 }}>{title}</Typography>
        {hint && <Typography variant="body2" color="text.secondary">{hint}</Typography>}
      </Box>
      {children}
    </Stack>
  );
}

const cardSx = { overflow: "hidden", "& > *:not(:last-child)": { borderBottom: `1px solid ${C.border}` } };

function NumberSelect({ name, value, options, suffix }: { name: string; value: number; options: number[]; suffix: (n: number) => string }) {
  return (
    <TextField select name={name} size="small" defaultValue={value} sx={{ width: 140 }} fullWidth={false}>
      {options.map((o) => <MenuItem key={o} value={o}>{suffix(o)}</MenuItem>)}
    </TextField>
  );
}

export default function RulesForm({ rules }: { rules: RulesT }) {
  const [state, action] = useActionState(saveRulesAction, undefined);
  const [hasBreak, setHasBreak] = useState(Boolean(rules.breakStart));

  return (
    <form action={action}>
      <Stack spacing={2}>
        <Typography variant="subtitle2">Agenda</Typography>
        <Paper variant="outlined" sx={cardSx}>
          <Line title="Intervalo entre horários" hint="Tamanho de cada bloco da agenda">
            <NumberSelect name="slotIntervalMin" value={rules.slotIntervalMin} options={[10, 15, 20, 30, 60]} suffix={(n) => `${n} min`} />
          </Line>
          <Box>
            <Line title="Pausa (almoço)">
              <Switch name="hasBreak" checked={hasBreak} onChange={(e) => setHasBreak(e.target.checked)} />
            </Line>
            <Collapse in={hasBreak}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", px: 2, pb: 1.5 }}>
                <TextField name="breakStart" type="time" size="small" defaultValue={rules.breakStart ?? "12:00"} />
                <Typography color="text.secondary">até</Typography>
                <TextField name="breakEnd" type="time" size="small" defaultValue={rules.breakEnd ?? "13:00"} />
              </Stack>
            </Collapse>
          </Box>
          <Line title="Antecedência mínima" hint="Para o cliente agendar online">
            <NumberSelect name="minAdvanceHours" value={rules.minAdvanceHours} options={[0, 1, 2, 3, 6, 12, 24, 48]} suffix={(n) => (n === 0 ? "Nenhuma" : `${n} h`)} />
          </Line>
          <Line title="Agenda aberta até">
            <NumberSelect name="maxDaysAhead" value={rules.maxDaysAhead} options={[7, 14, 30, 45, 60, 90, 120]} suffix={(n) => `${n} dias`} />
          </Line>
        </Paper>

        <Typography variant="subtitle2">Segurança e limites (agendamento online)</Typography>
        <Paper variant="outlined" sx={cardSx}>
          <Line title="Confirmar WhatsApp por código" hint="Código no 1º agendamento do aparelho">
            <Switch name="requirePhoneVerification" defaultChecked={rules.requirePhoneVerification} />
          </Line>
          <Line title="Agendamentos futuros por cliente">
            <NumberSelect name="maxFutureBookingsPerCustomer" value={rules.maxFutureBookingsPerCustomer} options={[0, 1, 2, 3, 4, 5]} suffix={(n) => (n === 0 ? "Sem limite" : `Até ${n}`)} />
          </Line>
          <Line title="Agendamentos no mesmo dia">
            <NumberSelect name="maxBookingsPerDay" value={rules.maxBookingsPerDay} options={[0, 1, 2, 3]} suffix={(n) => (n === 0 ? "Sem limite" : String(n))} />
          </Line>
          <Line title="Reserva temporária do horário" hint="Libera se o cliente não confirmar">
            <NumberSelect name="holdMinutes" value={rules.holdMinutes} options={[5, 10, 15]} suffix={(n) => `${n} min`} />
          </Line>
          <Line title="Bloqueio automático">
            <NumberSelect name="autoBlockAfterNoShows" value={rules.autoBlockAfterNoShows} options={[0, 2, 3, 4, 5]} suffix={(n) => (n === 0 ? "Desligado" : `Após ${n} faltas`)} />
          </Line>
        </Paper>

        <FormMessage state={state} />
        <SubmitButton>Salvar regras</SubmitButton>
      </Stack>
    </form>
  );
}
