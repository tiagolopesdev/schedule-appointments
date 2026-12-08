/* Service worker do PWA (Agendamento de Atendimentos).
 *
 * O que fica guardado no aparelho:
 *  - /_next/static/*  → JS/CSS/fontes com hash no nome: cache-first (nunca mudam).
 *  - /icons/*, ícones dos negócios → stale-while-revalidate.
 *  - /offline.html    → página mostrada quando não há internet.
 *
 * O que NUNCA fica guardado:
 *  - Páginas (HTML) e dados (RSC, server actions, /api): agenda, horários e clientes
 *    mudam o tempo todo e são privados. Sempre vêm da rede; sem rede → /offline.html.
 *
 * Ao mudar este arquivo, suba VERSION: os caches antigos são apagados na ativação.
 */
const VERSION = "v1";
const STATIC_CACHE = `static-${VERSION}`;
const RUNTIME_CACHE = `runtime-${VERSION}`;
const OFFLINE_URL = "/offline.html"; // HTML autossuficiente (não depende de JS do Next)
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png", "/icons/favicon-64.png"];
const MAX_STATIC_ENTRIES = 300;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keep = new Set([STATIC_CACHE, RUNTIME_CACHE]);
      for (const key of await caches.keys()) if (!keep.has(key)) await caches.delete(key);
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC_CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) {
    await cache.put(request, response.clone());
    trim(STATIC_CACHE, MAX_STATIC_ENTRIES);
  }
  return response;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(RUNTIME_CACHE);
  const hit = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch(() => hit);
  return hit || network;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return; // server actions e formulários: sempre rede
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // captcha, Google Agenda, WhatsApp…

  // Navegação (abrir/atualizar página): sempre da rede; sem internet → página offline
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const preloaded = await event.preloadResponse;
          if (preloaded) return preloaded;
          return await fetch(request);
        } catch {
          const cache = await caches.open(STATIC_CACHE);
          return (await cache.match(OFFLINE_URL)) || Response.error();
        }
      })(),
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (url.pathname.startsWith("/icons/") || /\/icone\/\d+$/.test(url.pathname) || url.pathname === "/favicon.ico") {
    event.respondWith(staleWhileRevalidate(request));
  }
  // Todo o resto (dados RSC, /api, manifests) segue direto para a rede.
});
