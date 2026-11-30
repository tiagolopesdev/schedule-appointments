import NextLink from "next/link";
import { Avatar, Box, Chip, Paper, Stack, Typography } from "@mui/material";
import ArrowBackIosNewRounded from "@mui/icons-material/ArrowBackIosNewRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import { C } from "@/lib/colors";
import { STATUS_LABEL } from "@/lib/format";

// Componentes visuais simples, usáveis em Server Components.

export function PageHeader(props: {
  title: string;
  subtitle?: string;
  backHref?: string;
  action?: React.ReactNode;
}) {
  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", px: 2.5, pt: 2, pb: 1.5 }}>
      {props.backHref && (
        <NextLink href={props.backHref} aria-label="Voltar">
          <Box
            sx={{
              width: 40, height: 40, borderRadius: "50%", border: `1px solid ${C.border}`, bgcolor: C.surface,
              display: "grid", placeItems: "center", flexShrink: 0,
            }}
          >
            <ArrowBackIosNewRounded sx={{ fontSize: 16 }} />
          </Box>
        </NextLink>
      )}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography variant="h2" noWrap>{props.title}</Typography>
        {props.subtitle && (
          <Typography variant="body2" color="text.secondary" noWrap>{props.subtitle}</Typography>
        )}
      </Box>
      {props.action}
    </Stack>
  );
}

export function Content({ children }: { children: React.ReactNode }) {
  return <Stack spacing={2} sx={{ px: 2.5, pb: 3 }}>{children}</Stack>;
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", pt: 0.5 }}>
      <Typography variant="subtitle2">{children}</Typography>
      {action}
    </Stack>
  );
}

export function ListCard({ children }: { children: React.ReactNode }) {
  return (
    <Paper variant="outlined" sx={{ overflow: "hidden", "& > *:not(:last-child)": { borderBottom: `1px solid ${C.border}` } }}>
      {children}
    </Paper>
  );
}

/** Linha de lista: com href vira link e mostra a seta. */
export function Row(props: { href?: string; children: React.ReactNode; py?: number; chevron?: boolean }) {
  const inner = (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", px: 2, py: props.py ?? 1.5, minHeight: 52 }}>
      {props.children}
      {props.href && props.chevron !== false && <ChevronRightRounded sx={{ color: C.muted }} />}
    </Stack>
  );
  return props.href ? <NextLink href={props.href} style={{ display: "block" }}>{inner}</NextLink> : <div>{inner}</div>;
}

export function ProAvatar({ name, color, size = 32 }: { name: string; color: string; size?: number }) {
  return (
    <Avatar sx={{ width: size, height: size, bgcolor: color, fontSize: size * 0.42, fontWeight: 700 }}>
      {name.trim().charAt(0).toUpperCase()}
    </Avatar>
  );
}

const STATUS_STYLE: Record<string, { bg: string; fg: string }> = {
  hold: { bg: C.fewBg, fg: C.fewFg },
  confirmed: { bg: C.soft, fg: C.primary },
  completed: { bg: C.availBg, fg: C.availFg },
  cancelled: { bg: C.fullBg, fg: C.fullFg },
  no_show: { bg: C.dangerBg, fg: C.dangerFg },
};

export function StatusChip({ status }: { status: string }) {
  const s = STATUS_STYLE[status] ?? STATUS_STYLE.confirmed;
  return <Chip size="small" label={STATUS_LABEL[status] ?? status} sx={{ bgcolor: s.bg, color: s.fg }} />;
}

/** Chips de filtro que navegam por link (ex.: filtro por profissional). */
export function LinkChips(props: { items: { label: string; href: string; active: boolean; color?: string }[] }) {
  return (
    <Stack direction="row" spacing={1} sx={{ overflowX: "auto", pb: 0.5 }}>
      {props.items.map((it) => (
        <NextLink key={it.href} href={it.href} replace scroll={false}>
          <Chip
            clickable
            label={it.label}
            icon={it.color ? <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: it.color, ml: "10px !important" }} /> : undefined}
            sx={{
              bgcolor: it.active ? C.primary : C.surface,
              color: it.active ? C.onPrimary : C.text,
              border: `1px solid ${it.active ? C.primary : C.border}`,
              "&:hover": { bgcolor: it.active ? C.primary : C.soft },
            }}
          />
        </NextLink>
      ))}
    </Stack>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ px: 2, py: 3, textAlign: "center" }}>
      <Typography variant="body2" color="text.secondary">{children}</Typography>
    </Box>
  );
}
