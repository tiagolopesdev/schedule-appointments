import { Box, Stack, Typography } from "@mui/material";
import NextLink from "next/link";
import { C } from "@/shared/theme/colors";
import RegisterForm from "@/modules/admin/screens/auth/RegisterForm";

export default function CadastroPage() {
  return (
    <Box sx={{ minHeight: "100dvh", bgcolor: C.bg, display: "flex", justifyContent: "center", px: 2.5, py: 4 }}>
      <Stack spacing={3} sx={{ width: "100%", maxWidth: 440 }}>
        <Stack spacing={0.5}>
          <Typography variant="h1">Cadastre seu negócio</Typography>
          <Typography variant="body2" color="text.secondary">Leva 1 minuto. Depois você configura serviços e horários.</Typography>
        </Stack>
        <RegisterForm />
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: "center" }}>
          Já tem conta? <NextLink href="/admin/login" style={{ color: C.primary, fontWeight: 600 }}>Entrar</NextLink>
        </Typography>
      </Stack>
    </Box>
  );
}
