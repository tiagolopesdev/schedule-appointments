import { Box } from "@mui/material";
import { BottomNav } from "@/modules/admin/components/BottomNav";
import { requireSession } from "@/modules/admin/auth/session";
import { C } from "@/shared/theme/colors";

// Layout do painel: coluna mobile (máx. 480px) centralizada + barra de abas.
export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  await requireSession();
  return (
    <Box sx={{ bgcolor: { xs: C.bg, sm: "#ECE9E4" }, minHeight: "100dvh" }}>
      <Box
        sx={{
          maxWidth: 480, mx: "auto", minHeight: "100dvh", bgcolor: C.bg, pb: "64px",
          display: "flex", flexDirection: "column",
          borderLeft: { sm: `1px solid ${C.border}` }, borderRight: { sm: `1px solid ${C.border}` },
        }}
      >
        {children}
      </Box>
      <BottomNav />
    </Box>
  );
}
