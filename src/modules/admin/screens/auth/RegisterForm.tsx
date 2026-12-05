"use client";

import { useActionState, useState } from "react";
import { FormControlLabel, InputAdornment, MenuItem, Paper, Stack, Switch, TextField, Typography } from "@mui/material";
import { registerAction } from "@/modules/admin/auth/actions";
import { FormMessage, SubmitButton } from "@/shared/components/form";
import { CATEGORIES } from "@/domain/business/categories";

const slugify = (v: string) =>
  v.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

export default function RegisterForm() {
  const [state, action] = useActionState(registerAction, undefined);
  const [businessName, setBusinessName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);

  return (
    <form action={action}>
      <Stack spacing={2}>
        <FormMessage state={state} />
        <Typography variant="subtitle2">Seu negócio</Typography>
        <TextField
          name="businessName"
          label="Nome do negócio"
          required
          value={businessName}
          onChange={(e) => {
            setBusinessName(e.target.value);
            if (!slugTouched) setSlug(slugify(e.target.value));
          }}
        />
        <TextField
          name="slug"
          label="Endereço da sua página"
          required
          value={slug}
          onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value)); }}
          slotProps={{ input: { startAdornment: <InputAdornment position="start">app.com/</InputAdornment> } }}
          helperText="É o link que você vai mandar para os clientes."
        />
        <TextField name="category" label="Ramo" select defaultValue="barbearia">
          {CATEGORIES.map((c) => <MenuItem key={c.value} value={c.value}>{c.label}</MenuItem>)}
        </TextField>

        <Typography variant="subtitle2" sx={{ pt: 1 }}>Seus dados</Typography>
        <TextField name="name" label="Seu nome" required autoComplete="name" />
        <TextField name="phone" label="WhatsApp (com DDD)" inputMode="tel" autoComplete="tel" />
        <TextField name="email" type="email" label="E-mail" required autoComplete="email" />
        <TextField name="password" type="password" label="Senha" required helperText="Mínimo de 8 caracteres" autoComplete="new-password" />

        <Paper variant="outlined" sx={{ px: 2, py: 1 }}>
          <FormControlLabel
            control={<Switch name="attends" defaultChecked />}
            label={
              <Stack>
                <Typography variant="h3">Eu também atendo clientes</Typography>
                <Typography variant="body2" color="text.secondary">Cria sua agenda como profissional</Typography>
              </Stack>
            }
            labelPlacement="start"
            sx={{ m: 0, width: "100%", justifyContent: "space-between" }}
          />
        </Paper>
        <SubmitButton pendingText="Criando…">Criar conta</SubmitButton>
      </Stack>
    </form>
  );
}
