// Экран чтения: кнопки, ползунок, содержание, сноски, картинки. Страницы показывает движок: flow.js для текста, pages.js для PDF и комиксов.
import * as vault from "./vault.js";
import * as look from "./look.js";
import { Flow, partOf } from "./flow.js";
import { find, update, original } from "./library.js";
import { sayError } from "./sorry.js";
import { t, tn } from "../say.js";
import * as motion from "../motion.js";
import { span, journey } from "./goals.js";
import * as grab from "./grab.js";
import * as tempo from "./tempo.js";

const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const I = { back: '<path d="M15 5l-7 7 7 7"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>', ret: '<path d="M9 14L4 9l5-5M4 9h9a6 6 0 0 1 0 12h-3"/>', next: '<path d="M9 5l7 7-7 7"/>', find: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.500-4.500"/>', marks: '<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>', more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="4"/>', ribbon: '<path d="M7 3h10v18l-5-4-5 4z"/>' };
export const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const $ = s => root.querySelector(s); let root = null, b = null, eng = null, L = null, pos = {}, trail = [], bars = false, awakeLock = null, timer = 0, textMode = false, opened = 0, faces = [];
export const now = () => ({ b, eng, L, pos, root, textMode }); // для закладок, поиска и прочих частей
export const plug = { stage: [], bars: [], open: [], move: [], close: [], tap: [], drawn: [], refit: [], keys: {}, actions: {} }; // сюда подключаются остальные возможности

/* ---------- Открыть и закрыть ---------- */
export async function open(id, el) {
  if (b?.id === id && eng) return; if (b) await close(); root = el; b = find(id); if (!b) return false; opened = Date.now(); trail = []; bars = false; textMode = b.view === "text" && !!b.text; L = { ...look.load(), ...b.look };
  root.className = ""; root.innerHTML = `<div class="stage2" tabindex="-1"></div><p class="run head" aria-hidden="true"></p><p class="run foot"><span id="leftin"></span><button id="ret" hidden>${svg(I.ret)}<span></span></button><span id="pageno"></span></p><div class="shade" aria-hidden="true"></div>
  <header class="rbar rtop" inert><a href="#" class="ic" aria-label="${t("На полку")}">${svg(I.back)}</a><h1></h1><div class="tools"><button class="ic" id="ribbon" data-r="ribbon" aria-pressed="false">${svg(I.ribbon)}</button></div></header>
  <footer class="rbar rbot" inert><div id="sure" hidden><span></span><button></button></div><label class="long"><span class="vh">${t("Место в книге")}</span><input id="where" type="range" min="0" max="1000" step="1"><output></output></label><p id="tempo" hidden></p><div class="rkeys">${[["toc", I.list, t("Содержание")], ["find", I.find, t("Поиск")], ["marks", I.marks, t("Пометки")], ["look", "", t("Вид")], ["more", I.more, t("Ещё")]].map(([k, d, n]) => `<button class="ic" data-r="${k}">${d ? svg(d) : `<b class="aa">${t("Аа")}</b>`}<span>${n}</span></button>`).join("")}</div></footer><div id="rwait" role="status">${t("Открываю книгу…")}</div>`;
  $(".rtop h1").textContent = b.title; look.paint(root, L); document.documentElement.classList.add("reading"); wideScreen(true); root.dataset.kind = b.kind;
  try { await start(); } catch (e) { console.error(e); $("#rwait").innerHTML = `<p>${esc(sayError(e))}</p><a class="go" href="#">${t("На полку")}</a>`; return; }
  $("#rwait").hidden = true; update(id, x => ({ opened: Date.now(), done: x.done && (x.at || 0) < x.chars * .98 ? false : x.done })); for (const f of plug.open) f(); stayAwake(); if (!localStorage.getItem("taught")) teach();
}
async function start(at) {
  at ??= textMode ? (b.tat != null && pageOfText(b.tat) === b.at ? b.tat : b.text.pageAt[b.at] || 0) : b.at || 0; eng?.close(); const stage = $(".stage2"); stage.className = "stage2"; eye.disconnect(); eye.observe(stage); const on = { fit: lay, move, tap, link, image, edge, down: () => toggle(true), up: () => toc(), drawn: x => { for (const f of plug.drawn) f(x); } };
  if (b.kind === "text" || textMode) { const d = textMode ? { ...b.text, id: b.id, pid: b.id + ":text", lang: b.lang } : b; await dressFonts(d); eng = new Flow(stage, d, on); if (d.fs == null) { eng.look = { ...L, hyph: false }; d.fs = await eng.scale(); if (!textMode) { const fs = d.fs; vault.change("books", b.id, x => x && { ...x, fs }); } } }
  else { const { Pages } = await import("./pages.js"), f = await original(b), engine = b.engine === "pdf" ? await (await import("./formats/pdf.js")).openPDF(f, b.pass) : b.engine === "djvu" ? await (await import("./formats/djvu.js")).openDJVU(f) : await (await import("./formats/comic.js")).openComic(f, b.names); eng = new Pages(stage, { ...b, engine }, on); }
  for (const f of plug.stage) f(stage); lay(); await eng.show(at);
}
let sheetCss = null; async function dressFonts(d) { // стили и шрифты самой книги
  sheetCss ||= document.head.appendChild(document.createElement("style")); sheetCss.textContent = d.css || ""; for (const f of faces) document.fonts.delete(f); faces = []; if (L.own) for (const f of d.faces || []) try { const r = await vault.get("assets", [b.id, f.key]), face = new FontFace(f.name, r.data, { weight: f.weight, style: f.style }); await face.load(); document.fonts.add(face); faces.push(face); } catch { /* этот шрифт не прочёлся */ }
  const one = (look.FONTS.find(x => x[0] === L.font) || look.FONTS[0])[2]; if (!L.own) await Promise.race([Promise.all([document.fonts.load(`${L.bold} 19px ${one}`, "Абв"), document.fonts.load(`${L.bold} 19px ${one}`, "abc"), document.fonts.load(`italic ${L.bold} 19px ${one}`, "Абв")]), new Promise(r => setTimeout(r, 1500))]).catch(() => {}); // мерить страницы можно только нужным шрифтом
}
const lay = () => { look.paint(root, L); eng.setup(L); for (const f of plug.refit) f(); };
/* Размер страницы берём у самого места под текст, а не у окна: айфон отдаёт отступы под чёлку и нижнюю полоску с опозданием и без сигнала resize. Набрано на прежний размер, значит нижняя строка срезана и на следующую страницу уже не попадёт. */
let late = 0; const typing = () => document.activeElement?.matches("textarea,input:not([type=range],[type=checkbox])"); export const refit = () => {
  if (!b || !eng || eng.fits()) return; clearTimeout(late); late = setTimeout(async () => { if (!b || !eng || eng.fits()) return; if (typing() || eng.moving() || grab.now() || grab.busy()) return refit(); /* посреди дела страницу не дёргаем, вернёмся чуть позже */ const at = pos.at ?? eng.at; lay(); await eng.show(at); }, 120);
};
const eye = new ResizeObserver(refit);
export async function close() {
  if (!b) return; keep(true); eye.disconnect(); clearTimeout(late); for (const f of plug.close) f(); eng?.close(); eng = null; const id = b.id; b = null; clearTimeout(timer); document.documentElement.classList.remove("reading"); wideScreen(false); document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#1d5c3f"); if (sheetCss) sheetCss.textContent = ""; awakeLock?.release?.().catch(() => {}); awakeLock = null; $("#rpane")?.close?.(); if (pane?.open) pane.close(); root.innerHTML = ""; return id;
}
const wideScreen = on => { const m = document.querySelector("meta[name=viewport]"); if (m) m.content = "width=device-width, initial-scale=1" + (on ? ", viewport-fit=cover" : ""); }; // под чёлку заходим только в чтении: остальные экраны на это не рассчитаны
async function stayAwake() { try { if (!document.hidden && b && !awakeLock) { awakeLock = await navigator.wakeLock?.request("screen"); awakeLock?.addEventListener("release", () => awakeLock = null); } } catch { /* телефон не разрешил, гаснет как обычно */ } }

/* ---------- Место ---------- */
// at: где открыта книга; far: докуда она прочитана подряд. Прыжок вперёд far не двигает, пока читатель сам не скажет «дочитал досюда».
const scale = () => eng.d.chars, toBook = at => textMode ? pageOfText(at) : at, pageOfText = at => { const a = b.text.pageAt; let i = 0; while (i + 1 < a.length && a[i + 1] <= at) i++; return i; };
function move(p) {
  const first = pos.at == null; pos = { ...p, first }; const at = toBook(p.at); if (at <= (b.far || 0) || !b.away) { b.away = false; b.far = Math.max(b.far || 0, at); } b.at = at; if (textMode) b.tat = p.at; tick();
  const c = chapter(p.at); $(".head").textContent = c?.t || b.title; $("#pageno").textContent = p.page ? `${p.page}` : p.pages === 0 ? "" : `${Math.round(p.at / scale() * 100)}%`;
  const w = $("#where"); if (document.activeElement !== w || !w.dataset.drag) { w.value = Math.round(p.at / Math.max(1, scale() - 1) * 1000); w.style.setProperty("--v", w.value / 10 + "%"); } $(".long output").textContent = p.page ? t("{n} из {m}", { n: p.page, m: p.pages }) : `${Math.round(p.at / scale() * 100)}%`;
  const s = $("#sure"); s.hidden = !(b.away && at > (b.far || 0)); if (!s.hidden) { s.querySelector("span").textContent = t("Ты заглянул вперёд"); s.querySelector("button").textContent = t("Я дочитал досюда"); } returns(); for (const f of plug.move) f(pos); remain(); if (p.end >= scale() - 1 && !b.away && !b.done && !p.first) finish();
}
function remain() { // сколько ещё читать: по скорости в этой книге, пока её не знаем, только страницы
  if (!b || pos.at == null) return; const l = eng.d.toc || [], n = l.find(x => x.at > pos.at), from = pos.start ?? pos.at, end = scale(), last = pos.end >= end - 1, whole = b.done && last ? 0 : tempo.left(b, textMode, from, end), part = n && tempo.left(b, textMode, from, n.at), B = whole && span(whole), A = part && span(part), closing = n && (pos.left === 0 || pos.end >= n.at);
  const say = last ? [t("Конец книги")] : !whole ? [pos.left > 0 && pos.page ? t("До конца главы {n} стр.", { n: pos.left }) : closing ? t("Конец главы") : ""] : closing ? [t("Конец главы, до конца книги {b}", { b: B }), t("Конец главы, книга {b}", { b: B }), t("Книга {b}", { b: B })] : A ? [t("До конца: глава {a}, книга {b}", { a: A, b: B }), t("Глава {a}, книга {b}", { a: A, b: B }), t("Книга {b}", { b: B })] : [t("До конца книги {b}", { b: B }), t("Книга {b}", { b: B })];
  const e = $("#leftin"), f = $(".run.foot"); for (const s of say) { e.textContent = s; if (f.scrollWidth <= f.clientWidth) break; } // самое полное, что влезает
  const r = tempo.rate(b, textMode, from), own = tempo.own(b, textMode), sec = r && pos.end > from ? (pos.end - from) / r : 0, off = whole && tempo.trust(b, textMode), m = $("#tempo"), bits = [pos.left > 0 && pos.page && t("В главе ещё {n} стр.", { n: pos.left }), sec && (sec < 90 ? t("Эта страница: примерно {n} сек", { n: Math.max(5, Math.round(sec / 5) * 5) }) : t("Эта страница: примерно {n} мин", { n: Math.round(sec / 60) })), !r ? t("Время посчитаю через несколько страниц") : own < 6 && t("Пока считаю по другим книгам"), off && t("Обычно ошибаюсь на {n}%, это {m}", { n: Math.max(1, Math.round(off * 100)), m: span(Math.max(1, Math.round(whole * off))) })].filter(Boolean);
  m.textContent = bits.join(" · "); m.hidden = !bits.length;
}
function tick() { try { localStorage.setItem("at:" + b.id, JSON.stringify({ at: b.at, far: b.far, away: b.away, tat: b.tat, t: Date.now() })); } catch { /* запишем в базу */ } clearTimeout(timer); timer = setTimeout(keep, 1500); }
export function keep(hard) { if (!b) return; clearTimeout(timer); const { at, far, away, tat } = b; return vault.change("books", b.id, x => x && { ...x, at, far, away, tat, opened: Date.now(), saved: Date.now() }).catch(() => {}); }
export function jump(at, o = {}) { // прыжок: запоминаем, откуда, и спрашиваем, если это вперёд прочитанного
  if (!o.quiet) { trail.push(pos.at); if (trail.length > 20) trail.shift(); } if (toBook(at) > (b.far || 0) + (b.kind === "pages" ? 1 : 1500)) b.away = true; return eng.show(at).then(returns);
}
export function jumpPage(no) { const at = eng.atPage(no) ?? 0; if (!eng.goPage) return jump(at); trail.push(pos.at); if (toBook(at) > (b.far || 0) + 1500) b.away = true; return eng.goPage(no).then(returns); }
function returns() { const r = $("#ret"), last = trail.at(-1); r.hidden = last == null || last === pos.at; if (!r.hidden) { const n = eng.pageOf?.(last); r.querySelector("span").textContent = n ? t("назад на {n}", { n }) : t("назад"); r.setAttribute("aria-label", t("Вернуться туда, где был")); } }
export const chapter = at => { const l = eng?.d.toc || []; let c = null; for (const x of l) if (x.at <= at) c = x; else break; return c; };
function finish() { b.done = true; const finished = Date.now(); update(b.id, () => ({ done: true, far: b.far, finished })); for (const f of plug.done || []) f(b); }
function edge(d) { if (!(d > 0)) return; const j = b.done && journey(b), f = j?.whole && j.f.find(x => x.ok), m = s => span(Math.max(1, Math.round(s / 60))); say(f ? t("Книга прочитана за {a}. Прогноз был {b}.", { a: m(j.s), b: m(f.s) }) : j?.whole ? t("Книга прочитана за {a}.", { a: m(j.s) }) : t("Это последняя страница. Книга прочитана.")); }
let hush = 0; export function say(text, act, f) { let e = $("#rsay"); if (!e) { e = document.createElement("div"); e.id = "rsay"; e.setAttribute("role", "status"); root.append(e); } e.innerHTML = `<span>${esc(text)}</span>${act ? `<button>${esc(act)}</button>` : ""}`; if (act) e.querySelector("button").onclick = () => { e.hidden = true; f(); }; e.hidden = false; clearTimeout(hush); hush = setTimeout(() => e.hidden = true, act ? 7000 : 3200); }

/* ---------- Нажатия ---------- */
export function toggle(on = !bars) { bars = on; root.classList.toggle("bars", on); for (const x of root.querySelectorAll(".rbar")) x.inert = !on; if (on) for (const f of plug.bars) f(); }
const mirrored = () => b.rtl && b.kind === "pages" && !textMode; // манга листается справа налево
function tap(x, y, e) { for (const f of plug.tap) if (f(x, y, e)) return; if (bars) return toggle(false); const go = d => eng.turn(d); if (L.flow === "scroll") return toggle(true); const way = mirrored() ? -1 : 1; if (x < .27) return go(L.both ? 1 : -way); if (x > .73) return go(L.both ? 1 : way); toggle(true); }
async function link(at, a) { // сноска или ссылка внутри книги
  const s = a.textContent.trim(), note = a.dataset.n != null || a.closest("sup") || a.querySelector("sup") || (/^[\[({*]?[\d*†‡]{1,4}[\])}]?$/.test(s) && Math.abs(at - pos.at) > 200); if (!note) return jump(at);
  const n = partOf(eng.d.parts, at), p = eng.d.parts[n], box = document.createElement("div"); box.innerHTML = await eng.html(n); const { rangeAt } = await import("./norm.js"), r = rangeAt(box.firstElementChild, at - p.start), first = r.startContainer.parentElement.closest("li,p,div,td,dd,blockquote,section") || box; let out = "", x = first, len = 0; const sec = first.closest("section:not(.b-body)");
  if (sec && sec.textContent.length < 6000 && box.firstElementChild !== sec) out = sec.innerHTML; else while (x && len < 1500) { out += x.outerHTML; len += x.textContent.length; x = x.nextElementSibling; if (!x || /^\s*[\[({]?[\d*†‡]{1,4}[\])}.]?(\s|$)/.test(x.textContent) || x.querySelector("a[data-to]")) break; }
  const d = sheet(`<h2>${t("Сноска")}</h2><div class="bk fnote">${out}</div><button class="plainbtn" data-go>${t("Перейти к ней в книге")}</button>`, "tiny"); d.querySelectorAll(".fnote a").forEach(q => { if (!q.href) q.replaceWith(...q.childNodes); }); d.querySelectorAll(".fnote img[data-a]").forEach(async i => i.src = await eng.url(i.dataset.a)); d.querySelector("[data-go]").onclick = () => { d.close(); jump(at); };
}
function image(im) { // картинка во весь экран
  const d = document.createElement("dialog"); d.className = "photo"; d.innerHTML = `<button class="x" aria-label="${t("Закрыть")}">×</button><img src="${im.src}" alt="">`; root.append(d); d.showModal(); const p = d.querySelector("img"); let k = 1, x = 0, y = 0, m = null; const put = () => p.style.transform = `translate(${x}px,${y}px) scale(${k})`, pt = e => [...e.touches].map(q => [q.clientX, q.clientY]);
  d.addEventListener("touchstart", e => { const q = pt(e); m = q.length > 1 ? { d: Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]), k } : { p: q[0], x, y }; }, { passive: true }); d.addEventListener("touchmove", e => { e.preventDefault(); const q = pt(e); if (m.d && q.length > 1) k = Math.max(1, Math.min(8, m.k * Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]) / m.d)); else if (m.p) { x = m.x + q[0][0] - m.p[0]; y = m.y + q[0][1] - m.p[1]; } put(); }, { passive: false });
  d.addEventListener("touchend", e => { if (k === 1 && m?.p && Math.abs(y) > 90) d.close(); if (k === 1) { x = y = 0; put(); } }); p.addEventListener("dblclick", () => { k = k > 1 ? 1 : 2.5; x = y = 0; put(); }); d.addEventListener("click", e => { if (e.target !== p) d.close(); }); d.addEventListener("close", () => d.remove());
}

/* ---------- Выдвижные листы ---------- */
let pane = null; export function sheet(html, cls = "") {
  if (!pane) { pane = document.createElement("dialog"); pane.id = "pane"; document.body.append(pane); motion.pull(pane); pane.addEventListener("click", e => { if (e.target === pane ? !motion.fresh() : e.target.closest(".x,[data-shut]")) pane.close(); }); pane.addEventListener("close", () => { pane.onshut?.(); pane.onshut = null; }); }
  pane.className = cls; pane.onclick = pane.oninput = pane.onchange = null; pane.innerHTML = `<button class="x" aria-label="${t("Закрыть")}">×</button><div class="inpane">${html}</div>`; for (const k of root.style) if (k.startsWith("--")) pane.style.setProperty(k, root.style.getPropertyValue(k)); pane.style.colorScheme = root.style.colorScheme; pane.dataset.dark = root.dataset.dark; if (!pane.open) pane.showModal(); pane.scrollTop = 0; return pane;
}
export function toc() {
  const list = eng.d.toc || [], c = chapter(pos.at), hide = L.veil && !b.done, far = textMode ? b.text.pageAt[b.far] : b.far || 0; if (!list.length) return say(t("В этой книге нет содержания"));
  const d = sheet(`<h2>${t("Содержание")}</h2><ol class="tocl">${list.map((x, i) => { const ahead = x.at > far; return `<li style="--l:${Math.min(x.level, 4)}"><button data-i="${i}"${x === c ? ' aria-current="true"' : ""}${ahead ? ' class="ahead"' : ""}><span>${hide && ahead ? t("Впереди") : esc(x.t)}</span><i>${eng.pageOf(x.at) || ""}</i></button></li>`; }).join("")}</ol><label class="rflag"><span>${t("Прятать названия глав впереди")}<small>${t("Иногда они выдают сюжет")}</small></span><input type="checkbox" ${L.veil ? "checked" : ""}></label>`);
  d.onclick = e => { const q = e.target.closest("[data-i]"); if (q) { d.close(); toggle(false); jump(list[+q.dataset.i].at); } }; d.onchange = e => { set({ veil: e.target.checked }, true); toc(); }; d.querySelector("[aria-current]")?.scrollIntoView({ block: "center" });
}

/* ---------- Вид ---------- */
function set(part, light) { // light: разбивка не меняется
  L = { ...L, ...part }; if (b.look) { b.look = { ...b.look, ...part }; const v = b.look; vault.change("books", b.id, x => x && { ...x, look: v, saved: Date.now() }); } else look.save({ ...look.load(), ...part }); look.paint(root, L); if (pane?.open) for (const k of root.style) if (k.startsWith("--")) pane.style.setProperty(k, root.style.getPropertyValue(k)); if (light) return;
  clearTimeout(set.t); set.t = setTimeout(async () => { if (!b) return; const at = pos.at; if ("own" in part || "font" in part || "bold" in part) await dressFonts(eng.d); lay(); await eng.show(at); }, 90);
}
export const prefer = set;
export function looks() {
  const kind = b.kind === "pages" && !textMode ? "pages" : "text", tail = b.engine === "comic" ? `<label class="rflag"><span>${t("Листать справа налево")}<small>${t("Так читают мангу")}</small></span><input type="checkbox" data-flag="@rtl" ${b.rtl ? "checked" : ""}></label>` : b.engine ? `<h3>${b.engine === "pdf" ? t("Как читать PDF") : t("Как читать DjVu")}</h3><div class="pick"><button data-pdf="page" aria-pressed="${!textMode}">${t("Страницами")}</button><button data-pdf="text" aria-pressed="${textMode}">${t("Просто текстом")}</button></div>` : "";
  const d = sheet(look.panel(L, { mine: !!b.look, kind, faces: eng.d.faces?.length }) + tail, "rlow"), openD = d.querySelector("details"), redo = () => { const y = d.scrollTop, o = d.querySelector("details")?.open; looks(); if (o) d.querySelector("details").open = true; d.scrollTop = y; };
  d.onclick = async e => { const q = e.target.closest("button"); if (!q) return; if (q.dataset.set) { const [k, v] = q.dataset.set.split(":"), val = v === "true" ? true : v, p = k === "font" ? { font: v, own: false } : k === "theme" && look.THEMES[v] ? { theme: v, [look.THEMES[v][4] ? "dark" : "light"]: v } : { [k]: val }; set(p, k === "theme" || k === "anim"); redo(); } else if (q.dataset.step) { const [k, s] = q.dataset.step.split(":"); set({ [k]: look.step(L, k, +s)[k] }); redo(); } else if (q.dataset.reset != null) { const { theme, light, dark, dim } = L; set({ ...look.BASE, theme, light, dark, dim, veil: L.veil }); redo(); } else if (q.dataset.easy != null) { set({ font: "andika", own: false, size: Math.max(22, L.size), line: 1.8, letter: .04, word: .16, just: false, hyph: false, gap: .6, indent: 0 }); redo(); } else if (q.dataset.pdf) { const text = q.dataset.pdf === "text"; if (text !== textMode) { d.close(); await swap(text); } } };
  d.oninput = e => { if (e.target.dataset.range) set({ dim: +e.target.value }, true); }; d.onchange = e => { const k = e.target.dataset.flag, on = e.target.checked; if (!k) return; if (k === "@rtl") { b.rtl = on; eng.d.rtl = on; vault.change("books", b.id, x => x && { ...x, rtl: on, saved: Date.now() }); lay(); eng.show(pos.at); } else if (k === "@mine") { b.look = on ? { ...L } : undefined; const v = b.look; vault.change("books", b.id, x => { if (!x) return null; const { look: _, ...r } = x; return v ? { ...r, look: v } : r; }); if (!on) { L = look.load(); set({}); redo(); } } else { set({ [k]: on }, k === "both"); } };
}
async function swap(text) { // PDF ⇄ просто текст, место сохраняется
  const w = $("#rwait"); w.hidden = false; w.textContent = t("Достаю текст из страниц…"); try { if (text && !b.text) { const { pdfText } = await import("./add.js"); const r = await pdfText(b, x => w.textContent = t("Достаю текст из страниц: {n}%", { n: Math.round(x * 100) })); b.text = r.text; } const page = textMode ? pageOfText(pos.at) : pos.at; textMode = text; b.view = text ? "text" : "page"; vault.change("books", b.id, x => x && { ...x, view: b.view }); trail = []; pos = {}; root.dataset.kind = text ? "text" : b.kind; await start(text ? b.text.pageAt[page] : page); w.hidden = true; } catch (e) { console.error(e); w.hidden = true; say(e?.code === "notext" ? t("Здесь только картинки страниц, самого текста в файле нет.") : sayError(e)); }
}

/* ---------- Первый раз: куда нажимать ---------- */
function teach() { const e = document.createElement("div"); e.id = "teach"; e.innerHTML = `<p>${svg(I.back)}${t("Назад")}</p><p class="mid">${t("Нажми сюда: кнопки, содержание и вид")}</p><p>${svg(I.next)}${t("Дальше")}</p>`; root.append(e); e.addEventListener("click", () => { e.remove(); try { localStorage.setItem("taught", 1); } catch { /* покажем ещё раз */ } }); }

/* ---------- События ---------- */
let wired = false; export function wire(el) {
  if (wired) return; wired = true; root = el;
  el.addEventListener("click", e => { const r = e.target.closest("[data-r]")?.dataset.r; if (r === "toc") toc(); else if (r === "look") looks(); else if (r) plug.actions[r]?.(); else if (e.target.closest("#ret")) { const at = trail.pop(); if (at != null) eng.show(at).then(returns); } else if (e.target.closest("#sure button")) { b.far = b.at; b.away = false; $("#sure").hidden = true; tick(); for (const f of plug.move) f(pos); } });
  el.addEventListener("input", e => { if (e.target.id !== "where") return; const w = e.target; w.dataset.drag = 1; w.style.setProperty("--v", w.value / 10 + "%"); const at = Math.round(w.value / 1000 * (scale() - 1)), c = chapter(at), hide = L.veil && toBook(at) > (b.far || 0); $(".long output").textContent = [eng.pageOf(at) || Math.round(w.value / 10) + "%", hide ? "" : c?.t].filter(Boolean).join(" · "); });
  el.addEventListener("change", e => { if (e.target.id !== "where") return; delete e.target.dataset.drag; jump(Math.round(e.target.value / 1000 * (scale() - 1))); });
  document.addEventListener("keydown", e => { if (!b || !eng || document.querySelector("dialog[open]") || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.target.id !== "where" || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key, rtl = mirrored() ? -1 : 1; if (e.target.id === "where" && /^Arrow/.test(k)) return; if (k === "ArrowRight") eng.turn(rtl); else if (k === "ArrowLeft") eng.turn(-rtl); else if (k === "PageDown" || (k === " " && !e.shiftKey && !e.target.closest("button,a"))) eng.turn(1); else if (k === "PageUp" || (k === " " && e.shiftKey)) eng.turn(-1); else if (k === "Escape") { if (bars) location.hash = ""; else toggle(true); } else if (k === "Enter" && e.target === document.body) toggle(); else if (plug.keys[k]) plug.keys[k](); else if (k === "/" || k === "f") plug.actions.find?.(); else if (k === "t") toc(); else return; e.preventDefault(); });
  addEventListener("resize", refit);
  document.addEventListener("visibilitychange", () => { if (document.hidden) keep(true); else { stayAwake(); refit(); } }); addEventListener("pagehide", () => keep(true)); look.onNight(() => { if (b) look.paint(root, L); });
}
