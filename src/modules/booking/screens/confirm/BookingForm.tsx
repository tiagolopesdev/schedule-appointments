"use client";

import { useActionState, useEffect, useState } from "react";
import Script from "next/script";
import { Alert, Box, Button, Stack, TextField, Typography } from "@mui/material";
import LockClockOutlined from "@mui/icons-material/LockClockOutlined";
import { FormMessage, SubmitButton } from "@/shared/components/form";
import { C } from "@/shared/theme/colors";
import { resendCodeAction, startBookingAction, verifyCodeAction } from "@/modules/booking/actions/booking";
import type { BookingFormState } from "@/modules/booking/types";

function formatPhoneInput(v: string) {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
}

/** Contagem regressiva até uma data ISO (mm:ss). */
function useCountdown(iso?: string) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!iso) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [iso]);
  if (!iso) return null;
  const s = Math.max(0, Math.floor((new Date(iso).getTime() - now) / 1000));
  return { seconds: s, label: `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` };
}

export default function BookingForm(props: {
  slug: string;
  serviceIds: string; // "id1,id2"
  professionalId: string;
  date: string;
  time: string;
  holdMinutes: number;
  captchaSiteKey: string;
}) {
  // Um único estado para as três ações: o retorno mais recente decide a etapa exibida
  const [state, dispatch] = useActionState(async (prev: BookingFormState, fd: FormData): Promise<BookingFormState> => {
    const intent = fd.get("intent");
    if (intent === "verify") return verifyCodeAction(prev, fd);
    if (intent === "resend") return resendCodeAction(prev, fd);
    return startBookingAction(prev, fd);
  }, undefined);
  // Campos controlados: o React 19 limpa formulários após cada envio, e o cliente não deve redigitar tudo
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const latest = state;
  const inCode = Boolean(state?.step === "code" && state.appointmentId);
  const hold = useCountdown(inCode ? state?.holdExpiresAt : undefined);

  if (!inCode) {
    return (
      <form action={dispatch}>
        <input type="hidden" name="intent" value="start" />
        {props.captchaSiteKey && <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer />}
        <input type="hidden" name="slug" value={props.slug} />
        <input type="hidden" name="serviceIds" value={props.serviceIds} />
        <input type="hidden" name="professionalId" value={props.professionalId} />
        <input type="hidden" name="date" value={props.date} />
        <input type="hidden" name="time" value={props.time} />
        <Stack spacing={2}>
          <Typography variant="subtitle2">Seus dados</Typography>
          <FormMessage state={state} />
          <TextField name="name" label="Seu nome" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          <TextField
            name="phone"
            label="WhatsApp (com DDD)"
            required
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(formatPhoneInput(e.target.value))}
            helperText="Vamos enviar um código para confirmar que o número é seu."
          />
          {props.captchaSiteKey && <Box className="cf-turnstile" data-sitekey={props.captchaSiteKey} data-language="pt-br" />}
          <SubmitButton pendingText="Reservando…">Continuar</SubmitButton>
          <Typography variant="body2" sx={{ color: C.muted, textAlign: "center" }}>
            O horário fica reservado por {props.holdMinutes} minutos enquanto você confirma.
          </Typography>
        </Stack>
      </form>
    );
  }

  const expired = hold !== null && hold.seconds === 0;
  return (
    <Stack spacing={2}>
      <Box sx={{ bgcolor: expired ? C.fewBg : C.availBg, color: expired ? C.fewFg : C.availFg, borderRadius: "12px", px: 1.5, py: 1.25 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <LockClockOutlined fontSize="small" />
          <Typography sx={{ fontSize: 13, fontWeight: 600 }}>
            {expired ? "O tempo da reserva acabou — confirme logo para tentar manter o horário." : `Horário reservado por ${hold?.label ?? ""}`}
          </Typography>
        </Stack>
      </Box>

      <form action={dispatch}>
        <input type="hidden" name="intent" value="verify" />
        <input type="hidden" name="slug" value={props.slug} />
        <input type="hidden" name="appointmentId" value={latest!.appointmentId} />
        <Stack spacing={2}>
          <Typography variant="subtitle2">Digite o código enviado para {latest!.phoneMasked}</Typography>
          {latest!.devCode && (
            <Alert severity="info" sx={{ borderRadius: 3 }}>
              Ambiente de teste: o código é <b>{latest!.devCode}</b>
            </Alert>
          )}
          {state?.error && <FormMessage state={{ error: state.error }} />}
          {state?.resentAt && !state.error && <FormMessage state={{ ok: "Novo código enviado." }} />}
          <TextField
            name="code"
            label="Código de 6 dígitos"
            required
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            slotProps={{ htmlInput: { maxLength: 6, pattern: "[0-9]*", style: { letterSpacing: 8, fontSize: 22, textAlign: "center" } } }}
          />
          <SubmitButton pendingText="Confirmando…">Confirmar agendamento</SubmitButton>
        </Stack>
      </form>
      <form action={dispatch}>
        <input type="hidden" name="intent" value="resend" />
        <input type="hidden" name="slug" value={props.slug} />
        <input type="hidden" name="appointmentId" value={latest!.appointmentId} />
        <Button type="submit" fullWidth color="inherit" sx={{ color: C.text2 }}>Não recebeu? Reenviar código</Button>
      </form>
    </Stack>
  );
}
