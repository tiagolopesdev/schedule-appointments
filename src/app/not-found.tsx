import { Box, Stack, Typography } from "@mui/material";
import { C } from "@/shared/theme/colors";

export default function NotFound() {
  return (
    <Box sx={{ minHeight: "100dvh", bgcolor: C.bg, display: "grid", placeItems: "center", px: 3 }}>
      <Stack spacing={1} sx={{ alignItems: "center", textAlign: "center", maxWidth: 360 }}>
        <Typography variant="h1">Página não encontrada</Typography>
        <Typography variant="body2" color="text.secondary">
          Confira o endereço que você recebeu. Se for o link de um negócio, peça o link atualizado para ele.
        </Typography>
      </Stack>
    </Box>
  );
}
