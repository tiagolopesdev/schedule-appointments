"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { MenuItem, TextField } from "@mui/material";
import { useNavigationPending } from "@/shared/components/navigation-feedback";

/** Seletor de profissional que troca o ?pro= da URL. */
export function ProSelect({ pros, value, label = "Editando a agenda de" }: { pros: { _id: string; name: string }[]; value: string; label?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { start } = useNavigationPending();
  if (pros.length < 2) return null;
  return (
    <TextField
      select
      size="small"
      label={label}
      value={value}
      onChange={(e) => {
        const p = new URLSearchParams(params.toString());
        p.set("pro", e.target.value);
        start();
        router.replace(`${pathname}?${p.toString()}`, { scroll: false });
      }}
    >
      {pros.map((p) => (
        <MenuItem key={p._id} value={p._id}>{p.name}</MenuItem>
      ))}
    </TextField>
  );
}
