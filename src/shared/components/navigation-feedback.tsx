"use client";

import { Suspense, createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useLinkStatus } from "next/link";
import { Box, CircularProgress, LinearProgress, Typography } from "@mui/material";

// Feedback de carregamento durante navegações.
//
// No App Router, clicar num link que só muda a URL (ex.: ?data=2026-12-10) não troca de
// página nem aciona o loading.tsx: a tela fica parada até o servidor responder. Aqui:
//  - o Provider detecta o início da navegação (clique em link interno ou start() manual)
//    e o fim (a URL mudou);
//  - mostra uma barra de progresso no topo;
//  - expõe o estado para <PendingRegion> esmaecer só a área que vai mudar.

type Ctx = { pending: boolean; start: () => void };
const NavigationContext = createContext<Ctx>({ pending: false, start: () => {} });

export const useNavigationPending = () => useContext(NavigationContext);

const SAFETY_TIMEOUT_MS = 15000; // se a navegação não terminar (erro, mesma URL), some sozinho

function RouteChangeListener({ onChange }: { onChange: () => void }) {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  useEffect(() => {
    onChange();
  }, [pathname, search, onChange]);
  return null;
}

function TopProgress({ visible }: { visible: boolean }) {
  // Pequeno atraso para não piscar em navegações instantâneas
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!visible) {
      const t = setTimeout(() => setShow(false), 0);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setShow(true), 120);
    return () => clearTimeout(t);
  }, [visible]);
  if (!show) return null;
  return (
    <LinearProgress
      aria-label="Carregando"
      sx={{ position: "fixed", top: 0, left: 0, right: 0, height: 3, zIndex: 2000 }}
    />
  );
}

export function NavigationFeedbackProvider({ children }: { children: React.ReactNode }) {
  const [pending, setPending] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const start = useCallback(() => {
    setPending(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPending(false), SAFETY_TIMEOUT_MS);
  }, []);
  const done = useCallback(() => {
    clearTimeout(timer.current);
    setPending(false);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.hasAttribute("download")) return;
      if (a.target && a.target !== "_self") return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return; // mesma URL ou só #âncora
      start();
    };
    // Fase de captura: roda antes do <Link> do Next, que chama preventDefault() no clique
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [start]);

  return (
    <NavigationContext.Provider value={{ pending, start }}>
      <Suspense fallback={null}>
        <RouteChangeListener onChange={done} />
      </Suspense>
      <TopProgress visible={pending} />
      {children}
    </NavigationContext.Provider>
  );
}

/** Esmaece a área enquanto uma navegação está em andamento e mostra um aviso centralizado. */
export function PendingRegion({ children, label = "Carregando…" }: { children: React.ReactNode; label?: string }) {
  const { pending } = useNavigationPending();
  return (
    <Box sx={{ position: "relative" }} aria-busy={pending}>
      <Box sx={{ opacity: pending ? 0.35 : 1, transition: "opacity 120ms", pointerEvents: pending ? "none" : "auto" }}>{children}</Box>
      {pending && (
        <Box sx={{ position: "absolute", inset: 0, display: "flex", alignItems: "flex-start", justifyContent: "center", pt: 3 }}>
          <Box
            role="status"
            sx={{ display: "flex", alignItems: "center", gap: 1, bgcolor: "background.paper", px: 2, py: 1, borderRadius: 99, boxShadow: "0 2px 10px rgba(0,0,0,.08)" }}
          >
            <CircularProgress size={16} thickness={5} />
            <Typography sx={{ fontSize: 13, fontWeight: 500 }}>{label}</Typography>
          </Box>
        </Box>
      )}
    </Box>
  );
}

/** Dentro de um <Link>: cobre o item clicado com um spinner enquanto ele carrega. O pai precisa de position: relative. */
export function LinkPendingOverlay({ color = "inherit", size = 18 }: { color?: string; size?: number }) {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return (
    <Box
      aria-hidden
      sx={{ position: "absolute", inset: 0, borderRadius: "inherit", display: "grid", placeItems: "center", bgcolor: "rgba(255,255,255,.55)", color }}
    >
      <CircularProgress size={size} thickness={5} color="inherit" />
    </Box>
  );
}

/** Dentro de um <Link>: troca o conteúdo (ex.: ícone de seta) por um spinner enquanto carrega. */
export function LinkPendingSwap({ children, size = 18 }: { children: React.ReactNode; size?: number }) {
  const { pending } = useLinkStatus();
  return pending ? <CircularProgress size={size} thickness={5} color="inherit" sx={{ display: "block" }} /> : <>{children}</>;
}
