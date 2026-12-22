// Хранит весь сайт в телефоне, чтобы он открывался без интернета.
// Строку FILES пишет tools/build_sw.py: имя файла и его отпечаток. Запускать после любой правки сайта, иначе обновление никто не увидит.
const FILES = {"app.webmanifest": "06c1ed6176b61133", "books/index.json": "6cae49fa152add42", "books/stepanchikovo/book.json": "ad257f861ced7687", "books/stepanchikovo/looks.json": "ea0d629f211033e2", "books/stepanchikovo/text.json": "39e3fc884cc43151", "books/sto-let/book.json": "77a9d73744497d1c", "books/sto-let/index.json": "b318f0d474835b9f", "books/sto-let/looks.json": "e62a8430ce363995", "css/style.css": "f6fbbda3051d9503", "fonts/golos-cyrillic.woff2": "2f175b8fc40ed4e8", "fonts/golos-latin.woff2": "f8d71091110f0113", "fonts/yeseva-cyrillic.woff2": "4e6c21a2d20410e6", "fonts/yeseva-latin.woff2": "0d4e9b9006711830", "icons/icon-180.png": "68d2163b67cf1c23", "icons/icon-192.png": "00d13335458a8669", "icons/icon-512.png": "dda842529400cd5b", "./": "01e64ff912045cb6", "js/app.js": "115f503a9a565f2a", "js/links.js": "e49d215755cd5d0e", "js/macondo.js": "10320aa5d12f1034", "js/map.js": "b17d2c57999c1cb5", "js/phone.js": "f87953a916309c50", "js/portrait.js": "bcd91d3c98f19834", "js/scenes.js": "b5df918b13b40348", "js/tree.js": "ecf2cad1446e8217", "js/village.js": "4a08878364b5f543"};
const NAME = "polka-725af4b357";
const sum = async r => [...new Uint8Array(await crypto.subtle.digest("SHA-256", await r.arrayBuffer()))].slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");

self.addEventListener("install", e => e.waitUntil((async () => {
  const mine = await caches.open(NAME), had = await Promise.all((await caches.keys()).filter(k => k.startsWith("polka-")).map(k => caches.open(k)));
  await Promise.all(Object.entries(FILES).map(async ([path, want]) => {
    for (const c of had) { const r = await c.match(path); if (r && await sum(r.clone()) === want) return c === mine || mine.put(path, r); } // файл не менялся, второй раз не качаем
    const r = await fetch(path, { cache: "reload" });
    if (!r.ok || await sum(r.clone()) !== want) throw new Error("не тот файл: " + path); // сайт ещё выкладывается, попробуем в другой раз
    await mine.put(path, r);
  }));
})()));

self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("polka-") && k !== NAME) await caches.delete(k);
  await clients.claim();
})()));

self.addEventListener("message", e => { if (e.data === "go") skipWaiting(); });

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url), base = new URL("./", location);
  if (e.request.method !== "GET" || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  let path = u.pathname.slice(base.pathname.length); if (!path || path === "index.html") path = "./";
  if (Object.hasOwn(FILES, path)) e.respondWith(caches.open(NAME).then(c => c.match(path)).then(r => r || fetch(e.request)));
});
