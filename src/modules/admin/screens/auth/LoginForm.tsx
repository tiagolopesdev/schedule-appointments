"use client";

import { useActionState } from "react";
import { Stack, TextField } from "@mui/material";
import { loginAction } from "@/modules/admin/auth/actions";
import { FormMessage, SubmitButton } from "@/shared/components/form";

export default function LoginForm() {
  const [state, action] = useActionState(loginAction, undefined);
  return (
    <form action={action}>
      <Stack spacing={2}>
        <FormMessage state={state} />
        <TextField name="email" type="email" label="E-mail" autoComplete="email" required />
        <TextField name="password" type="password" label="Senha" autoComplete="current-password" required />
        <SubmitButton pendingText="Entrando…">Entrar</SubmitButton>
      </Stack>
    </form>
  );
}
