"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Stack, TextField } from "@mui/material";
import { useNavigationPending } from "@/shared/components/navigation-feedback";

export default function GoToDay({ proId, min }: { proId: string; min: string }) {
  const router = useRouter();
  const [date, setDate] = useState(min);
  const { start } = useNavigationPending();
  return (
    <Stack direction="row" spacing={1}>
      <TextField type="date" size="small" value={date} onChange={(e) => setDate(e.target.value)} slotProps={{ htmlInput: { min } }} />
      <Button variant="outlined" sx={{ flexShrink: 0 }} disabled={!date} onClick={() => {
          start();
          router.push(`/admin/disponibilidade/${date}?pro=${proId}`);
        }}>
        Editar dia
      </Button>
    </Stack>
  );
}
