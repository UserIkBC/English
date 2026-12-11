// Service worker de English: funciona sin conexión.
// - Al instalarse precarga todas las páginas y los scripts/estilos que usan.
// - Páginas: red primero; si no hay conexión, la copia guardada.
// - Datos de navegación interna (RSC): nunca se guardan. Sin conexión fallan,
//   y Next.js recurre entonces a una navegación completa, que sí sale de la caché.
// - Recursos estáticos (/_next/static, iconos): caché primero y actualización en segundo plano.
const VERSION = "v12";
const PAGES = `pages-${VERSION}`;
const ASSETS = `assets-${VERSION}`;
const READING_TYPES = [
  "r-short-mc",
  "r-gap-mc-1",
  "r-gap-mc-5",
  "r-open-gap-5",
  "r-mc-5",
  "r-mc-2",
  "r-missing-para",
  "r-missing-sentence",
  "r-multi-match",
];
const LISTENING_TYPES = ["l-mc-1", "l-mc-2", "l-mc-5", "l-sentence", "l-match-1", "l-match-2"];
// Same list as VOCAB_CATEGORIES in src/content/schema/vocab.ts.
const VOCAB_CATEGORIES = ["legal", "phrasal-verb", "false-friend", "collocation", "idiom", "linking-formal", "general-c1", "confusable", "dependent-preposition", "word-formation", "exam-phrase"];
const SHELL = [
  "/",
  "/exam",
  "/read",
  "/vocab",
  "/vocab/review",
  "/vocab/mine",
  "/vocab/word",
  "/vocab/reported",
  "/vocab/practice",
  ...VOCAB_CATEGORIES.map((c) => `/vocab/${c}`),
  "/notes",
  "/legal",
  "/account",
  ...READING_TYPES.map((t) => `/exam/reading/${t}`),
  ...LISTENING_TYPES.map((t) => `/exam/listening/${t}`),
  "/exam/mock/reading",
  "/exam/mock/listening",
  "/exam/writing",
  "/exam/writing/1",
  "/exam/writing/2",
];

const STATIC_RE = /\/_next\/static\/[^"'\s)\\]+/g;

async function precachePage(pages, assets, path) {
  const res = await fetch(path, { cache: "reload" });
  if (!res.ok) return;
  const html = await res.clone().text();
  await pages.put(path, res);
  const urls = [...new Set(html.match(STATIC_RE) || [])];
  await Promise.allSettled(
    urls.map(async (u) => {
      if (await assets.match(u)) return;
      const r = await fetch(u);
      if (r.ok) await assets.put(u, r);
    }),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const [pages, assets] = await Promise.all([caches.open(PAGES), caches.open(ASSETS)]);
      await Promise.allSettled([
        ...SHELL.map((p) => precachePage(pages, assets, p)),
        pages.add("/manifest.webmanifest"),
      ]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => ![PAGES, ASSETS].includes(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

function isAsset(url) {
  return url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/");
}

function isRsc(req, url) {
  return req.headers.has("RSC") || req.headers.has("Next-Router-Prefetch") || url.searchParams.has("_rsc");
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (isAsset(url)) {
    event.respondWith(
      caches.open(ASSETS).then(async (cache) => {
        const hit = await cache.match(url.pathname + url.search, { ignoreVary: true });
        const fresh = fetch(req)
          .then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(() => hit || Response.error());
        return hit || fresh;
      }),
    );
    return;
  }

  // API (cuenta y sincronización): siempre red, nunca caché.
  if (url.pathname.startsWith("/api/")) return;

  // Navegación interna de Next.js: solo red. Sin conexión, error → navegación completa.
  if (isRsc(req, url)) {
    event.respondWith(fetch(req).catch(() => Response.error()));
    return;
  }

  // Páginas: red primero, caché si no hay conexión.
  event.respondWith(
    caches.open(PAGES).then(async (cache) => {
      try {
        const res = await fetch(req);
        if (res.ok && req.mode === "navigate") cache.put(url.pathname, res.clone());
        return res;
      } catch {
        const hit = await cache.match(url.pathname, { ignoreVary: true });
        if (hit) return hit;
        if (req.mode === "navigate") return (await cache.match("/", { ignoreVary: true })) || Response.error();
        return Response.error();
      }
    }),
  );
});
