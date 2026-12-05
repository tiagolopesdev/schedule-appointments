import { Box } from "@mui/material";
import { C } from "@/shared/theme/colors";

/** Coluna mobile (máx. 480px) da área pública do cliente. */
export default function BookingShell({ children }: { children: React.ReactNode }) {
  return (
    <Box sx={{ bgcolor: { xs: C.bg, sm: "#ECE9E4" }, minHeight: "100dvh" }}>
      <Box
        sx={{
          maxWidth: 480, mx: "auto", minHeight: "100dvh", bgcolor: C.bg,
          display: "flex", flexDirection: "column",
          borderLeft: { sm: `1px solid ${C.border}` }, borderRight: { sm: `1px solid ${C.border}` },
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
