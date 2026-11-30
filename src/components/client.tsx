"use client";

import { useFormStatus } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import NextLink from "next/link";
import { Alert, BottomNavigation, BottomNavigationAction, Button, MenuItem, Paper, TextField, type ButtonProps } from "@mui/material";
import CalendarMonthRounded from "@mui/icons-material/CalendarMonthRounded";
import ScheduleRounded from "@mui/icons-material/ScheduleRounded";
import ContentCutRounded from "@mui/icons-material/ContentCutRounded";
import GroupsRounded from "@mui/icons-material/GroupsRounded";
import PersonSearchRounded from "@mui/icons-material/PersonSearchRounded";
import { C } from "@/lib/colors";
import type { FormState } from "@/lib/types";

/** Botão de envio que mostra "Salvando…" enquanto a ação roda. */
export function SubmitButton({ children, pendingText = "Salvando…", ...rest }: ButtonProps & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="contained" size="large" fullWidth disabled={pending || rest.disabled} {...rest}>
      {pending ? pendingText : children}
    </Button>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (!state?.error && !state?.ok) return null;
  return <Alert severity={state.error ? "error" : "success"} sx={{ borderRadius: 3 }}>{state.error ?? state.ok}</Alert>;
}

/** Rodapé fixo acima da barra de navegação, com o botão principal da tela. */
export function StickyFooter({ children }: { children: React.ReactNode }) {
  return (
    <Paper
      square
      sx={{
        position: "sticky", bottom: 64, zIndex: 2, px: 2.5, py: 1.5, mt: "auto",
        borderTop: `1px solid ${C.border}`, display: "flex", flexDirection: "column", gap: 1,
      }}
    >
      {children}
    </Paper>
  );
}

const TABS = [
  { href: "/admin", label: "Agenda", icon: <CalendarMonthRounded /> },
  { href: "/admin/disponibilidade", label: "Horários", icon: <ScheduleRounded /> },
  { href: "/admin/servicos", label: "Serviços", icon: <ContentCutRounded /> },
  { href: "/admin/equipe", label: "Equipe", icon: <GroupsRounded /> },
  { href: "/admin/clientes", label: "Clientes", icon: <PersonSearchRounded /> },
];

export function BottomNav() {
  const pathname = usePathname();
  const active =
    [...TABS].sort((a, b) => b.href.length - a.href.length).find((t) => pathname === t.href || pathname.startsWith(t.href + "/"))?.href ??
    (pathname.startsWith("/admin/agendamentos") ? "/admin" : pathname.startsWith("/admin/regras") ? "/admin/disponibilidade" : "/admin");
  return (
    <Paper
      square
      sx={{ position: "fixed", bottom: 0, left: 0, right: 0, zIndex: 10, borderTop: `1px solid ${C.border}`, display: "flex", justifyContent: "center" }}
    >
      <BottomNavigation value={active} showLabels sx={{ width: "100%", maxWidth: 480, height: 64 }}>
        {TABS.map((t) => (
          <BottomNavigationAction key={t.href} value={t.href} label={t.label} icon={t.icon} component={NextLink} href={t.href} />
        ))}
      </BottomNavigation>
    </Paper>
  );
}

/** Seletor de profissional que troca o ?pro= da URL. */
export function ProSelect({ pros, value, label = "Editando a agenda de" }: { pros: { _id: string; name: string }[]; value: string; label?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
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
        router.replace(`${pathname}?${p.toString()}`, { scroll: false });
      }}
    >
      {pros.map((p) => (
        <MenuItem key={p._id} value={p._id}>{p.name}</MenuItem>
      ))}
    </TextField>
  );
}
