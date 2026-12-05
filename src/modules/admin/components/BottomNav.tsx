"use client";

import { usePathname } from "next/navigation";
import NextLink from "next/link";
import { BottomNavigation, BottomNavigationAction, Paper } from "@mui/material";
import CalendarMonthRounded from "@mui/icons-material/CalendarMonthRounded";
import ScheduleRounded from "@mui/icons-material/ScheduleRounded";
import ContentCutRounded from "@mui/icons-material/ContentCutRounded";
import GroupsRounded from "@mui/icons-material/GroupsRounded";
import PersonSearchRounded from "@mui/icons-material/PersonSearchRounded";
import { C } from "@/shared/theme/colors";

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
