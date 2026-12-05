import { Box, Stack, Typography } from "@mui/material";
import NextLink from "next/link";
import { C } from "@/shared/theme/colors";
import LoginForm from "@/modules/admin/screens/auth/LoginForm";

export default function LoginPage() {
  return (
    <Box sx={{ minHeight: "100dvh", bgcolor: C.bg, display: "flex", justifyContent: "center", px: 2.5, py: 6 }}>
      <Stack spacing={3} sx={{ width: "100%", maxWidth: 400 }}>
        <Stack spacing={1} sx={{ alignItems: "center", pb: 1 }}>
          <Box sx={{ width: 56, height: 56, borderRadius: "50%", bgcolor: C.primary, color: "#fff", display: "grid", placeItems: "center", fontWeight: 700, fontSize: 22 }}>A</Box>
          <Typography variant="h1">Painel do negócio</Typography>
          <Typography variant="body2" color="text.secondary">Entre para gerenciar sua agenda</Typography>
        </Stack>
        <LoginForm />
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center" }}>
          Ainda não tem conta?{" "}
          <NextLink href="/admin/cadastro" style={{ color: C.primary, fontWeight: 600 }}>Cadastre seu negócio</NextLink>
        </Typography>
      </Stack>
    </Box>
  );
}
