import { t as $t, tongue } from "./say.js";
// Полка на экране телефона и без интернета
const nav = navigator, web = !window.claude && location.protocol.startsWith("http"); // внутри Claude этого нельзя, там страница живёт в чужой рамке
export const apple = /iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1);
export const installed = matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
let ask = null, ready = false, full = false, tell = () => {};

/* На айфоне у иконки своя память, отдельная от Safari. Поэтому страницы едут в неё прямо в адресе: иконка запоминает адрес, с которым её поставили */
const pack = o => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
const unpack = s => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0))));
export function luggage(hash, all) { // достать страницы из адреса; что в телефоне новее, то не трогаем
  try {
    const { shelf, name } = unpack(hash), fresh = {};
    for (const [id, s] of Object.entries(shelf || {})) if (/^[\w-]+$/.test(id) && s && s.page > 0 && s.total > 1 && s.page <= s.total && Array.isArray(s.marks) && !(all[id]?.saved >= s.saved)) fresh[id] = { ...s, page: +s.page, total: +s.total };
    const w = shelf?.wall; if (w && Array.isArray(w.order) && !(all.wall?.saved >= w.saved)) fresh.wall = { order: w.order.filter(k => typeof k === "string"), why: Object.fromEntries(Object.entries(w.why || {}).filter(([, t]) => typeof t === "string")), notes: Object.fromEntries(Object.entries(w.notes || {}).filter(([, l]) => Array.isArray(l)).map(([k, l]) => [k, l.filter(n => typeof n?.t === "string").map(n => ({ t: n.t, ...(n.p > 0 && { p: +n.p }), ...(n.d > 0 && { d: +n.d }), ...(n.end && { end: true }), ...(n.pin && { pin: true }) }))])), saved: w.saved }; // стена любимых: порядок и заметки
    const t = shelf?.metro; if (Array.isArray(t?.open) && !(all.metro?.saved >= t.saved)) fresh.metro = { open: t.open.filter(x => typeof x === "string"), saved: t.saved }; // метро: какие древа уже показаны
    return { shelf: { ...all, ...fresh }, name: typeof name === "string" ? name.slice(0, 30) : "" };
  } catch { return null; }
}

const SHARE = `<svg viewBox="0 0 24 24" role="img" aria-label="${$t("квадрат со стрелкой вверх")}"><path d="M12 15V3.5M8 7l4-4 4 4M8 10.5H5.5V21h13V10.5H16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8.5v7M8.5 12h7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
export const strip = () => {
  const can = web && !installed && (apple || ask);
  return `${can ? `<button id="install"><img src="icons/icon-192.png" width="48" height="48" alt=""><span><b>${$t("Поставить полку на экран")}</b>${$t("Будет открываться как приложение")}</span></button>` : ""}${ready ? `<p>${full ? $t("Всё готово для чтения без интернета.") : $t("Полка сохранена в телефоне и откроется без интернета.")}</p><button id="renew">${$t("Проверить обновление")}</button>${news ? `<p role="status">${news}</p>` : ""}` : ""}`;
};
export async function install(card, all, name) {
  if (ask) { const a = ask; ask = null; a.prompt(); await a.userChoice.catch(() => {}); return tell(); }
  const back = location.href;
  history.replaceState(null, "", "#moi=" + pack({ shelf: all, name }));
  card.innerHTML = `<div class="howto"><button class="x" aria-label="${$t("Закрыть")}">×</button><img src="icons/icon-192.png" width="76" height="76" alt=""><h2>${$t("Полка на экране телефона")}</h2>
    <p>${$t("Сделай это прямо сейчас, не закрывая окошко: так на иконку переедут и твои страницы.")}</p>
    <ol><li><span>${$t("Нажми «Поделиться» {a} в Safari. Если кнопки не видно, она спрятана под тремя точками.", { a: SHARE })}</span></li><li><span>${$t("Выбери «На экран „Домой“» {a}. Возможно, список надо прокрутить вниз.", { a: PLUS })}</span></li><li><span>${$t("Нажми «Добавить».")}</span></li><li><span>${$t("Один раз открой полку с иконки, пока есть интернет. Она сохранится в телефоне.")}</span></li></ol>
    <p class="dim">${$t("Нужен именно Safari. Если сайт открылся внутри мессенджера, сначала открой его в Safari.")}</p></div>`;
  card.addEventListener("close", () => history.replaceState(null, "", back), { once: true });
  card.showModal(); card.scrollTop = 0;
}

/* ---------- Обновление ---------- */
// Новая версия качается сама при каждом открытии и возвращении. Полку никто не трогал или её свернули: включаем сразу. Если человек уже читает, показываем полоску с кнопкой.
let reg = null, old = false, touched = false, seen = 0, news = "";
const go = () => { if (reg?.waiting) reg.waiting.postMessage("go"); };
const busy = () => document.getElementById("card").open;
function offer() {
  if (!reg.waiting || !old) return; if (!document.hidden && document.documentElement.classList.contains("reading")) return; // посреди книги полоской не мешаем
  if (!busy() && (!touched || document.hidden)) return go();
  if (document.getElementById("update")) return;
  const b = document.createElement("div"); b.id = "update"; b.setAttribute("role", "status"); b.innerHTML = `<span>${$t("Вышла новая версия полки")}</span><button>${$t("Обновить")}</button><button class="x" aria-label="${$t("Позже")}">×</button>`; b.children[1].onclick = go; b.lastChild.onclick = () => b.remove(); document.body.append(b);
}
const loaded = w => new Promise(done => { const look = () => { if (w.state !== "installing") done(w.state !== "redundant"); }; w.addEventListener("statechange", look); look(); });
const check = () => { if (Date.now() - seen < 3e4) return; seen = Date.now(); reg.update().catch(() => { seen = 0; }); };
export async function renew() { // кнопка «Проверить обновление»
  const say = t => { news = t; tell(); };
  if (!reg) return location.reload();
  say($t("Проверяю…"));
  try { await reg.update(); } catch { return say($t("Не получилось проверить. Похоже, нет интернета.")); }
  const w = reg.installing || reg.waiting; if (!w) return say($t("Стоит последняя версия."));
  say($t("Скачиваю новую версию…"));
  if (!await loaded(w)) return say($t("Новая версия ещё выкладывается. Попробуй через пару минут."));
  go();
}
export async function boot(changed, leave) {
  tell = changed; if (!web) return;
  if (!apple) { const l = document.createElement("link"); l.rel = "manifest"; l.href = "app.webmanifest"; document.head.append(l); } // айфону описание не даём: с ним он забывает адрес со страницами
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); ask = e; tell(); });
  addEventListener("appinstalled", () => { ask = null; tell(); });
  if (installed) nav.storage?.persist?.().catch(() => {});
  const sw = nav.serviceWorker; if (!sw) return;
  for (const t of ["pointerdown", "keydown"]) addEventListener(t, () => { touched = true; }, true);
  try {
    old = !!sw.controller; seen = Date.now();
    sw.addEventListener("controllerchange", () => { if (!old) { old = true; return; } const again = () => { leave(); location.reload(); }; busy() ? document.getElementById("card").addEventListener("close", again, { once: true }) : again(); }); // открыта карточка или книга ещё встаёт на полку: ждём
    reg = await sw.register("sw.js", { updateViaCache: "none" });
    const follow = () => { if (reg.installing) loaded(reg.installing).then(ok => ok && offer()); };
    reg.addEventListener("updatefound", follow); follow(); offer();
    sw.ready.then(r => { ready = true; tell(); setTimeout(() => r.active?.postMessage({ heavy: true, lang: tongue }), 4000); }); // тяжёлое докачиваем, когда полка уже открылась
    sw.addEventListener("message", e => { if (e.data?.heavy) { full = true; tell(); } }); addEventListener("online", () => full || sw.controller?.postMessage({ heavy: true, lang: tongue }));
    // иконка на айфоне чаще всего не открывает полку заново, а достаёт её из фона, поэтому проверяем и тут
    document.addEventListener("visibilitychange", () => { if (document.hidden) return offer(); touched = false; offer(); check(); });
    for (const t of ["pageshow", "online"]) addEventListener(t, check);
    setInterval(() => document.hidden || check(), 6e5);
  } catch { /* без этого сайт работает как обычно, просто только с интернетом */ }
}
