"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Box, Button, IconButton, Paper, Stack, Typography } from "@mui/material";
import CloseRounded from "@mui/icons-material/CloseRounded";
import IosShareRounded from "@mui/icons-material/IosShareRounded";
import InstallMobileRounded from "@mui/icons-material/InstallMobileRounded";
import { C } from "@/shared/theme/colors";

// ---------------------------------------------------------------------------
// Registro do service worker (só em produção, para não atrapalhar o `npm run dev`)

export function ServiceWorkerRegister() {
  useEffect(() => {
    const enabled = process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_ENABLE_SW === "true";
    if (!enabled || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch((err) => {
      console.error("[pwa] falha ao registrar o service worker:", err);
    });
  }, []);
  return null;
}

// ---------------------------------------------------------------------------
// Estado de instalação (fora do React: o evento chega cedo, antes do componente montar)

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let version = 0;
const listeners = new Set<() => void>();
const notify = () => {
  version++;
  listeners.forEach((l) => l());
};

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // guarda para mostrar no nosso botão, no momento certo
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    notify();
  });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

const DISMISS_DAYS = 30;
const storageKey = (key: string) => `pwa-install-dismissed:${key}`;
const dismissedInSession = new Set<string>(); // quando o localStorage não está disponível

function isDismissed(key: string): boolean {
  if (dismissedInSession.has(key)) return true;
  try {
    const at = Number(window.localStorage.getItem(storageKey(key)) || 0);
    return Date.now() - at < DISMISS_DAYS * 86400000;
  } catch {
    return false;
  }
}

type InstallMode = "hidden" | "prompt" | "ios";

function currentMode(key: string): InstallMode {
  const standalone =
    window.matchMedia?.("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone || isDismissed(key)) return "hidden";
  if (deferredPrompt) return "prompt";
  // iPhone/iPad no Safari: não existe botão de instalar, só o menu Compartilhar
  const ua = navigator.userAgent;
  const iOS = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  return iOS && safari ? "ios" : "hidden";
}

function useInstallMode(key: string): InstallMode {
  // version entra no snapshot para reavaliar quando o evento chega ou ao dispensar
  const snapshot = useSyncExternalStore(
    subscribe,
    () => `${version}:${currentMode(key)}`,
    () => "0:hidden",
  );
  return snapshot.split(":")[1] as InstallMode;
}

/**
 * Convite discreto para instalar o app. Aparece só quando dá para instalar
 * (Android/Chrome/Edge) ou no iPhone (com instruções); some por 30 dias ao fechar.
 */
export function InstallPrompt({ id, title, description }: { id: string; title: string; description: string }) {
  const mode = useInstallMode(id);
  if (mode === "hidden") return null;

  const dismiss = () => {
    dismissedInSession.add(id);
    try {
      window.localStorage.setItem(storageKey(id), String(Date.now()));
    } catch {
      /* navegação privada: vale só nesta sessão */
    }
    notify();
  };
  const install = async () => {
    const e = deferredPrompt;
    if (!e) return;
    await e.prompt();
    const { outcome } = await e.userChoice;
    deferredPrompt = null;
    if (outcome === "dismissed") dismiss();
    else notify();
  };

  return (
    <Paper variant="outlined" sx={{ p: 1.75, borderColor: C.soft, bgcolor: C.surface }} role="region" aria-label="Instalar aplicativo">
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "flex-start" }}>
        <Box sx={{ width: 40, height: 40, borderRadius: "12px", bgcolor: C.soft, color: C.primary, display: "grid", placeItems: "center", flexShrink: 0 }}>
          <InstallMobileRounded fontSize="small" />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h3">{title}</Typography>
          {mode === "prompt" ? (
            <Typography variant="body2" color="text.secondary">{description}</Typography>
          ) : (
            <Typography variant="body2" color="text.secondary">
              No Safari, toque em <IosShareRounded sx={{ fontSize: 16, verticalAlign: "text-bottom", color: C.primary }} /> Compartilhar e
              depois em <b>Adicionar à Tela de Início</b>.
            </Typography>
          )}
          {mode === "prompt" && (
            <Button variant="contained" size="small" onClick={install} sx={{ mt: 1.25 }}>
              Instalar app
            </Button>
          )}
        </Box>
        <IconButton size="small" aria-label="Agora não" onClick={dismiss} sx={{ mt: -0.5, mr: -0.5 }}>
          <CloseRounded fontSize="small" />
        </IconButton>
      </Stack>
    </Paper>
  );
}
