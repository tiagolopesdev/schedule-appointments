"use client";

import { useActionState, useState } from "react";
import { Box, Paper, Stack, Switch, TextField, Typography } from "@mui/material";
import { saveWeeklyAction } from "@/modules/admin/actions/availability";
import { FormMessage, SubmitButton } from "@/shared/components/form";
import { WEEKDAYS } from "@/shared/utils/dates";
import { C } from "@/shared/theme/colors";
import type { WeeklyT } from "@/domain/types";

export default function WeeklyForm({ professionalId, weekly }: { professionalId: string; weekly: WeeklyT[] }) {
  const [state, action] = useActionState(saveWeeklyAction, undefined);
  const initial = Array.from({ length: 7 }, (_, d) => weekly.find((w) => w.weekday === d) ?? { weekday: d, enabled: false, start: "09:00", end: "18:00" });
  const [days, setDays] = useState(initial);

  return (
    <form action={action}>
      <input type="hidden" name="professionalId" value={professionalId} />
      <Stack spacing={1.5}>
        <Paper variant="outlined" sx={{ overflow: "hidden", "& > *:not(:last-child)": { borderBottom: `1px solid ${C.border}` } }}>
          {days.map((d, i) => (
            <Stack key={d.weekday} direction="row" spacing={1} sx={{ alignItems: "center", px: 1.5, py: 1, minHeight: 56 }}>
              <Switch
                name={`enabled_${d.weekday}`}
                checked={d.enabled}
                onChange={(e) => setDays(days.map((x, j) => (j === i ? { ...x, enabled: e.target.checked } : x)))}
                slotProps={{ input: { "aria-label": WEEKDAYS[d.weekday] } }}
              />
              <Typography sx={{ flex: 1, fontWeight: 600, color: d.enabled ? C.text : C.muted }}>{WEEKDAYS[d.weekday]}</Typography>
              {d.enabled ? (
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                  <TextField name={`start_${d.weekday}`} type="time" size="small" defaultValue={d.start} sx={{ width: 104 }} slotProps={{ htmlInput: { step: 300 } }} />
                  <Typography color="text.secondary">–</Typography>
                  <TextField name={`end_${d.weekday}`} type="time" size="small" defaultValue={d.end} sx={{ width: 104 }} slotProps={{ htmlInput: { step: 300 } }} />
                </Box>
              ) : (
                <>
                  <input type="hidden" name={`start_${d.weekday}`} value={d.start} />
                  <input type="hidden" name={`end_${d.weekday}`} value={d.end} />
                  <Typography variant="body2" sx={{ color: C.muted, pr: 1 }}>Fechado</Typography>
                </>
              )}
            </Stack>
          ))}
        </Paper>
        <FormMessage state={state} />
        <SubmitButton>Salvar disponibilidade</SubmitButton>
      </Stack>
    </form>
  );
}
