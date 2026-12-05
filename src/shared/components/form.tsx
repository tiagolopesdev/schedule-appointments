"use client";

import { useFormStatus } from "react-dom";
import { Alert, Button, CircularProgress, Paper, type ButtonProps } from "@mui/material";
import { C } from "@/shared/theme/colors";
import type { FormState } from "@/shared/utils/form-state";

/** Botão de envio que mostra "Salvando…" enquanto a ação roda. */
export function SubmitButton({ children, pendingText = "Salvando…", ...rest }: ButtonProps & { pendingText?: string }) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      variant="contained"
      size="large"
      fullWidth
      {...rest}
      disabled={pending || rest.disabled}
      startIcon={pending ? <CircularProgress size={18} thickness={5} color="inherit" /> : rest.startIcon}
    >
      {pending ? pendingText : children}
    </Button>
  );
}

/**
 * Botão de envio para ações rápidas (bloquear horário, marcar falta, cancelar…):
 * mantém o tamanho e mostra um spinner no lugar do ícone enquanto a ação roda.
 */
export function InlineSubmitButton({ children, ...rest }: ButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      {...rest}
      disabled={pending || rest.disabled}
      aria-busy={pending}
      startIcon={pending ? <CircularProgress size={16} thickness={5} color="inherit" /> : rest.startIcon}
    >
      {children}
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
