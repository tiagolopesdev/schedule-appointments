import { Box, Skeleton, Stack } from "@mui/material";
import { C } from "@/shared/theme/colors";

/**
 * Esqueleto de tela (usado nos loading.tsx): cabeçalho + bloco de destaque + lista.
 * Aparece na hora ao trocar de tela, enquanto o servidor monta a página.
 */
export default function PageSkeleton({ rows = 4, highlight = true }: { rows?: number; highlight?: boolean }) {
  return (
    <Box role="status" aria-label="Carregando" sx={{ px: 2.5, pt: 2, pb: 3 }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", pb: 2 }}>
        <Skeleton variant="circular" width={40} height={40} />
        <Box sx={{ flex: 1 }}>
          <Skeleton variant="text" width="55%" height={28} />
          <Skeleton variant="text" width="35%" height={18} />
        </Box>
      </Stack>
      <Stack spacing={2}>
        {highlight && <Skeleton variant="rounded" height={64} sx={{ borderRadius: "14px" }} />}
        <Box sx={{ border: `1px solid ${C.border}`, borderRadius: "18px", bgcolor: C.surface, overflow: "hidden" }}>
          {Array.from({ length: rows }, (_, i) => (
            <Stack key={i} direction="row" spacing={1.5} sx={{ alignItems: "center", px: 2, py: 1.5, borderBottom: i < rows - 1 ? `1px solid ${C.border}` : 0 }}>
              <Skeleton variant="rounded" width={40} height={40} sx={{ borderRadius: "12px" }} />
              <Box sx={{ flex: 1 }}>
                <Skeleton variant="text" width="60%" />
                <Skeleton variant="text" width="40%" />
              </Box>
            </Stack>
          ))}
        </Box>
      </Stack>
    </Box>
  );
}
