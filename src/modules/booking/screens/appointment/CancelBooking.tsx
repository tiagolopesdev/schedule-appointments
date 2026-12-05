"use client";

import { useState } from "react";
import { Button, Paper, Stack, Typography } from "@mui/material";
import { SubmitButton } from "@/shared/components/form";
import { cancelBookingAction } from "@/modules/booking/actions/booking";

/** Cancelamento em dois toques, para evitar cancelar sem querer. */
export default function CancelBooking({ slug, id, token }: { slug: string; id: string; token: string }) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <Button fullWidth color="error" variant="text" sx={{ height: 48 }} onClick={() => setConfirming(true)}>
        Cancelar agendamento
      </Button>
    );
  }
  return (
    <Paper variant="outlined" sx={{ p: 2 }}>
      <form action={cancelBookingAction}>
        <input type="hidden" name="slug" value={slug} />
        <input type="hidden" name="id" value={id} />
        <input type="hidden" name="c" value={token} />
        <Stack spacing={1.5}>
          <Typography variant="h3">Cancelar este agendamento?</Typography>
          <Typography variant="body2" color="text.secondary">O horário será liberado para outras pessoas.</Typography>
          <SubmitButton color="error" size="medium" pendingText="Cancelando…">Sim, cancelar</SubmitButton>
          <Button fullWidth color="inherit" onClick={() => setConfirming(false)}>Manter agendamento</Button>
        </Stack>
      </form>
    </Paper>
  );
}
