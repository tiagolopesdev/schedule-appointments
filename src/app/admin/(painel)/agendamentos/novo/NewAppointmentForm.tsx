"use client";

import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { Avatar, Box, Chip, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { createAppointmentAction, getSlotsAction } from "../../../actions/agenda";
import { FormMessage, SubmitButton } from "@/components/client";
import { durationLabel, formatMoney } from "@/lib/format";
import { C } from "@/lib/colors";

type Svc = { _id: string; name: string; durationMin: number; priceCents: number; professionalIds: string[] };
type Pro = { _id: string; name: string; color: string };

export default function NewAppointmentForm(props: { services: Svc[]; pros: Pro[]; defaultDate: string; defaultPro?: string; minDate: string }) {
  const [state, action] = useActionState(createAppointmentAction, undefined);
  const [serviceId, setServiceId] = useState(props.services[0]?._id ?? "");
  const service = props.services.find((s) => s._id === serviceId);
  const eligible = useMemo(() => props.pros.filter((p) => service?.professionalIds.includes(p._id)), [props.pros, service]);
  const [proId, setProId] = useState(props.defaultPro ?? "");
  const effectivePro = eligible.find((p) => p._id === proId)?._id ?? eligible[0]?._id ?? "";
  const [date, setDate] = useState(props.defaultDate);
  const [slots, setSlots] = useState<string[] | null>(null);
  const [picked, setTime] = useState("");
  const [loading, startLoading] = useTransition();

  useEffect(() => {
    if (!serviceId || !effectivePro || !date) return;
    startLoading(async () => setSlots(await getSlotsAction(serviceId, effectivePro, date)));
  }, [serviceId, effectivePro, date]);
  // O horário escolhido só vale se ainda estiver na lista atual (muda ao trocar serviço/profissional/data)
  const time = !loading && slots?.includes(picked) ? picked : "";

  return (
    <form action={action}>
      <input type="hidden" name="professionalId" value={effectivePro} />
      <input type="hidden" name="time" value={time} />
      <Stack spacing={2.25}>
        <FormMessage state={state} />
        <TextField select name="serviceId" label="Serviço" value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
          {props.services.map((s) => (
            <MenuItem key={s._id} value={s._id}>
              {s.name} · {durationLabel(s.durationMin)} · {formatMoney(s.priceCents)}
            </MenuItem>
          ))}
        </TextField>

        {eligible.length > 1 && (
          <Stack spacing={1}>
            <Typography variant="subtitle2">Profissional</Typography>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
              {eligible.map((p) => {
                const on = p._id === effectivePro;
                return (
                  <Chip
                    key={p._id}
                    clickable
                    onClick={() => setProId(p._id)}
                    avatar={<Avatar sx={{ bgcolor: `${p.color} !important`, color: "#fff !important" }}>{p.name[0]}</Avatar>}
                    label={p.name}
                    sx={{ height: 40, borderRadius: 99, bgcolor: on ? C.soft : C.surface, border: `1px solid ${on ? C.primary : C.border}`, color: on ? C.primary : C.text }}
                  />
                );
              })}
            </Stack>
          </Stack>
        )}

        <TextField
          name="date"
          type="date"
          label="Data"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: props.minDate } }}
        />

        <Stack spacing={1}>
          <Typography variant="subtitle2">Horário</Typography>
          {loading || slots === null ? (
            <Typography variant="body2" color="text.secondary">Carregando horários…</Typography>
          ) : slots.length === 0 ? (
            <Typography variant="body2" color="text.secondary">Nenhum horário livre nesse dia para esse serviço.</Typography>
          ) : (
            <Box sx={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 1 }}>
              {slots.map((t) => {
                const on = t === time;
                return (
                  <Box
                    key={t}
                    component="button"
                    type="button"
                    onClick={() => setTime(t)}
                    sx={{
                      height: 44, borderRadius: "12px", font: "inherit", fontWeight: on ? 700 : 500, cursor: "pointer",
                      border: `1px solid ${on ? C.primary : C.border}`, bgcolor: on ? C.primary : C.surface, color: on ? "#fff" : C.text,
                    }}
                  >
                    {t}
                  </Box>
                );
              })}
            </Box>
          )}
        </Stack>

        <Typography variant="subtitle2" sx={{ pt: 1 }}>Cliente</Typography>
        <TextField name="customerName" label="Nome" required />
        <TextField name="customerPhone" label="WhatsApp (com DDD)" required inputMode="tel" helperText="Se o número já existir, usa o cadastro do cliente." />
        <TextField name="notes" label="Observação (opcional)" multiline minRows={2} />

        <SubmitButton disabled={!time} pendingText="Agendando…">
          {time ? `Agendar às ${time}` : "Escolha um horário"}
        </SubmitButton>
      </Stack>
    </form>
  );
}
