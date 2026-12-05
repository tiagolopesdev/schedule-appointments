"use client";

import { useActionState, useState } from "react";
import { Box, Collapse, Paper, Stack, Switch, TextField, Typography } from "@mui/material";
import { saveDayAction } from "@/modules/admin/actions/availability";
import { FormMessage, SubmitButton } from "@/shared/components/form";
import { C } from "@/shared/theme/colors";

export default function DayForm(props: {
  professionalId: string;
  date: string;
  open: boolean;
  custom: boolean;
  start: string;
  end: string;
  defaultLabel: string;
}) {
  const [state, action] = useActionState(saveDayAction, undefined);
  const [open, setOpen] = useState(props.open);
  const [custom, setCustom] = useState(props.custom);
  const dirty = open !== props.open || custom !== props.custom;

  return (
    <form action={action}>
      <input type="hidden" name="professionalId" value={props.professionalId} />
      <input type="hidden" name="date" value={props.date} />
      <Paper variant="outlined" sx={{ overflow: "hidden" }}>
        <Stack direction="row" sx={{ alignItems: "center", px: 2, py: 1.5 }}>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h3">Atender neste dia</Typography>
            <Typography variant="body2" color="text.secondary">Padrão: {props.defaultLabel}</Typography>
          </Box>
          <Switch name="open" checked={open} onChange={(e) => setOpen(e.target.checked)} />
        </Stack>
        <Collapse in={open}>
          <Box sx={{ borderTop: `1px solid ${C.border}`, px: 2, py: 1.5 }}>
            <Stack direction="row" sx={{ alignItems: "center" }}>
              <Typography sx={{ flex: 1, fontWeight: 500 }}>Horário especial</Typography>
              <Switch name="custom" checked={custom} onChange={(e) => setCustom(e.target.checked)} />
            </Stack>
            <Collapse in={custom}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", pt: 1 }}>
                <TextField name="start" type="time" size="small" defaultValue={props.start} slotProps={{ htmlInput: { step: 300 } }} />
                <Typography color="text.secondary">até</Typography>
                <TextField name="end" type="time" size="small" defaultValue={props.end} slotProps={{ htmlInput: { step: 300 } }} />
              </Stack>
            </Collapse>
          </Box>
        </Collapse>
      </Paper>
      <Stack spacing={1} sx={{ pt: 1.5 }}>
        <FormMessage state={state} />
        <SubmitButton size="medium" variant={dirty ? "contained" : "outlined"}>Salvar dia</SubmitButton>
      </Stack>
    </form>
  );
}
