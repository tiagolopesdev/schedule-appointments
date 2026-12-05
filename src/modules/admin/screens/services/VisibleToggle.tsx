"use client";

import { useOptimistic, useTransition } from "react";
import { Switch } from "@mui/material";
import { toggleServiceVisibleAction } from "@/modules/admin/actions/services";

export default function VisibleToggle({ id, visible }: { id: string; visible: boolean }) {
  const [optimistic, setOptimistic] = useOptimistic(visible);
  const [, start] = useTransition();
  return (
    <Switch
      checked={optimistic}
      slotProps={{ input: { "aria-label": "Visível para clientes" } }}
      onChange={() =>
        start(async () => {
          setOptimistic(!optimistic);
          const fd = new FormData();
          fd.set("id", id);
          await toggleServiceVisibleAction(fd);
        })
      }
    />
  );
}
