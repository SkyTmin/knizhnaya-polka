// Хранит весь сайт в телефоне, чтобы он открывался без интернета.
// Строку FILES пишет tools/build_sw.py: имя файла и его отпечаток. Запускать после любой правки сайта, иначе обновление никто не увидит.
const FILES = {"app.webmanifest": "06c1ed6176b61133", "books/index.json": "f1621558ea45e316", "books/krotkaya/book.json": "e77b3e452fae5e1c", "books/krotkaya/looks.json": "44136fa355b3678a", "books/krotkaya/text.json": "0b3422c725173fe1", "books/metro.json": "e7d6170255fe7418", "books/slaboe/book.json": "fde58e5256ea77bd", "books/slaboe/looks.json": "ca3d163bab055381", "books/slaboe/text.json": "aeda14dc5caf92f4", "books/son/book.json": "0e07e464001ce6a8", "books/son/looks.json": "44136fa355b3678a", "books/son/text.json": "6a6394f27754f58b", "books/stepanchikovo/book.json": "af4ba7b4243d31fc", "books/stepanchikovo/looks.json": "ea0d629f211033e2", "books/stepanchikovo/text.json": "39e3fc884cc43151", "books/sto-let/book.json": "af5f0017cf357747", "books/sto-let/index.json": "b318f0d474835b9f", "books/sto-let/looks.json": "e62a8430ce363995", "books/unizhennye/book.json": "8f75c6147760e03f", "books/unizhennye/looks.json": "ca3d163bab055381", "books/unizhennye/text.json": "4353c3046ea3b1cc", "css/cameo.css": "ae282c6a6a5131a3", "css/candle.css": "dcc72737aabec833", "css/desk.css": "abfd5c20f27b37eb", "css/etch.css": "7e8baf1bc938bce5", "css/hall.css": "294d0786da9fb732", "css/metro.css": "da29d2af7cc4c5cc", "css/style.css": "e7d7ae3e0985caeb", "fonts/display-cyrillic.woff2": "2aebca2d8e304122", "fonts/display-latin.woff2": "fd8b2ab849b1a3e8", "fonts/golos-cyrillic.woff2": "2f175b8fc40ed4e8", "fonts/golos-latin.woff2": "f8d71091110f0113", "fonts/oranienbaum-cyrillic.woff2": "076ad3ef04f90d2d", "fonts/oranienbaum-latin.woff2": "9e993f98e6f9e858", "fonts/podkova-cyrillic.woff2": "fc50e46df41f47ae", "fonts/podkova-latin.woff2": "4b54933a7af76112", "fonts/standard-cyrillic-400.woff2": "49d5afd6386bf3f2", "fonts/standard-cyrillic-700.woff2": "46b2eddd9d4344e4", "fonts/standard-latin-400.woff2": "52d24e5960257c67", "fonts/standard-latin-700.woff2": "c2f2e80290b457a7", "fonts/vibes-cyrillic.woff2": "80b935e653c6426a", "fonts/vibes-latin.woff2": "c59dc73d29daf142", "fonts/yeseva-cyrillic.woff2": "4e6c21a2d20410e6", "fonts/yeseva-latin.woff2": "0d4e9b9006711830", "icons/icon-180.png": "68d2163b67cf1c23", "icons/icon-192.png": "00d13335458a8669", "icons/icon-512.png": "dda842529400cd5b", "./": "05094cccafbaec57", "js/app.js": "a827c7c95e41f652", "js/burin.js": "8358082d99623f2c", "js/cameo.js": "f8be2940f9f954ff", "js/candle.js": "a0b62d70ce349341", "js/desk.js": "2bc98a0f29970780", "js/etch.js": "c9b939ec20301ce5", "js/hall.js": "af075c3248677784", "js/isles.js": "6cffcb7ad99cf364", "js/links.js": "6b2076194fcb3214", "js/macondo.js": "10320aa5d12f1034", "js/map.js": "1a9f7298e7bdad89", "js/metro.js": "909512ce7d4a8ff2", "js/motion.js": "808e2d0dfbef4fd3", "js/petersburg.js": "f50af414c70f44ab", "js/phone.js": "66e1ddbc118cb497", "js/plates.js": "647492fefa7adc76", "js/portrait.js": "bcd91d3c98f19834", "js/scenes.js": "b5df918b13b40348", "js/tree.js": "ecf2cad1446e8217", "js/village.js": "4a08878364b5f543"};
const NAME = "polka-f218e5fcc8";
// Версии, которые сами обновляться толком не умели: ждали второго открытия. Их страницы переключаем отсюда.
const SLOW = ["polka-725af4b357", "polka-4e77650c5f", "polka-1ae8aa459f"];
const sum = async r => [...new Uint8Array(await crypto.subtle.digest("SHA-256", await r.arrayBuffer()))].slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");

self.addEventListener("install", e => e.waitUntil((async () => {
  const slow = (await caches.keys()).some(k => SLOW.includes(k)), mine = await caches.open(NAME), had = await Promise.all((await caches.keys()).filter(k => k.startsWith("polka-")).map(k => caches.open(k)));
  await Promise.all(Object.entries(FILES).map(async ([path, want]) => {
    for (const c of had) { const r = await c.match(path); if (r && await sum(r.clone()) === want) return c === mine || mine.put(path, r); } // файл не менялся, второй раз не качаем
    const r = await fetch(`${path}?${want}`, { cache: "reload" }); // отпечаток в адресе: иначе сервер ещё минут десять может отдавать прошлый файл
    if (!r.ok || await sum(r.clone()) !== want) throw new Error("не тот файл: " + path); // сайт ещё выкладывается, попробуем в другой раз
    await mine.put(path, new Response(await r.blob(), { headers: { "content-type": r.headers.get("content-type") || "" } }));
  }));
  if (slow) await skipWaiting();
})()));

self.addEventListener("activate", e => e.waitUntil((async () => {
  const slow = (await caches.keys()).some(k => SLOW.includes(k));
  for (const k of await caches.keys()) if (k.startsWith("polka-") && k !== NAME) await caches.delete(k);
  await clients.claim();
  if (slow) for (const c of await clients.matchAll({ type: "window" })) { const u = new URL(c.url); u.search = "?v=" + NAME; c.navigate(u.href).catch(() => {}); } // не ждём: страница откроется, когда мы закончим
})()));

self.addEventListener("message", e => { if (e.data === "go") skipWaiting(); });

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url), base = new URL("./", location);
  if (e.request.method !== "GET" || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  let path = u.pathname.slice(base.pathname.length); if (!path || path === "index.html") path = "./";
  if (Object.hasOwn(FILES, path)) e.respondWith(caches.open(NAME).then(c => c.match(path)).then(r => r || fetch(e.request)));
});
