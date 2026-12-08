"use client";

import { AppRouterCacheProvider } from "@mui/material-nextjs/v16-appRouter";
import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { C } from "@/shared/theme/colors";
import { NavigationFeedbackProvider } from "@/shared/components/navigation-feedback";
import { ServiceWorkerRegister } from "@/shared/components/pwa";

const theme = createTheme({
  palette: {
    primary: { main: C.primary, contrastText: C.onPrimary },
    secondary: { main: "#B5527A" },
    error: { main: C.dangerFg },
    success: { main: C.availFg },
    warning: { main: C.fewFg },
    background: { default: C.bg, paper: C.surface },
    text: { primary: C.text, secondary: C.text2, disabled: C.muted },
    divider: C.border,
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: "'Inter Variable', Inter, system-ui, -apple-system, sans-serif",
    h1: { fontSize: 22, fontWeight: 700 },
    h2: { fontSize: 18, fontWeight: 700 },
    h3: { fontSize: 15, fontWeight: 600 },
    subtitle2: { fontSize: 13, fontWeight: 600, color: C.text2 },
    body2: { fontSize: 13 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  components: {
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { sizeLarge: { minHeight: 52, fontSize: 16, borderRadius: 14 } },
    },
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { outlined: { borderColor: C.border, borderRadius: 18 } },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiTextField: { defaultProps: { fullWidth: true } },
    MuiOutlinedInput: {
      styleOverrides: {
        root: { backgroundColor: C.surface, borderRadius: 12 },
        notchedOutline: { borderColor: C.border },
      },
    },
    MuiBottomNavigationAction: {
      styleOverrides: { root: { minWidth: 0, padding: "6px 0" }, label: { fontSize: 11, "&.Mui-selected": { fontSize: 11 } } },
    },
  },
});

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AppRouterCacheProvider>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <ServiceWorkerRegister />
        <NavigationFeedbackProvider>{children}</NavigationFeedbackProvider>
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
