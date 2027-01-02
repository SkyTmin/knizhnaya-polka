import { sections } from "./chart/parts.js";
import { portrait, shadow, svg } from "./portrait.js";
import { backdrop, THINGS } from "./scenes.js";
import { find, flying } from "./macondo.js";
import "./village.js";
import * as desk from "./desk.js";
import * as candle from "./candle.js";
import * as cameo from "./cameo.js";
import * as etch from "./etch.js";
import { layout, draw as drawTree, kinship, flower, coin, heart as mark } from "./tree.js";
import { mount } from "./map.js";
import * as phone from "./phone.js";
import * as motion from "./motion.js";
import { setup } from "./hall.js";
import { setup as underground } from "./metro.js";
import { stage, icon, label, KINDS, useKinds } from "./links.js";
import * as lib from "./read/library.js";
import * as reader_ from "./read/reader.js";
import { sayError } from "./read/sorry.js";
import { wire as extras } from "./read/extras.js";
import * as shelves from "./read/shelves.js";
import * as goals from "./read/goals.js";
import * as stats from "./read/stats.js";
import * as lock from "./read/lock.js";
import * as cheer from "./read/cheer.js";
import { fetched, t, tn, form, dress, bits, folds, glue, tongue, LANGS, READY } from "./say.js";
import * as stock from "./chart/stock.js";
import { skinOf } from "./chart/skin.js";
import * as cast from "./read/cast.js";
import { readable } from "./chart/whole.js";
import * as ledger from "./chart/ledger.js";
import * as studio from "./chart/studio.js";
import * as sofar from "./read/sofar.js";
import { HOSTS } from "./chart/brain.js";
import { offer } from "./chart/pitch.js";
import { t as $t } from "./say.js";

// Чужие книги показываем у себя, поэтому запрещаем странице любые программы, кроме собственных. Внутри Claude страница живёт в чужой рамке, там правила свои
if (!window.claude) { const m = document.createElement("meta"); m.httpEquiv = "Content-Security-Policy"; m.content = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self' blob: data:; media-src 'self' blob:; connect-src 'self' blob: data: " + HOSTS + "; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'"; document.head.prepend(m); }

const $ = id => document.getElementById(id);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const load = async path => { const r = await fetch(path); if (!r.ok) throw new Error(path + " " + r.status); return r.json(); };
const plural = form;
const TABS = [["now", $t("Сейчас")], ["people", $t("Герои")], ["ties", $t("Связи")], ["past", $t("История")], ["words", $t("Слова")]];
// Книгам про большую семью нужно древо: связи переезжают к нему, а слова в сундук с находками
const FAMILY = [["now", $t("Сейчас")], ["tree", $t("Древо")], ["people", $t("Герои")], ["past", $t("История")], ["chest", $t("Сундук")]];
const TINT = { family: "#ffd97a", house: "#f7b3c6", guests: "#a9d8f2", servants: "#b9e08a", past: "#d5cbe6" };

// Книга со своим видом (поле skin): свои вкладки, портреты, экраны. Чего в нём нет, берётся общее
const SKINS = { desk, candle, cameo, etch };
const own = () => SKINS[book?.skin] || (book && stock.charts.has(book.id) ? skinOf(book) : undefined), planted = () => !!(book.tree || own()?.grove); // есть ли у книги древо: родовое или своё
const ctx = pos => ({ book, pos, got: new Set(cur().got || []), isNew: x => isNew(x, pos) });
let base = [], catalog = [], book = null, looks = {}, text = null, tab = "now", pending = null, sel = [], focus = null, web = false, full = false, map = null, kind = null, wish = null, spots = null, cams = {}, steps = [], step = -1, stepsOf = "", back = null;
const groupOf = p => (p.moves || []).filter(m => m.at <= place()).at(-1)?.group ?? p.group; // ряд героя на этой странице
const tint = p => book.groups.find(g => g.id === groupOf(p))?.tint || TINT[groupOf(p)];
const person = id => book.people.find(p => p.id === id);

/* ---------- Сохранение: сразу в браузер, потом в личную базу, чтобы страница была одна на всех устройствах ---------- */
const store = {
  all: {}, db: null, uid: null, ready: false, busy: false, dirty: new Set(),
  boot() {
    try { this.all = JSON.parse(localStorage.getItem("shelf") || "{}") || {}; } catch { this.all = {}; }
    this.remote();
  },
  get(id) { return this.all[id] || null; },
  set(id, s) {
    this.all[id] = { ...s, saved: Date.now() };
    try { localStorage.setItem("shelf", JSON.stringify(this.all)); } catch { /* память браузера закрыта, останется база */ }
    this.dirty.add(id); this.flush();
  },
  drop(id) { delete this.all[id]; this.dirty.delete(id); try { localStorage.setItem("shelf", JSON.stringify(this.all)); } catch { /* пропадёт после перезагрузки */ } },
  async remote() {
    try {
      const [db, user] = await Promise.all([window.claude?.use("db"), window.claude?.use("user")]);
      if (!db || !user) return;
      this.uid = await user.id(); this.db = db;
      if (!this.uid) return;
      for (const b of [...catalog, { id: "wall" }, { id: "metro" }, { id: "mail" }]) { // wall: порядок и подписи на стене любимых, metro: какие древа уже показаны на карте
        const snap = await db.doc(`data/users/${this.uid}/${b.id}`).get();
        if (snap.metadata?.fromCache && !snap.exists) return;
        const far = snap.exists ? snap.data() : null, near = this.all[b.id];
        if (far && (!near || far.saved > near.saved)) {
          this.all[b.id] = { ...far }; this.dirty.delete(b.id);
          try { localStorage.setItem("shelf", JSON.stringify(this.all)); } catch { /* не страшно */ }
          if (!$("page").matches(":focus") && !$("total").matches(":focus") && !$("card").querySelector("textarea:focus")) route();
        } else if (near && (!far || near.saved > far.saved)) this.dirty.add(b.id);
      }
      this.ready = true; this.flush();
    } catch { /* без базы всё работает, просто не переносится между устройствами */ }
  },
  async flush() {
    if (!this.ready || this.busy) return;
    this.busy = true;
    while (this.dirty.size) {
      const id = this.dirty.values().next().value; this.dirty.delete(id);
      try { await this.db.doc(`data/users/${this.uid}/${id}`).set(this.all[id]); } catch { this.dirty.add(id); break; }
    }
    this.busy = false;
  },
};

/* ---------- Страница → место в книге ---------- */
// Точки привязки: первая страница = начало, за последней = конец, между ними места, найденные по словам.
// lead: сколько страниц в файле стоит до начала рассказа
const knots = (s, lead = book?.lead || 0) => { const a = 1 + Math.min(lead, Math.max(0, s.total - 2)); return [[a, 0], ...(s.marks || []).filter(m => m[0] > a), [s.total + 1, 1]]; };
const lift = () => { catalog = [...base.filter(c => !stock.hidden.has(c.id)), ...stock.entries()]; }; // к нашим книгам добавляем карты читателя
const interp = (k, x, a, b) => { let i = 1; while (i < k.length - 1 && x > k[i][a]) i++; const p = k[i - 1], q = k[i]; return p[b] + (q[b] - p[b]) * Math.min(1, Math.max(0, (x - p[a]) / (q[a] - p[a] || 1))); };
const toPos = (s, page) => s.pos != null && page === s.page ? s.pos : interp(knots(s), page, 0, 1); // pos: точное место, если книгу читают прямо здесь
const cur = () => store.get(book.id);
let held = null; // место, на котором показываем героя прямо из текста книги
const place = () => { if (held != null) return held; const s = cur(); return !s ? -1 : s.done ? 1 : toPos(s, s.page); };
const since = () => cur()?.from ?? -1;

const keepsake = s => s?.guess ? { guess: s.guess } : {}; // догадки не зависят от того, как меняется страница
function move(page, total, sure) {
  const s = cur(), limit = Math.max(20, total * .08);
  if (s && !sure && !s.done && page > s.page * total / s.total + limit) {
    pending = [page, total];
    $("msg").innerHTML = `${$t("Была страница {a}, а теперь {b}. Прыгаем? Там могут быть непрочитанные события.", { a: s.page, b: page })} <br><button id="yes">${$t("Да, я уже тут")}</button><button id="no">${$t("Нет, опечатка")}</button>`;
    $("yes").onclick = () => { const [p, t] = pending; move(p, t, true); };
    $("no").onclick = () => { $("msg").textContent = ""; fillForm(); };
    return;
  }
  const before = s ? place() : -1;
  let marks = s?.marks || [];
  if (s && s.total !== total) marks = marks.map(([p, a]) => [1 + (p - 1) * total / s.total, a]).filter(([p]) => p > 1 && p < total + 1);
  const next = { page, total, read: Date.now(), marks, fav: s?.fav || [], got: s?.got || [], ...keepsake(s) };
  const now = toPos(next, page);
  next.from = !s ? -1 : now > before ? before : Math.min(s.from ?? -1, now);
  store.set(book.id, next); if (here && s && now > before) goals.paged(Math.round(page - s.page * total / s.total));
  $("msg").textContent = ""; pending = null; draw(true);
  if (s) motion.roll($("page"), s.page, page);
}
const near100 = x => x >= 1 ? 100 : Math.min(99, Math.round(x * 100)); let bypage = false; // читатель сам захотел вписать страницу, хотя книга читается здесь
function hereBar(s) { // читаешь прямо здесь: вместо номера страницы доля книги и кнопка обратно в текст
  const el = $("herebar"), b = here && mates(book.id)[0], live = s?.pos != null && b, can = here && !lib.mine.off; $("pageform").hidden = !!live && !bypage; el.hidden = !can || (!s && !live); if (el.hidden) return void (el.innerHTML = "");
  el.innerHTML = live && !bypage ? `<b>${s.done ? $t("Прочитана") : $t("Прочитано {a}%", { a: near100(s.pos) })}</b><a class="go" href="#chitat=${esc(b.id)}">${s.done ? $t("Открыть книгу") : $t("Читать дальше")}</a><button id="bypage" aria-label="${$t("Вписать страницу")}">№</button>` : `${b ? `<a class="go" href="#chitat=${esc(b.id)}">${$t("Читать книгу")}</a>` : `${ours(book) ? `<button data-readhere>${$t("Читать прямо здесь")}</button>` : ""}${fileBtn(book.id, ours(book) ? $t("Свой файл") : $t("Добавить файл книги"))}`}${live ? `<button id="byplace">${$t("Скрыть номер")}</button>` : ""}`;
}
const ours = b => !b.search && !stock.charts.has(b.id); // текст этой книги лежит у нас, файл не обязателен
const fileBtn = (id, name, cls = "") => `<label class="attach ${cls}"><span>${name}</span><input type="file" data-attach="${esc(id)}" aria-label="${name}"></label>`;
async function attach(id, files) { // свой файл к карте, которая уже стоит на полке: подключаем, только если текст и правда тот
  const c = $("card"), e = catalog.find(x => x.id === id); if (!files.length || !e) return; delete c.dataset.book; const all = await lib.bring(files, { card: c, redraw() {} }); if (!all?.length) return redraw(); const title = c.querySelector("h2");
  let good = null; for (const x of all) { const b = lib.find(x); if (!b) continue; if (stock.linkOf(b.id)?.chart === id || (readable(b) && (await stock.tie(b, id).catch(() => ({}))).ok)) { good = b; break; } }
  if (good) { await tied(good); await lib.update(good.id, () => ({ hidden: false, opened: Date.now() })); c.close(); redraw(); return undo(t("Файл добавлен к книге «{name}»", { name: e.title }), () => { location.hash = "chitat=" + good.id; }, t("Читать")); }
  const b = lib.find(all[0]); redraw(); c.innerHTML = `<div class="added" data-id="${esc(b.id)}"><button class="x" aria-label="${t("Закрыть")}">×</button><h2>${t("Этот файл не подошёл")}</h2><p>${readable(b) ? t("Текст в нём не совпал с книгой «{name}». Скорее всего, это другая книга или другой перевод. Карта к нему показывала бы события не вовремя, поэтому я их не соединил.", { name: e.title }) : t("В этом файле нет текста, который можно сверить с книгой. Подойдёт EPUB, FB2, MOBI или обычный текст.")}</p><p>${t("Сам файл стоит на полке отдельно, читать его можно.")}</p>${readable(b) && !window.claude ? `<p>${t("Нейросеть может сделать к этому файлу его собственную карту: героев, связи и события.")}</p>` : ""}<div class="deeds">${readable(b) && !window.claude ? `<button class="go" data-makemap>${t("Создать карту книги")}</button>` : ""}<a${readable(b) ? "" : ' class="go"'} href="#chitat=${esc(b.id)}" data-read>${t("Читать без карты")}</a><button data-do="gone" class="risky">${t("Убрать с полки")}</button></div></div>`; if (!c.open) c.showModal();
}
function mapCard(id) { // меню книги, у которой пока только карта
  const e = catalog.find(x => x.id === id), c = $("card"); if (!e) return; const s = store.get(id), over = !!s?.done, near = !over && standing(id) >= .9, read = ours(e) ? `<button class="${near ? "" : "go"}" data-readmap="${esc(id)}">${t("Читать прямо здесь")}</button>` : "", end = `<button class="endit${near ? " go" : ""}" data-${over ? "unread" : "ended"}="${esc(id)}">${over ? "" : SEAL}${over ? t("Снять «Прочитана»") : t("Книга прочитана")}</button>`;
  delete c.dataset.book; c.innerHTML = `<div class="added"><button class="x" aria-label="${t("Закрыть")}">×</button><h2>${esc(e.title)}</h2><p>${ours(e) ? t("Можно читать прямо здесь или добавить свой файл.") : t("Здесь пока только карта. Добавь файл книги, и читать можно будет прямо тут, а имена героев начнут нажиматься.")}</p><div class="deeds">${near ? end + read : read + end}${fileBtn(id, t("Добавить файл книги"), ours(e) || near ? "" : "go")}<a href="#${esc(id)}" data-read>${t("Открыть карту")}</a>${here ? `<button data-wipe="${esc(id)}" class="risky">${t("Удалить карту")}</button>` : ""}</div></div>`; if (!c.open) c.showModal(); c.scrollTop = 0;
}
/* ---------- Книга прочитана ---------- */
const SEAL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.500l5 5L19.500 7"/></svg>';
function ending(id, b) { // отметка открывает карту целиком, поэтому посреди книги переспрашиваем
  const pos = id ? standing(id) : 1; if (!id || pos >= .9) return finished_(id, b); const c = $("card"), pct = onShelf(true).find(x => x.id === id)?.pct || 0; delete c.dataset.book;
  c.innerHTML = `<div class="added"><button class="x" aria-label="${t("Закрыть")}">×</button><h2>${t("Точно прочитана?")}</h2><p>${pct ? t("На полке ты пока на {n}%.", { n: pct }) + " " : ""}${t("После отметки карта покажет всё до самого конца, вместе с развязкой.")}</p><div class="deeds"><button class="go" data-sure>${t("Ещё читаю")}</button><button class="endit" data-sure="1">${SEAL}${t("Да, дочитал")}</button></div></div>`;
  for (const x of c.querySelectorAll("[data-sure]")) x.onclick = () => x.dataset.sure ? finished_(id, b) : b ? bookCard(b) : mapCard(id); if (!c.open) c.showModal(); c.scrollTop = 0;
}
async function finished_(id, b) { // отметка одна на двоих: и у карты, и у файла
  const files = id ? mates(id) : [b], s = id && store.get(id), was = files.map(x => [x.id, { done: !!x.done, finished: x.finished }]), now = Date.now();
  if (id) { const [m] = await chartOf(id).catch(() => [{}]), from = standing(id); store.set(id, { page: 1, total: Math.max(20, Math.round((m.length || 2e4) / 1800)), marks: [], fav: [], got: [], ...(s || { skip: true }), from, done: true, end: now }); } // страницу не трогаем: снимешь отметку и вернёшься туда же
  for (const x of files) await lib.update(x.id, () => ({ done: true, finished: now })); if ($("card").open) $("card").close(); redraw(); const l = onShelf(true), me = l.find(x => x.id === (id || b.id)), y = new Date().getFullYear(), n = l.filter(x => x.state === "done" && new Date(x.end || 0).getFullYear() === y).length, f = files.find(x => goals.journey(x)?.whole); if (!me) return;
  cheer.book({ title: me.title, thumb: thumbOf(me), lines: [f && t("Прочитана за {m}", { m: goals.span(Math.max(1, Math.round(goals.journey(f).s / 60))) }), t("Книг за {y} год: {n} из {m}", { y, n, m: goals.goals().books })].filter(Boolean), undo: async () => { for (const [x, o] of was) await lib.update(x, () => o); if (id) { if (s) store.set(id, s); else store.drop(id); } redraw(); } });
}
async function unread(id, b) { // снять отметку
  const files = id ? mates(id) : [b]; for (const x of files) await lib.update(x.id, () => ({ done: false })); const s = id && store.get(id); if (!s?.done) return; const { end, skip, ...r } = s, far = files.length ? Math.max(0, ...files.map(x => stock.farOf(x))) : -1; if (skip && far <= 0) return store.drop(id);
  await chartOf(id).catch(() => 0); const byfile = files.length && (far > 0 || s.pos >= .9995), pos = Math.min(.999, byfile ? far : s.pos ?? 0); store.set(id, { ...r, done: false, ...(byfile ? { pos, page: Math.max(1, Math.min(r.total, Math.round(pos * r.total))) } : s.pos != null ? { pos } : {}) });
}
document.addEventListener("change", e => { const id = e.target.dataset?.attach; if (!id) return; const f = [...e.target.files]; e.target.value = ""; attach(id, f); });
document.addEventListener("click", e => { const id = e.target.dataset?.attach; if (id) homeFirst(e, id); });
$("herebar").addEventListener("click", e => { if (e.target.closest("#bypage,#byplace")) { bypage = !bypage; fillForm(); } else if (e.target.closest("[data-readhere]")) readHere(book.id); });
async function readHere(id) { // книга с полки: раскладываем её текст в память и открываем
  const old = mates(id)[0]?.id; if (old) return void (location.hash = "chitat=" + old); const c = $("card"); delete c.dataset.book; c.innerHTML = `<div class="adding"><h2>${t("Открываю книгу")}</h2><div class="meter"><i id="addbar"></i></div></div>`; if (!c.open) c.showModal();
  try { const e = catalog.find(x => x.id === id), [m] = await fetchBook(id), { settle } = await import("./read/home.js"), bid = await settle({ ...e, ...e.raw }, m.raw || m, backdrop(e.cover, "bg", e.fit || "YMax"), x => { const i = $("addbar"); if (i) i.style.width = 5 + x * 70 + "%"; }), b = lib.find(bid); await stock.tie(b, id); await cast.joined(b); c.close(); location.hash = "chitat=" + bid; } catch (x) { console.error(x); c.innerHTML = `<div class="added"><button class="x" aria-label="${t("Закрыть")}">×</button><h2>${t("Не получилось")}</h2><p>${esc(sayError(x))}</p></div>`; }
}
const num = id => { const v = $(id).value.trim(); return /^\d+$/.test(v) ? +v : NaN; };
function submit() {
  const p = num("page"), t = num("total"), say = m => { $("msg").textContent = m; };
  if (!(p > 0)) return say($t("Напиши номер страницы цифрами."));
  if (!(t > 1)) return say($t("Напиши, сколько всего страниц показывает читалка."));
  if (p > t) return say($t("В книге {a} {b}, страницы {c} в ней нет.", { a: t, b: plural(t, "страница", "страницы", "страниц"), c: p }));
  move(p, t);
}
function fillForm() {
  const s = cur();
  $("page").value = s?.page ?? ""; $("total").value = s?.total ?? "";
  $("minus").hidden = $("plus").hidden = !s; $("minus").disabled = !s || s.page < 2; $("plus").disabled = !s || s.page >= s.total;
  $("show").hidden = !!s; hereBar(s);
}

/* ---------- Что известно на этом месте ---------- */
const last = (list, pos) => list.filter(x => x.at <= pos).at(-1);
const known = pos => book.people.filter(p => p.names[0].at <= pos);
const face = (p, pos) => own()?.face ? own().face(p, pos) : p.look <= pos && looks[p.id] ? portrait(looks[p.stages && last(p.stages, pos)?.text] || looks[p.id]) : shadow(p.female, stock.charts.has(book.id) ? esc([...shortOf(p, pos)][0].toUpperCase()) : undefined); // в картах из файлов без портрета бывает половина героев: по букве их хоть отличишь
const unseen = (p, pos) => stock.charts.has(book.id) && !(p.look <= pos && looks[p.id]) ? `<p class="dim">${$t("Портрета пока нет: до этой страницы на карте не записано, как выглядит этот герой.")}</p>` : "";
const nameOf = (p, pos) => last(p.names, pos).name;
const shortOf = (p, pos) => last(p.names, pos).short;
const pic = (p, pos) => svg(face(p, pos), esc(nameOf(p, pos)));
const sceneAt = pos => last(book.scenes, pos) || book.scenes[0];
const present = (sc, pos) => sc.who.filter(w => (w.at ?? sc.at) <= pos && (w.to == null || pos <= w.to)).map(w => book.people.find(p => p.id === w.id)).filter(p => p.names[0].at <= pos);
const isNew = (x, pos) => x.at > since() && x.at <= pos && since() >= 0;
const tiesOf = (id, pos) => pairs(pos).filter(t => t.a === id || t.b === id).map(t => [t.a === id ? t.b : t.a, t]);
// Пометка «Новое» нужна, только когда рядом есть и старое
const mixed = (list, pos) => list.some(e => !isNew(e, pos));
const log = (list, pos) => `<ul class="log">${list.map(e => `<li${isNew(e, pos) ? ' class="new"' : ""}>${isNew(e, pos) && mixed(list, pos) ? `<b>${$t("Новое.")}</b> ` : ""}${esc(e.text)}</li>`).join("")}</ul>`;

// отрезки книги до этой страницы, где герой участвует в сцене
const scenesOf = (p, pos) => book.scenes.flatMap((sc, i) => sc.who.filter(w => w.id === p.id).map(w => [w.at ?? sc.at, Math.min(w.to ?? 1, book.scenes[i + 1]?.at ?? 1, pos)])).filter(([a, b]) => b > a);

/* ---------- Вкладки ---------- */
const views = {
  now(pos) {
    const sc = sceneAt(pos), who = present(sc, pos), s = cur(), ev = book.events.filter(e => e.at <= pos);
    const fresh = ev.filter(e => isNew(e, pos)), show = fresh.length > 3 ? fresh.slice(-8) : ev.slice(-3), q = book.questions.filter(x => x.at <= pos && x.to > pos);
    return `<div class="stage">${backdrop(sc.bg)}<div class="place"><b>${esc(sc.place)}</b>${esc(sc.time)}</div><div class="air" data-air="${esc(sc.bg)}"></div>
      <div class="crowd">${who.map(p => `<button class="fig${who.length < 4 ? " few" : who.length > 8 ? " many" : ""}" data-who="${p.id}">${pic(p, pos)}<span>${esc(shortOf(p, pos))}</span></button>`).join("")}</div></div>
      <section><p class="lead">${esc(sc.text)}</p>${who.length ? `<p class="dim">${$t("Нажми на героя, чтобы вспомнить, кто это.")}</p>` : ""}${ev.length > 1 && !s.done ? `<button class="ghost" id="recall">${$t("Напомнить, что было")}</button>` : ""}${s.done ? `<a class="tolook" href="#metro=${esc(book.id)}">${$t("Древо этой книги на карте метро")}</a>` : ""}${gift(pos)}</section>${ledger.letters(book.id, pos)}
      ${own()?.extra?.(ctx(pos)) || ""}
      ${show.length ? `<section><h2>${fresh.length ? $t("Что нового") : $t("Что было только что")}</h2>${log(show, pos)}</section>` : ""}
      ${q.length ? `<section><h2>${$t("Пока непонятно")}</h2>${ledger.asks(q, s)}</section>` : ""}${ledger.solved(book, s, pos)}
      ${s.page >= s.total - (book.tail || 0) && !s.done && s.pos == null ? `<section>${book.tail ? `<p class="dim" style="margin-bottom:10px">${$t("Последние страницы файла это примечания. Если рассказ уже кончился, нажми.")}</p>` : ""}<button class="go" id="fin">${$t("Книга дочитана")}</button></section>` : ""}
      ${s.pos != null ? "" : `<section><details class="fit" id="fit"><summary>${$t("Сайт показывает не то место?")}</summary>
        <p>${$t("В электронной книге номер страницы зависит от размера шрифта, поэтому возможен сдвиг в пару страниц. Впиши первые {a} слов со своей страницы, и сайт подстроится.", { a: book.search ? "7–8" : "5–6" })}</p>
        <div class="find"><input id="phrase" aria-label="${$t("Первые слова со страницы")}" autocomplete="off" placeholder="${$t("Первые слова страницы")}"><button class="go" id="seek">${$t("Найти место")}</button></div>
        <p id="found" role="status"></p>${book.search ? "" : '<p class="dim" id="peek"></p>'}</details></section>`}${extrasOf(s)}`;
  },
  people(pos) {
    const all = known(pos);
    if (!all.length) return `<section><p class="empty">${$t("Герои ещё не вышли на сцену. Загляни через страницу.")}</p></section>`;
    return `<section><h2>${$t("{a} {b} к этой странице", { a: all.length, b: plural(all.length, "герой", "героя", "героев") })}</h2><p class="dim" style="margin:6px 0 12px">${$t("Здесь только те, кто уже появился или о ком уже говорили.")} ${book.faces ? esc(book.faces) : book.people.some(p => p.stages) ? $t("Портреты взрослеют и стареют вместе с героями.") : $t("Тень вместо портрета значит, что внешность ещё не описана.")}</p>
      ${beloved(pos)}${twins(pos)}
      <input id="who" aria-label="${$t("Найти героя")}" placeholder="${$t("Найти по имени")}" autocomplete="off">
      ${book.groups.map(g => { const l = all.filter(p => groupOf(p) === g.id); return l.length ? `<div class="group"><h3>${esc(g.name)}</h3><div class="cards">${l.map(p => { const n = last(p.names, pos), nw = since() >= 0 && p.names[0].at > since();
        return `<button class="pc" data-who="${p.id}" style="--c:${(g.tint || TINT[g.id])}" data-find="${esc((p.names.filter(x => x.at <= pos).map(x => x.name).join(" ") + " " + p.alias).toLowerCase().replaceAll("ё", "е"))}"><span class="pic">${pic(p, pos)}</span><span class="tx"><b>${esc(n.name)}</b>${nw ? `<span class="tag">${$t("Новый герой.")}</span> ` : ""}${esc(n.role)}</span></button>`; }).join("")}</div></div>` : ""; }).join("")}
      <p id="nobody" class="empty" hidden>${$t("Такого имени до твоей страницы не было.")}</p></section>`;
  },
  ties(pos) {
    const all = pairs(pos), has = k => all.some(l => l.type === k), cell = (k, art, word) => `<button data-kind="${k}" aria-pressed="${k === (kind || "")}" style="--k:${k ? `var(--${k})` : "var(--ink)"}"><svg viewBox="-12 -12 24 24" aria-hidden="true">${art}</svg>${word}</button>`;
    if (!all.length) return `<div style="padding:0 16px">${webTabs()}</div><section><p class="empty">${$t("Пока рано: героев почти нет. Загляни через пару страниц.")}</p></section>`;
    if (kind && !has(kind)) kind = null;
    const bar = `<div class="kinds">${cell("", '<path d="M0 -1A4.6 4.6 0 1 1 0 -10.2A4.6 4.6 0 0 1 0 -1ZM-8.6 10Q-8.6 1.2 0 1.2T8.6 10Z"/>', $t("герой"))}${Object.keys(KINDS).filter(has).map(k => cell(k, icon(k), KINDS[k][0])).join("")}</div>`;
    return kind ? `<div class="theme" style="--k:var(--${kind})"><div class="tops">${seg()}${bar}</div>${stories([...all, ...(kind === "kin" ? bloodNow : [])].filter(l => l.type === kind), pos)}</div>` : board($t("Кто с кем связан"), bar, `<button class="whose" id="whose">${$t("Другой герой")}</button>`);
  },
  past(pos) {
    const ch = book.chapters.filter(c => c.at <= pos), end = i => book.chapters[i + 1]?.at ?? 1;
    const parts = ch.map((c, i) => ({ ...c, ev: book.events.filter(e => e.at <= pos && e.at >= c.at && (e.at < end(i) || end(i) === 1)) }));
    const spans = known(pos).map(p => ({ p, s: scenesOf(p, pos) })).map(x => ({ ...x, sum: x.s.reduce((n, [a, b]) => n + b - a, 0) })).filter(x => x.sum > 0).sort((a, b) => b.sum - a.sum).slice(0, 14);
    const pct = Math.floor(pos * 100);
    return `<section><h2>${$t("Прочитано {a}%", { a: pct })}</h2><div class="track" role="img" aria-label="${$t("Прочитано {a}% книги", { a: pct })}">${book.chapters.map((c, i) => `<i style="flex:${end(i) - c.at}"><b style="width:${Math.min(100, Math.max(0, (pos - c.at) / (end(i) - c.at) * 100))}%"></b></i>`).join("")}</div><p class="dim">${$t("Каждый кусочек полосы это глава. Чем он длиннее, тем длиннее глава.")}</p></section>
      ${sections(book, pos, { fresh: x => since() >= 0 && x.at > since(), who: id => { const p = person(id); return p && p.names[0].at <= pos ? { id, name: shortOf(p, pos).replaceAll("\u00ad", ""), pic: pic(p, pos) } : null; } })}
      <section><h2>${$t("По главам")}</h2>${parts.length ? parts.map((c, i) => `${c.part !== parts[i - 1]?.part ? `<p class="dim" style="margin-top:12px">${esc(c.part)}</p>` : ""}<details class="chap"${i === parts.length - 1 || c.ev.some(e => isNew(e, pos)) ? " open" : ""}><summary>${esc(c.name)}</summary>${c.ev.length ? log(c.ev, pos) : `<p class="dim">${$t("Важных событий здесь пока не было.")}</p>`}</details>`).join("") : `<p class="dim">${$t("Книга только началась.")}</p>`}</section>
      ${places(pos)}
      ${spans.length ? `<section><h2>${$t("Кто когда появлялся")}</h2><p class="dim" style="margin-top:6px">${$t("Слева начало книги, справа твоя страница. Закрашено там, где герой участвует в сцене.")}</p><div class="heat">${spans.map(({ p, s }) => `<span>${esc(nameOf(p, pos))}</span><div>${s.map(([a, b]) => `<i style="left:${a / pos * 100}%;width:${(b - a) / pos * 100}%"></i>`).join("")}</div>`).join("")}</div></section>` : ""}`;
  },
  words(pos) {
    const l = book.glossary.filter(g => g.at <= pos).toReversed();
    return `<section><h2>${book.finds ? $t("Слова с объяснением") : $t("Старые слова")}</h2>${l.length ? `<p class="dim" style="margin-top:6px">${$t("Сверху те, что встретились последними.")}</p><dl>${l.map(g => `<div><dt>${esc(g.term)}</dt><dd>${isNew(g, pos) && mixed(l, pos) ? `<span class="tag">${$t("Новое.")}</span> ` : ""}${esc(g.text)}</dd></div>`).join("")}</dl>` : `<p class="empty">${$t("Пока ни одного непонятного слова.")}</p>`}</section>`;
  },
  tree(pos) {
    if (web) return views.ties(pos);
    const mine = own()?.grove && groveOf(pos); if (own()?.grove) return mine ? board($t("Кто кому кто"), "", mine.legend) : `<div style="padding:0 16px">${seg()}</div><section><p class="empty">${own().NAMES?.empty || $t("Древо ещё не проросло. Загляни через страницу.")}</p></section>`;
    const L = treeOf(pos);
    if (!L) return `<div style="padding:0 16px">${seg()}</div><section><p class="empty">${$t("Древо ещё не проросло. Загляни через пару страниц.")}</p></section>`;
    const has = k => L.links.some(l => l.kind === k), line = (c, h = "") => `<svg viewBox="0 0 46 24" aria-hidden="true"><path class="${c}" d="M2 12H44"/>${h && `<g transform="translate(23 12)"><circle class="under" r="11"/>${h}</g>`}</svg>`;
    return board($t("Семейное древо"), "", `<details class="legend"><summary>${$t("Линии")}</summary><div>${[
      L.nodes.some(m => m.wed) && ['<svg viewBox="0 0 46 24" aria-hidden="true"><g class="gold"><circle cx="16" cy="12" r="10"/><circle cx="30" cy="12" r="10"/></g></svg>', $t("женаты")], has("love") && [line("bond love", mark(true)), $t("любовь")], has("crush") && [line("bond crush", mark(false)), $t("влюблённость без ответа")], has("plan") && [line("bond plan", coin), $t("хотят поженить")], has("power") && [line("bond power"), $t("один командует другим")],
      [line("blood"), $t("родители и дети")], L.blood.some(l => l.adopted) && [line("blood adopted"), book.tree.raised?.[2] || $t("приёмный ребёнок")], has("kin") && [line("bond kin"), $t("дальняя родня")], has("friend") && [line("bond friend"), $t("дружба")], has("foe") && [line("bond foe"), $t("вражда")], L.nodes.some(m => person(m.id).dead <= pos) && [`<svg viewBox="-23 -13 46 26" aria-hidden="true">${flower}</svg>`, $t("героя больше нет")],
    ].filter(Boolean).map(([a, b]) => `<p>${a}${b}</p>`).join("")}</div></details>`);
  },
  chest(pos) {
    const l = book.finds.filter(f => f.at <= pos).toReversed(), got = new Set(cur().got || []), shut = l.filter(f => !got.has(f.pic)).length;
    return `<section><h2>${esc(book.chest)}</h2><p class="dim" style="margin-top:6px">${$t("Сюда попадают вещи, которые прославились в книге. Чем дальше читаешь, тем больше находок.")}</p>
      ${shut > 1 ? `<button class="go" id="openall" style="margin-top:12px">${$t("Открыть все новые")}</button>` : ""}
      ${l.length ? `<div class="finds">${l.map(f => got.has(f.pic) ? `<div class="find">${find(f.pic, esc(f.name))}<b>${esc(f.name)}</b><span>${esc(f.text)}</span></div>` : `<button class="find shut" data-find="${f.pic}">${BOX}<b>${$t("Новая находка")}</b><span>${$t("Нажми, чтобы открыть")}</span></button>`).join("")}</div>` : `<p class="empty">${$t("Сундук пока пуст. Первая находка уже близко.")}</p>`}</section>${views.words(pos)}`;
  },
};
// Всё, что можно сделать с самой картой: отдать, написать записку, нарисовать итог
const halfway = () => stock.charts.get(book.id)?.upto || 0, halfNote = n => `<p class="halfmap">${$t("Карта сделана до {n}% книги. Дальше новых героев и событий на ней нет.", { n: Math.floor(n * 100) })}</p>`; // чат прочитал книгу не до конца
const extrasOf = s => `${halfway() ? halfNote(halfway()) : ""}<section><details class="fit also"><summary>${$t("Ещё с этой книгой")}</summary><div class="deeds">${s.done ? `<button data-chart="sum">${$t("Итог книги картинкой")}</button>` : ""}<button data-chart="write">${$t("Записка другу к этой странице")}</button><button data-chart="paste">${$t("Мне прислали записку")}</button>${here ? `<button data-chart="give">${$t("Отдать карту файлом")}</button>` : ""}${!here ? "" : stock.hidden.has(book.id) ? `<button data-chart="unhide">${$t("Вернуть карту на полку")}</button>` : `<button data-chart="drop" class="risky">${$t("Удалить карту")}</button>`}</div></details></section>`;
const BOX = '<svg viewBox="0 0 120 112" aria-hidden="true"><path d="M18 52H102V100H18Z" fill="#8a4b2c"/><path d="M18 52Q18 22 46 22H74Q102 22 102 52Z" fill="#b3653a"/><path d="M34 24V100M86 24V100" stroke="#ffd23f" stroke-width="8"/><path d="M18 52H102" stroke="#5d3218" stroke-width="5"/><rect x="49" y="44" width="22" height="26" rx="4" fill="#ffd23f"/><circle cx="60" cy="55" r="4" fill="#5d3218"/><path d="M58 56h4v9h-4z" fill="#5d3218"/></svg>';
const gender = id => id === "s17" ? 2 : person(id).female ? 1 : 0;
const two = n => { const w = n.replaceAll("\u00ad", "").split(" "); return w.length < 2 ? n : w.length === 2 ? w.join("|") : w[0] + " " + w[1] + "|" + w.slice(2).join(" "); };
const seg = () => web || tab === "ties" ? `<div class="turns">${webTabs()}${turn(-1, $t("Назад"), "M9 5L4 10l5 5M4 10h10a5.5 5.5 0 0 1 0 11h-3")}${turn(1, $t("Вперёд"), "M15 5l5 5-5 5M20 10H10a5.5 5.5 0 0 0 0 11h3")}</div>` : webTabs();
const turn = (d, name, path) => `<button class="turn" data-turn="${d}" aria-label="${name}" title="${name}" disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg></button>`;
const webTabs = () => !planted() ? "" : `<div class="seg"><button data-web="0" aria-pressed="${!web}">${own()?.NAMES?.tree || $t("Древо")}</button><button data-web="1" aria-pressed="${web}">${$t("Все связи")}</button></div>`;
const gift = pos => { if (!book.finds) return ""; const got = new Set(cur().got || []), n = book.finds.filter(f => f.at <= pos && !got.has(f.pic)).length; if (n && own()?.news) return own().news($t("В ящике {a} {b}", { a: n, b: plural(n, "новая вещь", "новые вещи", "новых вещей") })); return n ? `<button class="news" data-go="chest">${BOX}<span><b>${$t("В сундуке {a} {b}", { a: n, b: plural(n, "новая находка", "новые находки", "новых находок") })}</b>${$t("Открыть")}</span></button>` : ""; };
const heart = full => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15.5 2.5 12 2.5 8.4A4.9 4.9 0 0 1 12 6.6A4.9 4.9 0 0 1 21.5 8.4C21.5 12 19 15.5 12 20.5Z" fill="${full ? "#e2264f" : "none"}" stroke="${full ? "#e2264f" : "currentColor"}" stroke-width="2.2" stroke-linejoin="round"/></svg>`;
const row = (p, pos, note) => `<button data-who="${p.id}" style="--k:${tint(p)}"><span class="ava">${pic(p, pos)}</span><span><b>${esc(nameOf(p, pos))}</b><br>${esc(note)}</span></button>`;
const beloved = pos => { const l = (cur().fav || []).map(person).filter(p => p && p.names[0].at <= pos); return l.length ? `<div class="group loved"><h3>${$t("Любимые герои")}</h3><a class="tolook" style="margin:0" href="${hall.HASH}">${$t("Все на стене")}</a><div class="rel" style="margin-top:0">${l.map(p => row(p, pos, last(p.names, pos).role)).join("")}</div></div>` : ""; };
function twins(pos) { // тёзки: одинаковые имена и чем их обладатели отличаются
  const by = new Map(); for (const p of known(pos)) { const m = p.clan && last(p.mark, pos); if (m) by.set(p.clan, [...(by.get(p.clan) || []), [p, m.text]]); }
  const l = [...by].filter(([, v]) => v.length > 1); if (!l.length) return "";
  return `<div class="twins"><h3>${$t("Кто из них кто?")}</h3><p class="dim">${$t("В этой семье детей называют одинаково. Вот как не запутаться.")}</p>${l.map(([n, v]) => `<details${twin === n ? " open" : ""} data-twin="${esc(n)}"><summary>${$t("Который это {a}?", { a: esc(n) })}</summary><div class="rel">${v.map(([p, t]) => row(p, pos, t)).join("")}</div></details>`).join("").replaceAll("Который это Амаранта", $t("Которая это Амаранта")).replaceAll("Который это Ремедиос", $t("Которая это Ремедиос"))}</div>`;
}
let twin = null;
const places = pos => { const l = (book.places || []).filter(p => p.at <= pos); return l.length ? `<section><h2>${$t("Как менялся Макондо")}</h2><div class="film">${l.map(p => `<figure>${backdrop(p.bg, "pl")}<figcaption>${esc(p.text)}</figcaption></figure>`).join("")}</div></section>` : ""; };
function kinPanel(K, pos) {
  if (!sel.length) return "";
  const nm = id => esc(nameOf(person(id), pos)), ava = id => `<button class="kf" data-who="${id}" style="--k:${tint(person(id))}"><span class="ava">${pic(person(id), pos)}</span></button>`, x = `<button class="x" id="unsel" aria-label="${$t("Закрыть")}">×</button>`;
  if (sel.length === 1) return `<div class="kin">${ava(sel[0])}<div><b>${nm(sel[0])}</b><p>${esc(last(person(sel[0]).names, pos).role)}</p><p class="next"><button class="ghost" data-who="${sel[0]}">${$t("Карточка")}</button>${$t("или нажми на второго")}</p></div>${x}</div>`;
  const [a, b] = sel, r = K.between(a, b), t = bothOf(a, b, pos);
  const body = !r ? `<p><b>${nm(a)}</b> ${$t("и")} <b>${nm(b)}</b></p>${t ? "" : `<p>${$t("Напрямую они не связаны.")}</p>`}` : r.ids.length === 2 ? `<div class="duo">${[[a, r.steps[0]], [b, r.back]].map(([id, t]) => `<div>${ava(id)}<b>${esc(shortOf(person(id), pos))}</b><mark>${kinT(t)}</mark></div>`).join("")}</div>`
    : `<p>${$t("По крови не родня, но связаны так:")}</p><p>${r.ids.map((id, i) => `<b>${nm(id)}</b>${i < r.steps.length ? ` <mark>${kinT(r.steps[i])}</mark> → ` : ""}`).join("")}</p>`;
  return `<div class="kin">${r?.ids.length === 2 ? "" : ava(a) + ava(b)}<div>${body}${t ? `<p class="dim">${esc(t.text[0].toUpperCase() + t.text.slice(1))}.</p>` : ""}</div>${x}</div>`;
}
/* ---------- Карты: древо и связи ---------- */
const words = (id, pos) => { const s = shortOf(person(id), pos).replaceAll("\u00ad", ""); return (glue() ? s.split(" ") : folds(s, 11)).slice(0, 3); };
const treeOf = pos => layout(book.tree, pos, id => words(id, pos).length);
const groveOf = pos => own().grove(known(pos).map(p => p.id), pairs(pos), { name: id => shortOf(person(id), pos).replaceAll("\u00ad", ""), face: id => face(person(id), pos), fresh: id => since() >= 0 && person(id).names[0].at > since() });
const bothOf = (a, b, pos) => book.ties.findLast(t => t.at <= pos && ((t.a === a && t.b === b) || (t.a === b && t.b === a)));
let pairsKey = "", pairsNow = [], bloodNow = [], bloodK = null; // bloodNow: родня, у которой сейчас на первом месте другое (ссора, дружба, любовь)
function pairs(pos) { // последняя известная связь каждой пары, а ещё близкая родня, которую знает древо
  const key = [book.id, pos, since()].join(); if (key === pairsKey) return pairsNow;
  bloodK = null; const blood = [], m = new Map(), id2 = (a, b) => [a, b].sort().join(), who = known(pos).map(p => p.id), ok = new Set(who); for (const t of book.ties) if (t.at <= pos && ok.has(t.a) && ok.has(t.b)) m.set(id2(t.a, t.b), t);
  if (book.tree) {
    const K = bloodK = kinship(book.tree, pos, gender), before = since() >= 0 && kinship(book.tree, since(), gender), l = book.tree.rows.flat().filter(i => ok.has(i));
    l.forEach((a, i) => { for (const b of l.slice(i + 1)) if (m.get(id2(a, b))?.type !== "kin") {
      const r = K.between(a, b); if (r?.ids.length !== 2 || !NEAR.test(r.steps[0]) || !NEAR.test(r.back)) continue;
      const seen = !before || (before.between(a, b)?.ids.length === 2 && [a, b].every(i => person(i).names[0].at <= since()));
      const t = { a, b, type: "kin", tree: true, at: seen ? 0 : pos, said: both(r.steps[0], r.back), ru: [r.steps[0], r.back].map(t => t.split(" по ")[0]) }; t.text = kinT(t.said); t.say = t.ru.map(kinT); m.has(id2(a, b)) ? blood.push(t) : m.set(id2(a, b), t);
    } });
  }
  pairsKey = key; bloodNow = blood; return pairsNow = [...m.values()];
}
const both = (a, b) => { const tail = / по .+/.exec(a)?.[0] || "", x = a.replace(tail, ""), y = b.replace(tail, ""); return /^брат/.test(x) && /^брат/.test(y) ? "братья" + tail : x === "сестра" && x === y ? "сёстры" + tail : `${x} и ${y}${tail}`; };
// Родство считаем по-русски, а показываем на языке читателя: «дед и внук по отцу» переводим по кусочкам
const kinT = s => { if (tongue === "ru") return s; const part = /^(.*?)( по (?:отцу|матери))$/.exec(s); if (part) return kinT(part[1]) + " " + $t(part[2].trim()); for (const [cut, k] of [[", а ещё ", "{a}, а ещё {b}"], [" и ", "{a} и {b}"]]) { const i = s.indexOf(cut); if (i > 0) return $t(k, { a: kinT(s.slice(0, i)), b: kinT(s.slice(i + cut.length)) }); } const w = $t(s); return w !== s ? w : $t(/ая |ца$|чка$|бабушка$/.test(s) ? "родственница" : "родственник"); };
const NEAR = /^(отец|мать|родители|сын|дочь|сыновья|дед|деды|бабушка|внук|внучка|внуки|брат|сестра|братья|дядя|дяди|тётя|племянник|племянница|племянники)( по (отцу|матери))?$/; // дальше внуков и племянников круг не тянем, остальное видно на древе
const AGE = [/^(пра)*(дед|бабушка)/, /отец|мать|родители/, /брат|сестра|братья|близнец/, /сын|дочь|сыновья/, /внук|внучка|внуки/, /дяд|тётя/, /племянни/], age = w => { const i = AGE.findIndex(r => r.test(w)); return i < 0 ? 9 : i; };
function hubOf(pos, all) { // чей круг показать первым: самый общительный герой текущей сцены
  const deg = id => all.filter(l => l.a === id || l.b === id).length; if (focus && deg(focus)) return focus;
  const top = l => l.map(p => p.id).filter(deg).sort((a, b) => deg(b) - deg(a))[0]; return top(present(sceneAt(pos), pos)) || top(known(pos));
}
const ICON = { full: "M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5", small: "M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5", plus: "M12 5v14M5 12h14", minus: "M5 12h14", fit: "M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M9 9h6v6H9z" };
const btn = (k, icon, name) => `<button data-cam="${k}" aria-label="${name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[icon]}"/></svg></button>`;
const board = (name, top, legend) => `<div class="map${full ? " full" : ""}" id="map"><svg class="board" role="group" aria-label="${name}"><g class="cam"></g><g class="pins"></g></svg>
  <div class="mtop">${seg()}${top}</div><div class="mbot"><div class="mrow">${legend}<div class="mbtn">${btn("full", full ? "small" : "full", full ? $t("Свернуть карту") : $t("Карта на весь экран"))}${btn("plus", "plus", $t("Крупнее"))}${btn("minus", "minus", $t("Мельче"))}${btn("fit", "fit", $t("Показать всё"))}</div></div><div id="panel"></div></div></div>`;
/* ---------- Назад и вперёд в связях ---------- */
// Шаг это всё, что видно: какой вид связей открыт, кто в центре и какие ветки раскрыты. Другая страница книги начинает запись заново.
const paintTurns = () => { for (const b of document.querySelectorAll("[data-turn]")) b.disabled = !steps[step + +b.dataset.turn]; };
function note(hub, path = []) { // запомнить то, что сейчас на экране; одинаковые подряд не пишем
  const key = book.id + "," + place(); if (stepsOf !== key) { steps = []; step = -1; stepsOf = key; }
  const now = { kind, hub, path: [...path] }, was = steps[step];
  if (!was || was.kind !== now.kind || (!kind && (was.hub !== hub || was.path.join() !== path.join()))) { steps = [...steps.slice(0, step + 1), now].slice(-60); step = steps.length - 1; }
  paintTurns();
}
function turnTo(d) {
  const s = steps[step + d]; if (!s) return; const el = $("map"); leave(); step += d;
  if (!s.kind && !kind && el?.show) return el.show(s.hub, s.path);
  kind = s.kind; if (kind) full = false; else { focus = s.hub; back = s.path; }
  const y = s.y || 0; draw(true); if (kind) scrollTo(0, s.y = y);
}
const leave = () => { if (steps[step]?.kind && document.querySelector(".theme")) steps[step].y = scrollY; }; // список длинный: вернёмся на то же место
function bindMap(pos) {
  map?.destroy(); map = null; const el = $("map"); document.body.classList.toggle("locked", !!el && full); if (!el) { if (web && tab === "tree" || tab === "ties") document.querySelector(".theme") && note(null); return; }
  const size = () => el.style.setProperty("--top", `${Math.round(el.getBoundingClientRect().top + scrollY)}px`); size();
  const svgEl = el.querySelector(".board"), cam = el.querySelector(".cam"), pins = el.querySelector(".pins"), isTree = tab === "tree" && !web, id = isTree ? "tree" : "ties", fresh = at => at > since() && since() >= 0;
  const inset = () => ({ top: el.querySelector(".mtop").offsetHeight + 6, bottom: isTree ? $("panel").offsetHeight + 62 : el.querySelector(".mbot").offsetHeight });
  const paint = (ids, edges) => { // подсветить нужных, остальных приглушить
    for (const n of cam.querySelectorAll(".mn")) { n.classList.toggle("off", !!ids && !ids.has(n.dataset.id)); n.classList.toggle("sel", sel.includes(n.dataset.id)); }
    for (const e of cam.querySelectorAll("[data-edge]")) { e.classList.toggle("off", !!ids && !edges.has(e.dataset.edge)); e.classList.toggle("hot", !!ids && edges.has(e.dataset.edge)); }
  };
  let opts, select;
  if (isTree && own()?.grove) { // своё древо книги: нажал на героя, и подписи у всех становятся про него
    const G = groveOf(pos); sel = sel.filter(id => G.by.has(id)); cam.innerHTML = G.html;
    select = keep => {
      const hub = sel[0], near = hub && G.near(hub); paint(near || null, hub ? G.edges(hub) : new Set()); el.classList.toggle("picked", sel.length === 2); if (hub) el.querySelector(".legend").open = false;
      for (const n of cam.querySelectorAll(".mn")) n.querySelector(".hang").innerHTML = G.tag(n.dataset.id, hub);
      cam.querySelector(".threads").innerHTML = hub ? G.extra(hub) : "";
      const nm = id => esc(shortOf(person(id), pos).replaceAll("\u00ad", "")), ava = id => `<button class="kf" data-who="${id}"><span class="ava">${pic(person(id), pos)}</span></button>`, x = `<button class="x" id="unsel" aria-label="${$t("Закрыть")}">×</button>`;
      $("panel").innerHTML = !hub ? `<p class="tip">${$t("Нажми на героя: кто ему кто")}</p>` : sel.length === 1 ? `<div class="kin">${ava(hub)}<div><b>${nm(hub)}</b><p>${near.size > 1 ? $t("Смотри подписи") : $t("Пока ни с кем не связан")}</p></div><button class="ghost" data-who="${hub}">${$t("Карточка")}</button>${x}</div>`
        : near.has(sel[1]) ? pairPanel(hub, sel[1], pos) : `<div class="kin">${ava(hub)}${ava(sel[1])}<div><p><b>${nm(hub)}</b> ${$t("и")} <b>${nm(sel[1])}</b></p><p>${$t("Напрямую они не связаны.")}</p></div>${x}</div>`;
      const m = G.by.get(sel[1]); if (keep) return; if (m) map.reveal(m.x, m.y); else if (Math.abs(map.view.k / k0 - 1) < .02) map.whole(); // карту не увеличивали: пусть снова видно всех
    }; let k0 = 1;
    opts = { bounds: () => G.bounds, onView(v) { if (!map?.touched) k0 = v.k; }, key: [...G.by.keys()].join(), onTap(x) { if (!x && !sel.length) return; sel = !x || x === sel[0] ? [] : x === sel[1] ? [sel[0]] : [sel[0], x].filter(Boolean); select(); } };
  } else if (isTree) {
    const L = treeOf(pos), K = kinship(book.tree, pos, gender); sel = sel.filter(id => L.by.has(id));
    cam.innerHTML = drawTree(L, { face: id => face(person(id), pos), words: id => words(id, pos).map(esc), name: id => esc(nameOf(person(id), pos)), tint: id => tint(person(id)), isNew: m => fresh(m.at), dead: id => person(id).dead <= pos });
    const gen = r => { if (book.tree.names) return book.tree.names[book.tree.rows.findIndex(l => l.includes(r.ids[0]))]; const kid = r.ids.find(id => L.blood.some(b => b.id === id && !b.adopted)) || book.tree.root; return book.groups.find(g => g.id === person(kid).group)?.name || ""; };
    pins.innerHTML = L.rows.map(r => `<text>${esc(gen(r))}</text>`).join("");
    // подписи едут вместе с древом: у левого края ряда, а если там линия, то левее неё; совсем мелко: сбоку от портретов
    const tags = [...pins.children], wide = tags.map(t => t.getComputedTextLength() / 13), fs = k => Math.min(17, Math.max(12, 24 * k)), side = k => 52 * k < fs(k) + 5, edge = (i, k) => side(k) ? L.rows[i].left - (8 + wide[i] * fs(k)) / k : Math.min(L.rows[i].left, L.rows[i].stop - (8 + wide[i] * fs(k)) / k);
    const bounds = () => { // место под подписи входит в размер древа, чтобы «показать всё» показывало и их
      const s = svgEl.getBoundingClientRect(), i = inset(), b = L.bounds, h = Math.max(120, s.height - i.top - i.bottom); let x = b.x;
      for (let n = 0; n < 4; n++) { const k = Math.min(1.2, s.width / (b.x + b.w - x), h / b.h); x = Math.min(b.x, ...L.rows.map((_, i) => edge(i, k) - 10 / k)); }
      return { ...b, x, w: b.x + b.w - x };
    };
    select = (keep) => {
      if (sel.length) el.querySelector(".legend").open = false;
      let lit = []; if (!sel.length) paint(null); else {
        const ids = new Set(), edges = new Set();
        for (const id of sel) {
          const line = K.line(id); for (const x of line) if (!x.includes(">")) ids.add(x);
          for (const b of L.blood) if (line.has(b.a + ">" + b.id) || (sel.length === 1 && [b.a, b.b, b.id].includes(id))) { edges.add("f:" + b.id); [b.id, b.a, b.b].forEach(x => x && ids.add(x)); if (b.b) edges.add("b:" + [b.a, b.b].sort().join()); }
          if (sel.length === 1) for (const l of L.links) { const e = l.key.split(","); if (e.includes(id)) { edges.add("b:" + l.key); e.forEach(x => ids.add(x)); } }
          if (sel.length === 1) for (const b of book.tree.bonds) if (b.at <= pos && [b.a, b.b].includes(id)) { ids.add(b.a); ids.add(b.b); }
        }
        if (sel.length === 2) { const c = K.between(...sel); c?.ids.forEach((x, i) => { ids.add(x); if (i) edges.add("b:" + [x, c.ids[i - 1]].sort().join()); }); edges.add("b:" + [...sel].sort().join()); }
        paint(ids, edges); lit = [L.by.get(sel[0]), ...[...ids].map(x => L.by.get(x))];
      }
      $("panel").innerHTML = kinPanel(K, pos) || `<p class="tip">${$t("Нажми на двух героев, и сайт скажет, кем они друг другу приходятся")}</p>`;
      const m = L.by.get(sel.at(-1)); if (m && !keep) sel.length === 2 ? map.frame([m, ...lit].filter(Boolean), .28) : map.reveal(m.x, m.y);
    };
    const lately = L.nodes.toSorted((a, b) => b.at - a.at)[0];
    opts = { bounds, focus: L.by.get(sel.at(-1)) || lately, onTap(x) { if (!x && !sel.length) return; sel = !x ? [] : sel.includes(x) ? sel.filter(y => y !== x) : [...sel, x].slice(-2); select(); },
      onView(v) { cam.style.setProperty("--fs", Math.min(16.5, Math.max(13.5, 10.5 / v.k))); const f = fs(v.k); tags.forEach((t, i) => { t.style.fontSize = f + "px"; t.setAttribute("transform", `translate(${v.x + edge(i, v.k) * v.k} ${side(v.k) ? v.y + L.rows[i].y * v.k + f * .35 : v.y + L.rows[i].top * v.k + f + 2})`); }); } };
    opts.key = L.nodes.map(n => n.id).join();
  } else {
    const all = pairs(pos), look = id => { const p = person(id); return { name: esc(nameOf(p, pos)), words: label(words(id, pos)).map(esc), html: `<circle r="37" fill="${tint(p)}"/><g clip-path="url(#disc)" color="#17261e"><g transform="translate(-43.5 -48) scale(.435)">${face(p, pos)}</g></g>` }; };
    const S = stage(cam, { person: look, from: spots, view: b => { const r = svgEl.getBoundingClientRect(), i = inset(), h = Math.max(120, r.height - i.top - i.bottom), k = Math.min(r.width / b.w, h / b.h, 1.2); return { k, x: r.width / 2 - (b.x + b.w / 2) * k, y: i.top + h / 2 - (b.y + b.h / 2) * k }; } }); let hub = null; const order = Object.keys(KINDS), size = () => { const r = svgEl.getBoundingClientRect(), i = inset(); return [r.width - 8, Math.max(150, r.height - i.top - i.bottom)]; };
    const ring = id => all.filter(l => l.a === id || l.b === id).map(l => ({ id: l.a === id ? l.b : l.a, type: l.type, word: esc(l.a === id ? l.say.at(-1) : l.say[0]), ru: (l.a === id ? (l.ru || l.say).at(-1) : (l.ru || l.say)[0]), to: l.to, link: l, fresh: fresh(l.at) })).sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type) || age(a.ru) - age(b.ru));
    const kinWord = (a, b) => { const r = bloodK?.between(a, b); return r?.ids.length === 2 ? r.steps[0].split(" по ")[0] : ""; }; // кем a приходится b
    const hung = (id, l) => { // внуки висят на детях, правнуки на внуках, племянники на братьях и сёстрах, дедушки, бабушки, дяди и тёти на родителях
      for (const m of l) {
        const r = m.type === "kin" && bloodK?.between(m.id, id); if (!r || r.ids.length !== 2 || !(m.link.tree || [r.steps[0] + " и " + r.back, r.back + " и " + r.steps[0]].includes(m.link.said || m.link.text))) continue;
        const rule = [[/^(внук|внучка|внуки)$/, 3, 3], [/^(племянник|племянница|племянники)$/, 2, 3], [/^(дед|бабушка)$/, 1, 1], [/^(дядя|дяди|тётя)$/, 1, 2], [/^(правнук|правнучка|правнуки)$/, 4, 3]].find(x => x[0].test(kinWord(m.id, id))); if (!rule) continue;
        m.up = l.find(v => v !== m && !v.up && age(kinWord(v.id, id)) === rule[1] && age(kinWord(m.id, v.id)) === rule[2])?.id;
      }
      return l.filter(m => !m.up).flatMap(m => [m, ...l.filter(x => x.up === m.id)]);
    };
    const tight = `<p class="tip">${$t("Людей много: разверни жёлтой кнопкой")}</p>`, hint = `<p class="tip">${$t("Нажми на соседа, и раскроются его люди")}</p>`; let path = [];
    const lay = prefer => { // новый герой в центре: остальные перелетают, камера показывает всех
      path = []; el.classList.remove("picked"); hub = hubOf(pos, all); $("panel").innerHTML = hint; const [w, h] = size(), t = S.hero(hub, hung(hub, ring(hub)), w, h, prefer), small = t < 11 && !full; S.light(null); // людный круг мельчит: подсказываем про весь экран
      if (small) $("panel").innerHTML = tight; el.classList.toggle("crowd", small);
    };
    select = (key, way) => { // раскрыть ветку от этого героя; если он сам из раскрытой ветки, путь становится длиннее; way: готовый путь целиком
      const i = path.indexOf(key), up = key && S.fans.findIndex(f => f.fan.some(m => m.key === key)); path = way ? [...way] : !key ? [] : i >= 0 ? path.slice(0, i + 1) : up >= 0 ? [...path.slice(0, up + 1), key] : [key];
      const who = k => k.split(">").at(-1), steps = path.map((k, i) => ({ key: k, sats: ring(who(k)).filter(m => m.id !== (i ? who(path[i - 1]) : hub)) })); // нет только того, от кого пришли: он на толстой линии. Остальных показываем всех, даже если уже проходили через них
      el.classList.toggle("picked", !!key); if (!key) { S.open([]); S.light(null); $("panel").innerHTML = el.classList.contains("crowd") ? tight : hint; return map.whole(); }
      const from = path.length > 1 ? path.at(-2) : hub, id = key.split(">").at(-1); $("panel").innerHTML = pairPanel(from.split(">").at(-1), id, pos, path.length > 1 ? [hub, ...path.map(k => k.split(">").at(-1))] : null);
      S.open(steps, ...size()); S.light(path); const at = S.node.get(key); const fan = [...S.node.values()].filter(m => m.up === key);
      const l = [at, S.node.get(at.up), ...fan], span = k => Math.max(...l.map(m => m[k])) - Math.min(...l.map(m => m[k])), [w, h] = size();
      (span("x") + 120) * .72 <= w && (span("y") + 146) * .72 <= h ? map.frame(l, .72) : map.frame([at, ...fan], .6, 46); // откуда пришли, показываем, если это не мельчит остальных
    };
    el.centre = (id, prefer) => { focus = id; lay(prefer); map.whole(); note(hub, path); };
    el.show = (id, way) => { if (id !== hub) { focus = id; lay(); map.whole(); } select(way.at(-1) ?? null, way); note(hub, path); };
    lay(); opts = { bounds: () => S.box, onTap(x) { if (x ? x === path.at(-1) : !path.length) return x && el.centre(S.node.get(x).id, x); if (x === hub && !path.length) return openCard(x); select(x === hub ? null : x); note(hub, path); },
      onDrag: (x, px, py) => S.drag(x, px, py), onDrop: () => S.drop(), onView(v) { cam.style.setProperty("--fs", 13); } };
    map = mount(svgEl, { ...opts, inset, view: null }); map.tap = opts.onTap; const stop = map.destroy; map.destroy = () => { const v = map.view; spots = new Map([...S.all].filter(([, m]) => m.to?.o).map(([i, m]) => [i, { x: m.x * v.k + v.x, y: m.y * v.k + v.y, r: m.r * v.k }])); S.stop(); stop(); }; if (S.all.has(wish) && wish !== hub) select(wish); else if (back?.length) select(back.at(-1), back); wish = back = null; note(hub, path); return;
  }
  map = mount(svgEl, { ...opts, inset, view: cams[id]?.key === opts.key ? cams[id].v : null, onView(v) { opts.onView(v); cams[id] = { v, key: opts.key }; } });
  map.tap = opts.onTap; select(!!cams[id]);
}
const goHub = (id, pos) => `<button class="ghost" data-hub="${id}">${$t("Поставить в центр: {a}", { a: esc(shortOf(person(id), pos).replaceAll("\u00ad", "")) })}</button>`;
function elders(left) { // родня: под каждым все его дети и внуки, а ещё братья и сёстры; что показали, из left убираем
  const out = [], row = book.tree ? book.tree.rows.flat() : [], side = (l, t, id) => t.a === id ? l.at(-1) : l[0], word = (t, id) => side(t.ru || t.say, t, id), all = [...left], done = new Set();
  for (const id of row) {
    const l = all.filter(t => (t.a === id || t.b === id) && [2, 3, 4].includes(age(word(t, id))) && !/правнук|правнуч/.test(word(t, id))).sort((x, y) => (age(word(x, id)) + 2) % 5 - (age(word(y, id)) + 2) % 5); // сперва дети, потом внуки, потом братья и сёстры
    if (!l.some(t => age(word(t, id)) > 2) && l.every(t => done.has(t))) continue;
    for (const t of l) { done.add(t); left.delete(t); } out.push([id, l.map(t => ({ ...t, short: (t.said || t.text).includes(",") ? t.text : side(t.say, t, id) }))]);
  }
  for (const t of left) if (t.tree) left.delete(t); // дяди и племянники из древа видны на круге героя, здесь они бы повторяли тех же людей
  return out;
}
function stories(links, pos) { // одна тема на всю книгу: вокруг кого больше всего линий, тот и открывает историю
  const left = new Set(links), out = [], kids = kind === "kin" ? elders(left) : []; while (left.size) {
    const n = new Map(); for (const l of left) for (const i of [l.a, l.b]) n.set(i, (n.get(i) || 0) + 1);
    const top = [...n].sort((a, b) => b[1] - a[1])[0], own = [...left].filter(l => top[1] > 1 ? l.a === top[0] || l.b === top[0] : l === left.values().next().value); for (const l of own) left.delete(l); out.push([top[1] > 1 ? top[0] : own[0].a, own]);
  }
  const big = t => esc(t[0].toUpperCase() + t.slice(1)), who = (id, c) => `<button class="${c}" data-hub="${id}"><span class="ava" style="--c:${tint(person(id))}">${pic(person(id), pos)}</span><b>${esc(shortOf(person(id), pos))}</b></button>`, tag = l => isNew(l, pos) ? `<span class="tag">${$t("Новое.")}</span> ` : "", seal = `<i class="seal"><svg viewBox="-12 -12 24 24" aria-hidden="true">${icon(kind)}</svg></i>`;
  const crowd = out.filter(([, l]) => l.length > 1), duos = out.filter(([, l]) => l.length < 2);
  return `<section><h2>${KINDS[kind][1]}</h2><p class="dim" style="margin-top:6px">${kids.length ? `${$t("Рядом с каждым его дети, внуки, братья и сёстры.")} ` : ""}${$t("Нажми на лицо, чтобы увидеть всех, кто связан с этим героем.")}</p>
    <div class="sagas">${[...kids, ...crowd].map(([id, l]) => `<article class="saga">${who(id, "lead1")}<div>${l.map(t => { const o = t.a === id ? t.b : t.a, p = person(o); return `<button data-pair="${id},${o}"><span class="ava" style="--c:${tint(p)}">${pic(p, pos)}</span><span><b>${esc(shortOf(p, pos))}</b>${tag(t)}${big(t.short || t.text)}</span></button>`; }).join("")}</div>${seal}</article>`).join("")}</div>
    ${duos.length ? `<div class="duos">${duos.map(([, [t]]) => `<article class="pairc"><div>${who(t.a, "")}${seal}${who(t.b, "")}</div><button data-pair="${t.a},${t.b}">${tag(t)}${big(t.text)}</button></article>`).join("")}</div>` : ""}</section>`;
}
function pairPanel(a, b, pos, way) { // что между двумя героями сейчас и как было раньше
  const same = t => (t.a === a && t.b === b) || (t.a === b && t.b === a), said = book.ties.filter(t => t.at <= pos && same(t)), one = pairs(pos).find(same), l = said.length ? said : [one], now = l.at(-1), blood = bloodNow.find(same), was = l.slice(0, -1).filter((t, i, m) => !(blood && [blood.said, blood.said.split(" и ").reverse().join(" и ")].includes(t.said || t.text)) && t.text !== now.text && m.findLastIndex(x => x.text === t.text) === i);
  const ava = id => `<button class="kf" data-who="${id}" style="--k:var(--${now.type})"><span class="ava">${pic(person(id), pos)}</span></button>`, big = t => esc(t[0].toUpperCase() + t.slice(1));
  return `<div class="kin pair" style="--k:var(--${now.type})"><div class="faces">${ava(a)}<i><svg viewBox="-12 -12 24 24" aria-hidden="true">${icon(now.type)}</svg></i>${ava(b)}</div><button class="x" id="unsel" aria-label="${$t("Закрыть")}">×</button>
    <div class="told"><small>${way ? way.map(i => esc(shortOf(person(i), pos))).join(" → ") : $t("{a} и {b}", { a: esc(shortOf(person(a), pos)), b: esc(shortOf(person(b), pos)) })}${isNew(now, pos) ? ` <span class="tag">${$t("Новое")}</span>` : ""}</small><b>${big(now.text)}</b>${blood ? `<p>${$t("По родству: {a}", { a: esc(blood.text) })}</p>` : ""}${was.length ? `<details><summary>${$t("Как было раньше")}</summary><ol>${was.toReversed().map(t => `<li style="--k:var(--${t.type})">${esc(t.text)}</li>`).join("")}</ol></details>` : ""}</div>${goHub(b, pos)}</div>`;
}
function chooser() { // выбрать, чей круг показать
  const pos = place(), all = pairs(pos), on = known(pos).filter(p => all.some(l => l.a === p.id || l.b === p.id));
  $("card").innerHTML = `<div class="in pickers"><button class="x" aria-label="${$t("Закрыть")}">×</button><h2>${$t("Чей круг показать?")}</h2>${book.groups.map(g => { const l = on.filter(p => groupOf(p) === g.id); return l.length ? `<h3>${esc(g.name)}</h3><div class="faces4">${l.map(p => `<button data-hub="${p.id}" style="--k:${tint(p)}"><span class="ava">${pic(p, pos)}</span>${esc(shortOf(p, pos))}</button>`).join("")}</div>` : ""; }).join("")}</div>`;
  $("card").showModal(); $("card").scrollTop = 0;
}
const showHub = id => { if ($("card").open) $("card").close(); const el = $("map"); if (web && tab === "tree" && el?.centre) return el.centre(id); focus = id; kind = null; web = true; tab = planted() ? "tree" : "ties"; draw(true); };
const rel = (list, pos, kind) => list.map(([p, t]) => `<button data-${kind}="${p.id}" style="--k:var(--${t.type})"><span class="ava">${pic(p, pos)}</span><span><b>${esc(nameOf(p, pos))}</b><br>${esc(t.text)}</span></button>`).join("");

const loved = id => hall.has(`${book.id}/${id}`);
// Комната «Любимые герои» смотрит в несколько книг сразу: as на миг открывает нужную и считает всё на её странице
const library = new Map(), fetchBook = id => { if (stock.charts.has(id)) return Promise.resolve(stock.open(id)); if (!library.has(id)) library.set(id, Promise.all([load(`books/${id}/book.json`), load(`books/${id}/looks.json`), tongue === "ru" ? null : fetched(`books/${id}/lang/${tongue}.json`).catch(e => { if (!e.none) setTimeout(() => library.delete(id)); return null; })]).then(([m, l, w]) => [dress(m, w), l]).catch(e => { library.delete(id); throw e; })); return library.get(id); };
const as = (b, look) => { const was = [book, looks]; [book, looks] = b; try { return look(place()); } finally { [book, looks] = was; } };
// Всё, что известно о герое на этой странице: для карточки в комнате любимых
function dossier(p, pos) {
  const want = last(p.want, pos)?.text, facts = p.facts.filter(f => f.at <= pos), old = facts.length > 6 ? facts.slice(0, -4) : [], ties = tiesOf(p.id, pos).map(([o, t]) => [person(o), t]), s = scenesOf(p, pos);
  return `${want ? `<h3>${$t("Чего хочет")}</h3><p>${esc(want)}</p>` : ""}${facts.length ? `<h3>${$t("Что уже известно")}</h3>${old.length ? `<details><summary>${$t("С самого начала: ещё {a}", { a: old.length })}</summary>${log(old, pos)}</details>` : ""}${log(facts.slice(old.length), pos)}` : `<p class="dim">${$t("Пока об этом герое почти ничего не сказано.")}</p>`}
    ${ties.length ? `<h3>${$t("Кто вокруг")}</h3><div class="rel">${ties.map(([o, t]) => `<button data-visit="${book.id}/${o.id}" style="--k:var(--${t.type})"><span class="ava">${pic(o, pos)}</span><span><b>${esc(nameOf(o, pos))}</b><br>${esc(t.text)}</span></button>`).join("")}</div>` : ""}
    ${s.length ? `<h3>${$t("Где появлялся на страницах")}</h3><div class="heat solo"><div>${s.map(([a, b]) => `<i style="left:${a / pos * 100}%;width:${(b - a) / pos * 100}%"></i>`).join("")}</div></div><p class="dim">${$t("Слева начало книги, справа твоя страница.")}</p>` : ""}`.replace("Где появлялся", p.female ? $t("Где появлялась") : $t("Где появлялся"));
}
let guest = null; // герой, к которому идём со стены
const hall = setup({ $, esc, plural, store, shelf: () => catalog, open: fetchBook, as, known, tint, face, nameOf, shortOf, pic, role: (p, pos) => last(p.names, pos).role, dossier, groups: () => book.groups.map(g => ({ has: p => groupOf(p) === g.id })), visit: (id, who) => { guest = { id, who }; location.hash = id; } });
// Схема «кто кому кто» для карты-метро: те же места, линии и подписи, что в самой книге на странице читателя
function plot(pos) {
  useKinds(book.kinds); const all = known(pos), ties = pairs(pos), grown = own()?.grove, who = new Map(all.map(p => [p.id, { name: nameOf(p, pos), short: shortOf(p, pos).replaceAll("\u00ad", ""), role: last(p.names, pos).role, tint: tint(p) }]));
  const B = book, G = grown && own().grove(all.map(p => p.id), ties, { name: id => who.get(id).short, face: () => "", fresh: () => false }), L = !grown && book.tree && treeOf(pos);
  return { pos, who, ties, early: (a, b) => B.ties.find(t => (t.a === a && t.b === b) || (t.a === b && t.b === a))?.at ?? 1, kinds: Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v[0]])), short: tongue === "ru" || book.raw ? book.short : catalog.find(b => b.id === book.id)?.title || book.short, lead: book.lead || 0, tail: book.tail || 0, events: book.events.filter(e => e.at <= pos).length, by: (G || L)?.by || new Map(), bounds: (G || L)?.bounds, tag: G?.tag, blood: L?.blood || [],
    html: G ? G.html : L ? drawTree(L, { face: () => "", words: id => words(id, pos).map(esc), name: id => esc(nameOf(person(id), pos)), tint: id => tint(person(id)), isNew: () => false, dead: id => person(id).dead <= pos }) : "" };
}
const metro = underground({ $, esc, plural, store, load, shelf: () => catalog, open: fetchBook, visit: (id, who) => { guest = { id, who }; location.hash = id; }, pic: (k, t) => svg(t.face(k.split("/")[1]), esc(t.who.get(k.split("/")[1]).name)),
  city: B => { try { return { ...as(B, plot), face: id => as(B, pos => face(person(id), pos)) }; } finally { useKinds(book?.kinds); } } });
function openCard(id) {
  hall.commit();
  const pos = place(), p = book.people.find(x => x.id === id), n = last(p.names, pos), facts = p.facts.filter(f => f.at <= pos), want = last(p.want, pos)?.text;
  const list = tiesOf(id, pos).map(([o, t]) => [book.people.find(x => x.id === o), t]);
  $("card").innerHTML = `<div class="hero" style="--c:${tint(p)}">${pic(p, pos)}<div><h2>${esc(n.name)}</h2><p>${esc(n.role)}</p><button class="fav" data-fav="${id}" aria-pressed="${loved(id)}">${heart(loved(id))}<span>${loved(id) ? $t("В любимых") : $t("В любимые")}</span></button><a class="tolook" href="${hall.HASH}"${loved(id) ? "" : " hidden"}>${$t("Посмотреть на стене")}</a></div><button class="x" aria-label="${$t("Закрыть")}">×</button></div><div class="in">
    <details class="mine"${loved(id) ? "" : " hidden"}><summary>${$t("Мои заметки")}</summary>${hall.notes(`${book.id}/${id}`)}</details>
    ${unseen(p, pos)}${want ? `<h3>${$t("Чего хочет")}</h3><p>${esc(want)}</p>` : ""}${facts.length ? `<h3>${$t("Что уже известно")}</h3>${log(facts, pos)}` : `<p class="dim">${$t("Пока об этом герое почти ничего не сказано.")}</p>`}
    ${list.length ? `<h3>${$t("Связи")}</h3><button class="ghost" data-hub="${id}" style="margin:2px 0 10px">${$t("Показать на карте")}</button><div class="rel">${rel(list, pos, "who")}</div>` : ""}</div>`;
  if (!$("card").open) $("card").showModal();
  $("card").scrollTop = 0;
}

/* ---------- Напомнить после перерыва ---------- */
const DAY = 864e5, PAUSE = 2 * DAY;
const seen = { // когда уже напоминали; отдельно от страниц, чтобы не перебить более свежую страницу с другого устройства
  get() { try { return JSON.parse(localStorage.getItem("shelf-seen") || "{}")?.[book.id] || 0; } catch { return 0; } },
  set() { try { localStorage.setItem("shelf-seen", JSON.stringify({ ...JSON.parse(localStorage.getItem("shelf-seen") || "{}"), [book.id]: Date.now() })); } catch { /* напомнит ещё раз, не страшно */ } },
};
function maybeRecall() {
  const s = !$("book").hidden && cur(); if (!s || s.done || $("card").open || !(s.read || s.saved)) return;
  if (Date.now() - Math.max(s.read || s.saved, seen.get()) > PAUSE && book.events.filter(e => e.at <= place()).length > 1) recall();
}
function recall() {
  const pos = place(), s = cur(), sc = sceneAt(pos), here = present(sc, pos).slice(0, 6), R = book.recall || {}, ch = last(book.chapters, pos), days = Math.floor((Date.now() - (s.read || s.saved)) / DAY);
  const ev = book.events.filter(e => e.at <= pos).slice(-5), q = book.questions.filter(x => x.at <= pos && x.to > pos).slice(-3), ids = new Set(here.map(p => p.id));
  const same = p => p.clan && known(pos).filter(x => x.clan === p.clan).length > 1 && last(p.mark || [], pos)?.text; // у тёзок полезнее не роль, а отличие
  const ties = R.ties ? pairs(pos).filter(t => !t.tree && R.ties.kinds.includes(t.type) && (ids.has(t.a) || ids.has(t.b))).sort((a, b) => b.at - a.at).slice(0, 4) : [];
  $("card").innerHTML = `<div class="recall"><div class="view">${backdrop(sc.bg)}<button class="x" aria-label="${$t("Закрыть")}">×</button></div><div class="in">
    <h2>${esc(R.title || $t("Где мы остановились"))}</h2><p class="dim">${esc([s.pos != null ? $t("Прочитано {a}%", { a: near100(s.pos) }) : $t("Страница {a} из {b}", { a: s.page, b: s.total }), ch?.name.replace(/^Глава/, $t("глава"))].filter(Boolean).join(", "))}${days > 0 ? $t(". Книга ждала {a}\u00a0{b}", { a: days, b: plural(days, "день", "дня", "дней") }) : ""}.</p>
    <h3>${esc(R.before || $t("Перед этим"))}</h3><ol class="trail">${ev.map(e => `<li>${esc(e.text)}</li>`).join("")}<li class="here"><b>${esc(sc.place)}. ${esc(sc.time)}.</b> ${esc(sc.text)}</li></ol>
    ${here.length ? `<h3>${esc(R.near || $t("Кто сейчас рядом"))}</h3><div class="rel">${here.map(p => row(p, pos, same(p) || last(p.names, pos).role)).join("")}</div>` : ""}
    ${ties.length ? `<h3>${esc(R.ties.title)}</h3><ul class="feud">${ties.map(t => `<li><span class="two">${pic(person(t.a), pos)}${pic(person(t.b), pos)}</span><span><b>${$t("{a} и {b}", { a: esc(shortOf(person(t.a), pos)), b: esc(shortOf(person(t.b), pos)) })}</b><br>${esc(t.text)}</span></li>`).join("")}</ul>` : ""}
    ${q.length ? `<h3>${esc(R.asks || $t("Пока непонятно"))}</h3><ul class="ask">${q.map(x => `<li>${esc(x.text)}</li>`).join("")}</ul>` : ""}
    <button class="go" data-shut>${$t("Читаю дальше")}</button></div></div>`;
  seen.set(); if (!$("card").open) $("card").showModal(); $("card").scrollTop = 0;
}

/* ---------- Поиск места по словам ---------- */
const plain = s => s.toLowerCase().replaceAll("ё", "е").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
async function getText() {
  if (text) return text;
  if (book.search === "hash") { // текста книги на сайте нет, только обрезанные отпечатки троек слов
    const j = await load(`books/${book.id}/index.json`), A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    return text = { hash: j, bags: j.bags.map(b => { const s = new Set(); for (let i = 0; i < b.length; i += 2) s.add(A.indexOf(b[i]) << 6 | A.indexOf(b[i + 1])); return s; }) };
  }
  const paras = await load(`books/${book.id}/text.json`), marks = []; let flat = " ", raw = 0;
  for (const p of paras) { const c = plain(p); marks.push([flat.length, c.length, raw, p.length]); if (c) flat += c + " "; raw += p.length; }
  return text = { paras, marks, flat, raw };
}
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
const crc = s => { let c = ~0; for (const b of new TextEncoder().encode(s)) c = CRC[(c ^ b) & 255] ^ c >>> 8; return ~c >>> 0; };
function byHash(t, w) {
  const h = []; for (let i = 0; i + 2 < w.length; i++) h.push(crc(w.slice(i, i + 3).join(" ")) & 4095);
  if (h.length < 3) return { few: true };
  let best = 0, at = [];
  t.bags.forEach((b, i) => { const c = t.bags[i + 1], n = h.reduce((n, x) => n + (b.has(x) || !!c?.has(x)), 0), first = h.filter(x => b.has(x)).length; if (!first) return; if (n > best) { best = n; at = [[i, first]]; } else if (n === best) at.push([i, first]); });
  if (best < Math.max(3, Math.ceil(h.length * .7))) return {};
  const lo = at[0][0], hi = at.at(-1)[0]; // одно место даёт соседние кусочки, разные места разбросаны
  if (hi - lo > 2) return { few: true };
  const [i, first] = at.toSorted((a, b) => b[1] - a[1])[0];
  return { at: Math.min(1, (i + (first === h.length ? .5 : .85)) * t.hash.step / t.hash.length) };
}
function lookup(t, phrase) {
  const w = plain(phrase).split(" ").filter(Boolean);
  if (t.hash) return byHash(t, w);
  if (w.length < 3) return { few: true };
  for (let n = w.length; n >= Math.max(3, w.length - 3); n--) for (const part of n === w.length ? [w] : [w.slice(0, n), w.slice(-n)]) {
    const q = part.join(" "), i = t.flat.indexOf(" " + q);
    if (i < 0) continue;
    if (t.flat.indexOf(" " + q, i + 1) >= 0) return { few: true };
    const m = t.marks.findLast(x => x[0] <= i + 1);
    return { at: (m[2] + m[3] * Math.min(1, (i + 1 - m[0]) / (m[1] || 1))) / t.raw };
  }
  return {};
}
async function seek(sure) {
  const out = $("found"); out.textContent = $t("Ищу…");
  let r; try { r = lookup(await getText(), $("phrase").value); } catch { out.textContent = $t("Не получилось загрузить текст. Проверь интернет и попробуй ещё раз."); return; }
  if (r.few) return void (out.textContent = $t("Маловато слов, такое место может быть не одно. Добавь ещё несколько подряд."));
  if (r.at == null) return void (out.textContent = $t("Не нашёл такого места. Проверь опечатки или возьми другое предложение с этой же страницы."));
  const s = cur(), before = place();
  if (r.at > before + .06 && !sure) { // далёкий прыжок вперёд может открыть лишнее
    out.innerHTML = `${$t("Нашёл, но это заметно дальше твоей страницы. Точно уже там?")} <button class="go" id="jump">${$t("Да, перейти")}</button>`; return;
  }
  // старые точки, которые спорят с новой, выбрасываем
  const marks = (s.marks || []).filter(([p, a]) => (p < s.page && a < r.at) || (p > s.page && a > r.at));
  if (s.page > 1 && r.at > 0) marks.push([s.page, r.at]);
  marks.sort((a, b) => a[0] - b[0]);
  store.set(book.id, { page: s.page, total: s.total, read: Date.now(), marks, from: Math.min(s.from ?? -1, r.at), fav: s.fav || [], got: s.got || [], ...keepsake(s) });
  draw();
  const shift = Math.round(Math.abs(r.at - before) * s.total);
  $("fit").open = true; $("found").textContent = shift ? $t("Нашёл и подвинул на {a} {b}. Дальше страницы будут считаться точнее.", { a: shift, b: plural(shift, "страницу", "страницы", "страниц") }) : $t("Нашёл. Страница и так считалась верно.");
}
async function peek() {
  try {
    const t = await getText(), n = place() * t.raw, i = Math.max(0, t.marks.findLastIndex(m => m[2] <= n)), at = n - t.marks[i][2], from = t.paras[i].lastIndexOf(" ", at) + 1;
    $("peek").innerHTML = `${$t("Сайт думает, что твоя страница начинается примерно так:")} <q>${esc(t.paras[i].slice(from, from + 90))}…</q>`;
  } catch { /* подсказка необязательна */ }
}

/* ---------- Отрисовка ---------- */
const alien = () => tongue === "ru" || book.raw || !ours0(book.id) ? "" : `<p class="dim alien" style="margin-top:12px">${$t("Перевода этой карты нет, она на русском.")}</p>`; // карту защищённой книги мы не переводим
const ours0 = id => base.some(b => b.id === id);
function draw(top) {
  const pos = place(), was = motion.spot($("tabs")); fillForm();
  for (const el of [$("book"), $("card")]) el.dataset.mood = pos >= 0 && own()?.mood?.(ctx(pos)) || "";
  $("tabs").hidden = pos < 0;
  $("tabs").innerHTML = (own()?.TABS || (book.tree ? FAMILY : TABS)).map(([k, n]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${n}<i></i></button>`).join("");
  if (pos < 0) {
    bindMap(pos); $("view").innerHTML = `<div class="stage" style="min-height:46vh">${backdrop(book.cover)}</div><section><p class="lead">${$t("Впиши наверху две цифры: на какой ты странице и сколько всего страниц показывает твоя читалка. Обычно это видно внизу экрана, например «57 из 240».")}</p>${here && !lib.mine.off && ours(book) ? `<p style="margin-top:14px"><button class="go" data-readhere>${$t("Читать прямо здесь")}</button></p><p class="dim" style="margin-top:8px">${$t("Тогда страницу вписывать не нужно.")}</p>` : ""}${here && !lib.mine.off && !ours(book) ? `<p style="margin-top:14px">${fileBtn(book.id, $t("Добавить файл книги"), "go")}</p><p class="dim" style="margin-top:8px">${$t("Есть книга файлом? Добавь её сюда и читай прямо здесь, страницу вписывать не придётся.")}</p>` : ""}<p style="margin-top:12px">${$t("Сайт покажет героев и события только до начала твоей страницы.")}</p>${alien()}</section>`;
    return;
  }
  leave(); $("view").innerHTML = (tab !== "now" && halfway() && pos >= halfway() ? halfNote(halfway()) : "") + (own()?.views?.[tab]?.(ctx(pos)) ?? views[tab](pos)) + (tab === "now" ? alien() : "");
  if (top) window.scrollTo(0, 0);
  bindMap(pos);
  if (tab === "now") air();
  motion.slide($("tabs"), $("view"), was, !!$("map"));
}
/* ---------- Живой воздух над сценой: бабочки, дождь, цветы ---------- */
const calm = matchMedia("(prefers-reduced-motion:reduce)");
function butterfly(box, x, y, away) {
  const b = document.createElement("i"), r = Math.random; b.className = `fly${away ? " away" : ""}${book?.air === "summer" ? " pale" : ""}`; b.innerHTML = flying;
  b.style.cssText = `left:${x}%;top:${y}%;--a:${r() * 60 - 30}px;--b:${-20 - r() * 50}px;--c:${r() * 120 - 60}px;--d:${r() * 40 - 10}px;--t:${7 + r() * 6}s;--s:${.75 + r() * .6};--ox:${(r() - .5) * 460}px;--oy:${-160 - r() * 260}px`;
  box.append(b); if (away) setTimeout(() => b.remove(), 3200);
}
const outside = bg => book.air !== "summer" || /^(manor|bull|forge|garden|stable|yard|road|village|dusk|pond)$/.test(bg); // бабочки летают только на улице
function air() {
  const box = document.querySelector(".air"); if (box && !calm.matches && own()?.air) return own().air(box); if (!box || !book.air || calm.matches) return;
  const kind = box.dataset.air; if (!outside(kind)) return;
  if (kind === "rainhouse" || kind === "nighttrain") box.innerHTML = Array.from({ length: 34 }, () => `<i class="drop" style="left:${Math.random() * 104}%;animation-delay:${-Math.random() * 1.2}s;animation-duration:${.7 + Math.random() * .5}s"></i>`).join("");
  else if (kind === "pond") box.innerHTML = Array.from({ length: 16 }, () => `<i class="spark" style="left:${4 + Math.random() * 92}%;top:${20 + Math.random() * 50}%;animation-delay:${-Math.random() * 5}s;animation-duration:${3 + Math.random() * 4}s"></i>`).join("");
  else if (kind === "flowers") box.innerHTML = Array.from({ length: 26 }, () => `<i class="petals" style="left:${Math.random() * 100}%;animation-delay:${-Math.random() * 9}s;animation-duration:${6 + Math.random() * 5}s"></i>`).join("");
  else for (let i = 0; i < (kind === "butterfly" ? 9 : 3); i++) butterfly(box, 8 + Math.random() * 80, 12 + Math.random() * 34);
}
/* ---------- Подарок по ссылке вида #dlya=Имя ---------- */
const reader = () => { try { return localStorage.getItem("reader") || ""; } catch { return ""; } };
function unwrap(name) {
  const to = base.find(b => b.id === "sto-let"); try { localStorage.setItem("reader", name); } catch { /* имя просто не запомнится */ }
  $("wait").hidden = $("shelf").hidden = $("book").hidden = $("hall").hidden = $("metro").hidden = true; $("gift").hidden = false; $("gift").className = "";
  $("gift").innerHTML = `<div class="air"></div><h1>${$t("{a}, это тебе", { a: esc(name) })}</h1><button id="unwrap" aria-label="${$t("Открыть подарок")}"><span class="inside">${backdrop(to.cover, "bg", to.fit || "YMax")}<b>${esc(to.title)}</b></span><span class="paper l"></span><span class="paper r"></span><span class="tape"></span><svg class="bow" viewBox="-70 -46 140 100" aria-hidden="true"><path d="M0 0C-20 -50 -74 -44 -62 -8C-54 20 -20 14 0 0ZM0 0C20 -50 74 -44 62 -8C54 20 20 14 0 0Z" fill="#cf2a63"/><path d="M0 0L-34 48L-16 44L-8 54L4 6ZM0 0L34 48L16 44L8 54L-4 6Z" fill="#a81d4d"/><circle r="13" fill="#ff7f9d"/></svg></button><p id="hint">${$t("Нажми на подарок")}</p><div id="after" hidden><p>${$t("Теперь у твоей книги есть семейное древо, сундук с находками и портреты всех, кто уже встретился на страницах. Дальше твоей страницы сайт не заглядывает.")}</p><a class="go" href="#${esc(to.id)}">${$t("Открыть книгу")}</a></div>`;
  $("unwrap").onclick = () => { if ($("gift").className) return; $("gift").className = "open"; $("hint").hidden = true; const box = $("gift").querySelector(".air"); if (!calm.matches) for (let i = 0; i < 26; i++) setTimeout(() => butterfly(box, 50, 50, true), i * 60); setTimeout(() => { $("after").hidden = false; if (!calm.matches) for (let i = 0; i < 4; i++) butterfly(box, 8 + Math.random() * 80, 8 + Math.random() * 70); }, calm.matches ? 0 : 900); };
}
const mates = id => stock.bookOf(id).map(lib.find).filter(Boolean).sort((a, b) => !!a.hidden - !!b.hidden || (b.opened || 0) - (a.opened || 0)); // файлы книги, к которой относится карта: на полке они одно целое
function onShelf(all) { // одна книга, одно место: карта и файл вместе. Сначала то, что читаешь, потом нетронутое, потом прочитанное
  const taken = new Set(), l = catalog.map(c => { const s = store.get(c.id), m = here ? mates(c.id) : [], own = m[0]; m.forEach(b => taken.add(b.id)); if (own?.hidden && !all) return null; const done = !!(s?.done || own?.done), pct = done ? 100 : Math.max(s ? Math.max(1, Math.round((s.pos ?? (s.page - 1) / s.total) * 100)) : 0, own ? Math.round(lib.share(own) * 100) : 0); return { id: c.id, map: c, own, s, title: c.title, pct: done ? 100 : Math.min(99, pct), state: done ? "done" : pct > 0 ? "now" : "new", at: Math.max(s?.read || 0, own?.opened || 0), end: s?.end || own?.finished || s?.read || own?.opened }; }).filter(Boolean);
  for (const b of shelves.sorted(lib.mine.list.filter(b => !taken.has(b.id) && !b.home && (all || !b.hidden))).slice(0, all ? undefined : 8)) l.push({ id: b.id, own: b, title: b.title, pct: Math.round(lib.share(b) * 100), state: b.done ? "done" : (b.far || 0) > 0 ? "now" : "new", at: b.opened || b.added || 0, end: b.finished || b.opened }); // на полке самые нужные, остальные на странице «Мои книги»
  const rank = { now: 0, new: 1, done: 2 }; return l.sort((a, b) => rank[a.state] - rank[b.state] || (a.state === "now" ? b.at - a.at : a.state === "done" ? (b.end || 0) - (a.end || 0) : 0)); // прочитанное давным-давно в самом низу
}
const facade = x => { const c = x.own && x.map?.mine && lib.cover(x.own); return c ? `<img class="face" src="${c}" alt="" loading="lazy">` : backdrop(x.map.cover, "bg", x.map.fit || "YMax"); }, thumbOf = x => { const c = !x.map && lib.cover(x.own); return `<span class="mini${x.map ? "" : " blankish"}" style="--spine:${esc(x.map ? x.map.spine : lib.hue(x.own))}">${c ? `<img src="${c}" alt="" loading="lazy">` : x.map ? facade(x) : `<b>${esc(x.title)}</b>`}</span>`; };
function volume({ map: b, own, s, pct, state }) { // книга с картой: обложка ведёт на её страницу, там и текст, и герои
  const face = own && b.mine && lib.cover(own); return `<div class="slot"><a class="vol ${esc(b.skin || "")}${face ? " own" : ""}${here ? " both" : ""}" href="#${esc(b.id)}" style="--spine:${esc(b.spine)}">${face ? facade({ own, map: b }) : `<span class="t"><b>${esc(b.title)}</b><span>${esc(b.author)}</span></span><span class="art">${facade({ map: b })}</span>`}<span class="p"><i style="width:${pct}%"></i>${state === "done" ? $t("Прочитана") : state === "new" ? $t("Начать") : own || s?.pos != null ? `${pct}%` : `<em>${$t("Страница")} </em>${$t("{a} из {b}", { a: s.page, b: s.total })}`}</span></a>${own ? lib.dots(own) : here && !lib.mine.off ? `<button class="bookdots" data-mapmenu="${esc(b.id)}" aria-label="${t("Сведения о книге")}: ${esc(b.title)}">${lib.DOTS}</button>` : ""}</div>`;
}
function drawShelf() {
  const n = innerWidth < 640 ? 2 : 4, books = onShelf().map(x => x.map ? volume(x) : lib.card(x.own));
  const cells = [...books, `<div class="slot"><p class="free">${$t("Здесь встанет следующая книга")}</p>${THINGS[1]()}</div>`]; let k = 2;
  while (cells.length < (n === 2 ? 6 : 8) || cells.length % n) { cells.push(`<div class="slot">${THINGS[k++ % THINGS.length]()}</div>`); }
  let html = ""; for (let i = 0; i < cells.length; i += n) html += `<div class="row" style="--n:${n}">${cells.slice(i, i + n).join("")}</div><div class="plank"></div>`;
  $("under").innerHTML = catalog.map((b, i) => { const s = store.get(b.id); return `<i style="--c:${esc(b.spine)}"${s ? s.done ? ' class="done"' : ' class="part"' : ""}></i>`; }).join("");
  care(); $("rows").innerHTML = html; $("plaque").innerHTML = here && !lib.mine.off ? stats.plaque() : ""; $("plaque").hidden = !$("plaque").innerHTML; $("intro").hidden = catalog.some(b => store.get(b.id)); const who = reader(); $("hello").hidden = !who; $("hello").textContent = who ? $t("Привет, {a}!", { a: who }) : "";
}
/* ---------- Свои книги ---------- */
const here = !window.claude && location.protocol.startsWith("http"); let reading = false, warned = false, wiredUp = false;
function care() { // под книгами: добавить и сохранить копию
  $("addbook").hidden = !here || lib.mine.off; const n = lib.mine.list.length; $("care").hidden = !here || lib.mine.off; $("care").innerHTML = `${n && copyDue(n) ? `<p>${t("Книги и заметки лежат только в этом телефоне. Сделай копию, чтобы не потерять.")}</p>` : ""}${n ? `<a href="${shelves.HASH}">${t("Все мои книги")}: ${n}</a>` : ""}<button id="copy">${t("Резервная копия")}</button><button id="locker">${lock.has() ? t("Снять замок") : t("Замок")}</button>${stock.hidden.size ? `<button id="putaway">${t("Убранные карты")}: ${stock.hidden.size}</button>` : ""}<button id="about">${t("О приложении")}</button>${READY.length > 1 ? `<button id="tongues">${t("Язык")}: ${LANGS[tongue]}</button>` : ""}`;
}
const copyDue = n => { try { return Date.now() - Math.max(+localStorage.getItem("copied") || 0, Math.min(...lib.mine.list.map(b => b.added))) > 21 * 864e5; } catch { return false; } };
async function bring(files) { files = [...files]; if (!files.length) return; if (files.length === 1 && /\.zip$/i.test(files[0].name)) { const { isCopy } = await import("./read/backup.js"), z = await isCopy(files[0]); if (z) return restore(z); }
  if (files.length === 1 && /\.json$/i.test(files[0].name) && files[0].size < 12e6 && /polka-chart|"(?:people|groups|style|ties|events)"\s*:/.test(await files[0].slice(0, 4000).text())) return ledger.take(files[0]); const had = new Set(lib.mine.list.map(b => b.id)); delete $("card").dataset.book; await lib.bring(files, { card: $("card"), redraw: () => redraw() }); fit(lib.mine.list.filter(b => !had.has(b.id)).slice(0, 12)); }
async function fit(l) { // только что добавленным книгам ищем карту
  for (const b of l) { const c = await stock.match(b).catch(() => null); if (!c) { if (canMake(b) && $("card").open) $("card").querySelector(`.about[data-id="${b.id}"] .go`)?.insertAdjacentHTML("afterend", offer()); continue; } await tied(b); redraw(); const box = $("card").querySelector(`.about[data-id="${b.id}"]`); if ($("card").open && box) box.querySelector(".go").insertAdjacentHTML("beforebegin", `<p class="hasmap"><b>${t("К книге есть карта")}</b>${t("Нажимай на имена прямо в тексте: вспомнишь, кто это, без спойлеров.")}</p>`); }
}
async function restore(z) {
  const { restore: run } = await import("./read/backup.js"), c = $("card"); c.innerHTML = `<div class="adding"><h2>${t("Возвращаю книги")}</h2><div class="meter"><i id="addbar"></i></div></div>`; if (!c.open) c.showModal();
  try { const r = await run(z, x => $("addbar").style.width = Math.round(x * 100) + "%"); store.boot(); await lib.load(); await stock.load(); lift(); drawShelf(); c.innerHTML = `<div class="added"><button class="x" aria-label="${t("Закрыть")}">×</button><h2>${t("Копия возвращена")}</h2><p>${t("Книги")}: ${r.books}. ${t("Пометки")}: ${r.notes}.</p>${r.lost.length ? `<p class="badfile"><b>${t("Файлов этих книг в копии нет")}</b>${r.lost.map(esc).join(", ")}. ${t("Добавь их заново, место и пометки вернутся.")}</p>` : ""}</div>`; } catch (e) { console.error(e); c.innerHTML = `<div class="added"><button class="x" aria-label="${t("Закрыть")}">×</button><h2>${t("Не получилось")}</h2><p>${esc(sayError(e))}</p></div>`; }
}
function copyCard() {
  const c = $("card"), n = lib.mine.list.length, mb = Math.round(lib.mine.list.reduce((a, b) => a + b.size, 0) / 1e6); delete c.dataset.book; c.innerHTML = `<div class="added"><button class="x" aria-label="${t("Закрыть")}">×</button><h2>${t("Резервная копия")}</h2><p>${t("Один файл: места в книгах, закладки, заметки и любимые герои. Сохрани его в «Файлы» или отправь себе в мессенджер.")}</p><div class="deeds">${n ? `<button data-copy="1">${t("Сохранить вместе с книгами")} (${Math.max(1, mb)} ${t("МБ")})</button>` : ""}<button data-copy="0">${n ? t("Сохранить без книг") : t("Сохранить копию")}</button><label class="filebtn">${t("Вернуть из копии")}<input type="file" id="copyfile"></label></div><p id="copysay" role="status" class="dim"></p></div>`; if (!c.open) c.showModal(); c.scrollTop = 0;
  $("copyfile").onchange = async e => { const { isCopy } = await import("./read/backup.js"), z = e.target.files[0] && await isCopy(e.target.files[0]); if (z) restore(z); else $("copysay").textContent = t("Это не резервная копия полки."); };
}
const CREDITS = [["foliate-js", "John Factotum", "MIT", "vendor/foliate/LICENSE.txt"], ["PDF.js", "Mozilla", "Apache 2.0", "vendor/pdfjs/LICENSE.txt"], ["fflate", "Arjun Barrett", "MIT", "vendor/fflate/LICENSE.txt"], ["djvu-rs", "Lev Matyushkin", "MIT", "vendor/djvu/LICENSE"], ["libarchive.js", "Nika Begiashvili", "MIT", "vendor/libarchive/LICENSE"], ["Literata", "TypeTogether", "OFL", "fonts/literata-license.txt"], ["PT Serif", "ParaType", "OFL", "fonts/ptserif-license.txt"], ["Andika", "SIL International", "OFL", "fonts/andika-license.txt"], ["DECO", "S. Boeve, N. Dirix et al.", "CC BY 4.0", "https://zenodo.org/records/23350163"], ["ru.wiktionary.org", "Wiktionary, kaikki.org", "CC BY-SA 4.0", "dict/LICENSE.txt"]];
function tongueCard() { // язык надписей и карт. Меняем и открываем страницу заново
  const c = $("card"); delete c.dataset.book; c.innerHTML = `<div class="added charts"><button class="x" aria-label="${t("Закрыть")}">×</button><h2>${t("Язык")}</h2><div class="pick2 tongues">${READY.map(k => [k, LANGS[k]]).map(([k, n]) => `<button lang="${k}" data-l="${k}" aria-pressed="${k === tongue}">${n}</button>`).join("")}</div><p class="dim">${t("Меняются надписи и карты. Сам текст книг остаётся таким, какой он в файле.")}</p>${tongue === "ru" ? "" : `<p class="dim">${t("Перевод сделан нейросетью. Если что-то звучит странно, напиши.")}</p><form><textarea rows="3" aria-label="${t("Ошибка в переводе")}" placeholder="${t("Что не так и как лучше")}" required></textarea><button class="go">${t("Отправить ошибку")}</button></form>`}<p id="chsay" role="status" class="dim"></p></div>`; if (!c.open) c.showModal(); c.scrollTop = 0; const say = m => $("chsay").textContent = m;
  c.querySelector(".tongues").onclick = async e => { const l = e.target.closest("[data-l]")?.dataset.l; if (!l || l === tongue) return; say("…"); try { if (l !== "ru") { const r = await fetch(`lang/${l}.json`); if (!r.ok) throw 0; await Promise.all(base.map(b => fetch(`books/${b.id}/lang/${l}.json`).catch(() => {}))); } localStorage.setItem("lang", l); c.close(); location.reload(); } catch { say(t("Язык не скачался. Проверь интернет.")); } }; // заодно язык ложится в память телефона и работает без интернета
  c.querySelector("form")?.addEventListener("submit", async e => { e.preventDefault(); const text = `${t("Книжная полка")}, ${LANGS[tongue]}: ${c.querySelector("textarea").value.trim()}`; try { if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); say(t("Скопировано. Отправь тому, кто дал тебе ссылку.")); } } catch (x) { if (x.name !== "AbortError") say(text); } });
}
function aboutCard() { const c = $("card"); delete c.dataset.book; c.innerHTML = `<div class="added"><button class="x" aria-label="${t("Закрыть")}">×</button><h2>${t("О приложении")}</h2><p>${t("Твои книги лежат только в этом телефоне и никуда не отправляются. Чужая защита с книг не снимается.")}</p><h3>${t("Помогли открытые проекты")}</h3><ul>${CREDITS.map(([n, w, l, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${n}</a>, ${w} (${l})</li>`).join("")}</ul></div>`; if (!c.open) c.showModal(); c.scrollTop = 0; }
// to: к какой карте файл
function homeFirst(e, to) { if (phone.installed || !phone.apple || warned || lib.mine.list.length) return; warned = true; e.preventDefault(); const c = $("card"); delete c.dataset.book; c.innerHTML = `<div class="added"><button class="x" aria-label="${t("Закрыть")}">×</button><h2>${t("Сначала поставь полку на экран")}</h2><p>${t("Айфон стирает данные сайтов, куда не заходили неделю. У полки на экране память своя, и книги, добавленные здесь, туда не переедут.")}</p><div class="deeds"><button data-toscreen>${t("Поставить на экран")}</button><label class="filebtn">${t("Всё равно добавить здесь")}<input type="file" multiple id="anyway"${to ? ` data-attach="${esc(to)}"` : ""}></label></div></div>`; c.showModal(); if (!to) $("anyway").onchange = q => bring(q.target.files); }
$("bookfile").addEventListener("click", e => homeFirst(e));
$("bookfile").addEventListener("change", e => { const f = [...e.target.files]; e.target.value = ""; bring(f); });
if (here) { const s = $("shelf"); let deep = 0; const files = e => [...e.dataTransfer?.types || []].includes("Files"); s.dataset.drop = t("Отпусти, поставлю на полку"); addEventListener("dragenter", e => { if (files(e) && !s.hidden) { deep++; s.classList.add("dropping"); } }); addEventListener("dragleave", e => { if (files(e) && --deep <= 0) { deep = 0; s.classList.remove("dropping"); } }); addEventListener("dragover", e => { if (files(e)) e.preventDefault(); }); addEventListener("drop", e => { if (!files(e)) return; e.preventDefault(); deep = 0; s.classList.remove("dropping"); if (!s.hidden) bring(e.dataTransfer.files); }); }
const bookCard = async b => { const c = $("card"); if (!b) return; delete c.dataset.book; await goals.load(); const d = goals.finishDate(b), m = goals.remains(b), left = m && goals.span(m); c.innerHTML = lib.info(b, false, [left && `<p class="dim">${t("Осталось читать")}: ${left}</p>`, d && `<p class="dim">${t("Дочитаешь примерно")} ${d.toLocaleDateString(document.documentElement.lang, { day: "numeric", month: "long" })}</p>`, stats.race(b), chartRow(b)].filter(Boolean).join(""), !!stock.linkOf(b.id)); if (!c.open) c.showModal(); c.scrollTop = 0; };
stats.setup({ items: () => onShelf(true), thumb: thumbOf, offer: x => x.own && !x.map && canMake(x.own) && !stock.linkOf(x.own.id) ? offer(`data-pitch="${esc(x.own.id)}"`) : "", faces: async () => { let people = 0, ties = 0; for (const c of catalog) if (store.get(c.id)) { const B = await chartOf(c.id), [p, q] = peek_(c.id, standing(c.id), () => { const pos = place(); return [known(pos).length, pairs(pos).length]; }); if (B) { people += p; ties += q; } } return { people, ties }; } });
$("plaque").addEventListener("click", e => { const b = lib.find(e.target.closest("[data-pitch]")?.dataset.pitch); if (b) ledger.pick(b); });
stats.wire($("stats"), time => lib.hand(goals.ics(time))); if (here) goals.load().then(() => { if (!$("shelf").hidden) drawShelf(); });
const redraw = () => { if (!$("shelf").hidden) drawShelf(); if (!$("mybooks").hidden) shelves.draw(); if (!$("stats").hidden) stats.draw(); if (!$("book").hidden && book) { const y = scrollY; draw(); scrollTo(0, y); } };
/* ---------- Карта и книга вместе ---------- */
const chartRow = b => { if (!readable(b)) return ""; const l = stock.linkOf(b.id), c = l && catalog.find(x => x.id === l.chart); return c ? `<div class="maprow"><a class="go" href="#${esc(c.id)}" data-read>${t("Карта книги")}</a><button data-mapof>${t("Другая карта")}</button><button data-wipe="${esc(c.id)}">${t("Удалить карту")}</button></div>` : canMake(b) ? offer() : `<div class="maprow"><button data-mapof>${t("Подключить карту")}</button></div>`; };
const canMake = b => readable(b) && !window.claude; // карту может сделать нейросеть
const leads = new Map(), standing = id => { const s = store.get(id); return !s ? -1 : s.done ? 1 : s.pos != null ? s.pos : interp(knots(s, leads.get(id) || 0), s.page, 0, 1); }; // где читатель на карте, даже если она не открыта
const loaded = new Map(), chartOf = async id => { const B = await fetchBook(id); loaded.set(id, B); leads.set(id, B[0].lead || 0); return B; };
async function tied(b) { lift(); const l = stock.linkOf(b.id); if (l) { await chartOf(l.chart); await cast.joined(b); } }
function follow(b, id, pos, began) { // карта идёт за чтением: только вперёд, назад её не уводит
  const s = store.get(id), was = standing(id); if (pos < 0) return; if (s && pos <= was + 1e-7) { if (s.via !== b.id) store.set(id, { ...s, via: b.id }); return; } const total = s?.total || Math.max(20, Math.round((stock.linkOf(b.id)?.length || b.chars) / 1800)), page = Math.max(1, Math.min(total, Math.floor(interp(knots({ total, marks: s?.marks }, leads.get(id) || 0), pos, 1, 0))));
  store.set(id, { fav: [], got: [], ...s, page, total, marks: s?.marks || [], pos: Math.min(1, pos), via: b.id, read: Date.now(), from: began, done: !!s?.done || pos >= .9995, ...(pos >= .9995 && !s?.done ? { end: Date.now() } : {}) }); const news = ledger.mail(id).filter(m => m.at <= pos && m.at > was); if (news.length) reader_.say(t("Тебе записка") + (news[0].from ? " " + t("от") + " " + news[0].from : ""), t("Открыть"), () => { location.hash = id; });
}
async function wipe(id, b, ours) { // удалить карту совсем. Книга, место в ней и пометки в тексте не трогаем
  const s = store.get(id), at = id + "/", mine = k => k.startsWith(at), only = o => Object.fromEntries(Object.entries(o || {}).filter(([k]) => mine(k))), rest = o => Object.fromEntries(Object.entries(o || {}).filter(([k]) => !mine(k))), w = store.get("wall"), mail = store.get("mail")?.list || [], sent = mail.filter(m => m.b === id), name = [...catalog, ...base].find(c => c.id === id)?.title || "", old = [];
  const { books, back } = await stock.wipe(id, b, ours, x => studio.cease(x)); for (const x of books.map(lib.find).filter(Boolean)) { old.push([x.id, { home: x.home, done: x.done, finished: x.finished }]); if (x.home || s?.done && !x.done) await lib.update(x.id, () => ({ ...(x.home ? { home: "" } : {}), ...(s?.done && !x.done ? { done: true, finished: s.end || Date.now() } : {}) })); } // «Прочитана» могла стоять только на карте
  store.drop(id); if (w) store.set("wall", { ...w, order: (w.order || []).filter(k => !mine(k)), why: rest(w.why), notes: rest(w.notes) }); if (sent.length) store.set("mail", { list: mail.filter(m => m.b !== id) }); loaded.delete(id); leads.delete(id); stale = true; lift(); if ($("card").open) $("card").close();
  const again = async () => { await back(); for (const [x, o] of old) await lib.update(x, () => o); if (s) store.set(id, s); if (w) { const n = store.get("wall") || {}; store.set("wall", { ...n, order: [...new Set([...(w.order || []), ...(n.order || [])])], why: { ...only(w.why), ...n.why }, notes: { ...only(w.notes), ...n.notes } }); } if (sent.length) store.set("mail", { list: [...mail, ...(store.get("mail")?.list || []).filter(m => !mail.some(x => x.id === m.id))] }); stale = true; lift(); redraw(); if (reading) cast.begin(); };
  const said = t("Карта «{name}» удалена", { name }); if (reading) { await cast.begin(); reader_.say(said, t("Вернуть"), again); } else { if (location.hash.slice(1) === id) location.hash = ""; redraw(); undo(said, again); }
}
async function unhide(id) { for (const x of await stock.unhide(id)) { const b = lib.find(x); if (b && !stock.linkOf(x)) { if (b.id === "home-" + id) await lib.update(x, () => ({ home: id })); await stock.tie(b, id).catch(e => console.error(e)); await tied(b); } } lift(); redraw(); }
const peek_ = (id, pos, f) => { const was = [book, looks, held]; [book, looks] = loaded.get(id); held = pos; useKinds(book.kinds); try { return f(); } finally { [book, looks, held] = was; useKinds(book?.kinds); } };
const facesOf = (ids, pos) => `<div class="rel">${ids.map(person).filter(p => p && p.names[0].at <= pos).map(p => row(p, pos, last(p.names, pos).role)).join("")}</div>`;
const theatre = { // то, что чтению нужно от карты
  load: chartOf, start: standing, follow, pick: b => ledger.pick(b), wipe: (b, id) => ledger.farewell(id, b), can: b => canMake(b), grow: b => studio.start(b), go: (id, who) => { guest = { id, who: who || "", hub: !!who }; location.hash = id; }, faces: (id, ids, pos) => peek_(id, pos, () => facesOf(ids, pos)),
  hero: (id, who, pos) => peek_(id, pos, () => { const p = person(who), n = last(p.names, pos); return `<div class="herocard" data-book="${esc(id)}"><div class="hero" style="--c:${tint(p)}">${pic(p, pos)}<div><h2>${esc(n.name)}</h2><p>${esc(n.role)}</p></div></div><div class="in">${dossier(p, pos)}<button class="ghost" data-goto="${esc(who)}">${t("Кто ему кто на карте").replace("ему", p.female ? $t("ей") : $t("ему"))}</button></div></div>`; }),
  story: (id, pos, ids) => peek_(id, pos, () => { const sc = sceneAt(pos), ev = book.events.filter(e => e.at <= pos).slice(-6), q = book.questions.filter(x => x.at <= pos && x.to > pos).slice(-3), l = ids.length ? ids : present(sc, pos).slice(0, 6).map(p => p.id); return `<div class="herocard" data-book="${esc(id)}"><div class="in"><h2>${t("Что было")}</h2>${sc.at <= pos ? `<p><b>${esc(sc.place)}.</b> ${esc(sc.text)}</p>` : ""}${ev.length ? `<ul class="log">${ev.map(e => `<li>${esc(e.text)}</li>`).join("")}</ul>` : `<p class="dim">${t("Книга только началась.")}</p>`}${l.length ? `<h3>${ids.length ? t("На этой странице") : t("Кто рядом")}</h3>${facesOf(l, pos)}` : ""}${q.length ? `<h3>${t("Пока непонятно")}</h3><ul class="ask">${q.map(x => `<li>${esc(x.text)}</li>`).join("")}</ul>` : ""}</div></div>`; }),
};
cast.meet(theatre); stock.setup({ shelf: () => catalog, load: fetchBook });
ledger.setup({ card: $("card"), store, catalog: () => catalog, native: () => base, books: () => lib.mine.list, standing, redraw, lift, tied, wipe, unhide, art: c => backdrop(c.cover, "bg", c.fit || "YMax"), can: b => canMake(b), begun: b => studio.begun(b), isAnswer: s => studio.isAnswer(s), waits: () => lib.find(studio.waiting()), answer: (b, s) => studio.accept(b, s), more: (b, now) => canMake(b) ? `<button data-mind>${now?.by === "ai" ? t("Дополнить карту") : t("Создать свою карту")}</button>` : "", act: (e, b) => { const w = e.target.closest("[data-way]")?.dataset.way; if (w) studio.start(b, w); else if (e.target.closest("[data-mind]")) studio.start(b); }, changed: () => { redraw(); if (reading) cast.begin(); },
  stats: async id => { const B = await chartOf(id); return peek_(id, standing(id), () => { const pos = place(), s = store.get(id), top = [...new Set([...(s.fav || []), ...known(pos).map(p => [p.id, pairs(pos).filter(t => t.a === p.id || t.b === p.id).length]).sort((a, b) => b[1] - a[1]).map(x => x[0])])].map(person).filter(p => p && p.names[0].at <= pos).slice(0, 6), g = Object.values(s.guess || {}).filter(x => x.ok != null); return { people: known(pos).length, ties: pairs(pos).length, events: B[0].events.filter(e => e.at <= pos).length, guessed: g.length ? g.filter(x => x.ok).length : null, faces: top.map(p => ({ name: shortOf(p, pos).replaceAll("\u00ad", ""), tint: tint(p), svg: pic(p, pos) })) }; }); } });
studio.setup({ card: $("card"), pick: b => ledger.pick(b, true), report: (r, b) => ledger.report(r, b), renew: (r, b) => ledger.renew(r, b), has: id => stock.charts.has(id), say: (text, open) => undo(text, open, t("Открыть")) });
const recap = async b => { const l = stock.linkOf(b.id); if (!l) return ""; const [m] = await chartOf(l.chart), pos = standing(l.chart); return m.events.filter(e => e.at <= pos).slice(-40).map(e => "- " + e.text).join("\n"); }; // события карты, до которых читатель уже дошёл
$("mybooks").addEventListener("click", e => { const m = e.target.closest("[data-more]"); if (m) bookCard(lib.find(m.dataset.more)); });
$("shelf").addEventListener("click", e => { const m = e.target.closest("[data-more]"); if (m) bookCard(lib.find(m.dataset.more)); else if (e.target.closest("[data-mapmenu]")) mapCard(e.target.closest("[data-mapmenu]").dataset.mapmenu); else if (e.target.closest("#locker")) { if (lock.has()) lock.pad(t("Код от полки"), lock.check, { free: true, foot: `<button class="plainbtn" data-no>${t("Отмена")}</button>` }).then(ok => { if (ok) { lock.drop(); care(); } }); else lock.setup().then(care); } else if (e.target.closest("#copy")) copyCard(); else if (e.target.closest("#tongues")) tongueCard(); else if (e.target.closest("#putaway")) ledger.putAway(); else if (e.target.closest("#about")) aboutCard(); });
function wireTags(c, b) { const box = c.querySelector(".tagl"); box.onchange = async x => { if (x.target.dataset.tag) { await shelves.tag(b, x.target.dataset.tag, x.target.checked); redraw(); } }; box.querySelector("form").onsubmit = async x => { x.preventDefault(); await shelves.newTag(b, x.target[0].value); redraw(); c.innerHTML = shelves.tagCard(b); wireTags(c, b); }; }
async function own_(e) { // действия на карточке своей книги; true: нажатие обработано
  const c = $("card"), box = e.target.closest("[data-id]"), act = e.target.closest("[data-do]")?.dataset.do; if (e.target.closest("[data-read]")) { c.close(); return false; } if (e.target.closest("[data-toscreen]")) { c.close(); phone.install(c, store.all, reader()); return true; }
  if (e.target.closest("[data-makemap]") && box) { studio.start(lib.find(box.dataset.id)); return true; }
  const wp = e.target.closest("[data-wipe]"); if (wp) { ledger.farewell(wp.dataset.wipe, box && lib.find(box.dataset.id)); return true; }
  const en = e.target.closest("[data-ended]"); if (en) { await chartOf(en.dataset.ended).catch(() => 0); ending(en.dataset.ended); return true; } const un = e.target.closest("[data-unread]"); if (un) { await unread(un.dataset.unread); redraw(); mapCard(un.dataset.unread); return true; }
  const rm = e.target.closest("[data-readmap]"); if (rm) { readHere(rm.dataset.readmap); return true; }
  const cp = e.target.closest("[data-copy]"); if (cp) { const s = $("copysay"); s.textContent = t("Собираю копию…"); try { const { make } = await import("./read/backup.js"), f = await make(cp.dataset.copy === "1", x => s.textContent = t("Собираю копию…") + " " + Math.round(x * 100) + "%"); s.innerHTML = `<button class="go">${t("Отдать файл")}</button>`; s.firstChild.onclick = async () => { if (await lib.hand(f)) { s.textContent = t("Готово."); care(); } }; } catch (x) { s.textContent = sayError(x); } return true; }
  if (!box || !(act || e.target.closest("[data-mapof]"))) return false; const b = lib.find(box.dataset.id); if (!b) return false; if (!act) { ledger.pick(b); return true; }
  if (act === "edit") { c.innerHTML = lib.edit(b); c.querySelector("form").onsubmit = async x => { x.preventDefault(); await lib.saveEdit(x.target); c.close(); redraw(); }; } else if (act === "done" || act === "undone") { const id = stock.linkOf(b.id)?.chart; if (act === "done") { if (id) await chartOf(id).catch(() => 0); ending(id, b); return true; } await unread(id, b); await bookCard(b); redraw(); } else if (act === "tags") { c.innerHTML = shelves.tagCard(b); wireTags(c, b); } else if (act === "hide" || act === "unhide") { await lib.update(b.id, () => ({ hidden: act === "hide" })); c.close(); redraw(); if (act === "hide") undo(t("«{name}» скрыта. Она в «Моих книгах», раздел «Скрытые»", { name: b.title }), async () => { await lib.update(b.id, () => ({ hidden: false })); redraw(); }); } else if (act === "save") { try { await lib.hand(await lib.original(b)); } catch (x) { console.error(x); } } else if (act === "gone") { await lib.away(b.id); c.close(); redraw(); undo(t("«{name}» убрана с полки", { name: b.title }), async () => { await lib.back(b.id); redraw(); }); } return true;
}
async function inbox() { // файлы, которые прислали кнопкой «Поделиться» или открыли двойным щелчком
  try { const c = await caches.open("inbox"), files = [], keys = await c.keys(); for (const k of keys) { const r = await c.match(k); files.push(new File([await r.blob()], decodeURIComponent(r.headers.get("x-name") || "book"))); } if (files.length) { await bring(files); for (const k of keys) await c.delete(k); } } catch { /* нечего забирать */ }
}
if (here) window.launchQueue?.setConsumer(async q => { const f = await Promise.all(q.files.map(h => h.getFile())); if (f.length) bring(f); });
function undo(text, f, word = t("Вернуть")) { let u = $("shelfundo"); if (!u) { u = document.createElement("div"); u.id = "shelfundo"; u.setAttribute("role", "status"); document.body.append(u); } u.innerHTML = `<span>${esc(text)}</span><button>${word}</button>`; u.hidden = false; clearTimeout(undo.t); undo.t = setTimeout(() => u.hidden = true, 9000); u.querySelector("button").onclick = () => { u.hidden = true; f(); }; }
let replied = false; function reply() { // ушёл в чат с файлом, а полка тем временем закрылась: напомнить, куда нести ответ. Один раз за открытие
  if (replied || !here) return; replied = true; const b = lib.find(studio.waiting()); if (b) undo(t("Чат ответил про «{name}»?", { name: b.title }), () => studio.answer(b), t("Отдать ответ"));
}
let stale = false; // карту удалили или вернули: открытую раньше страницу собрать заново
let screen_ = null; // что сейчас открыто: чтение или проигрыватель
async function route() {
  let id = location.hash.slice(1); try { id = decodeURIComponent(id); } catch { /* оставляем как есть */ }
  if (reading && !id.startsWith("chitat=")) { reading = false; $("read").hidden = true; await screen_?.close(); }
  $("gift").hidden = $("hall").hidden = $("mybooks").hidden = $("stats").hidden = true; hall.leave(); metro.leave(); $("metro").hidden = true;
  if (id.startsWith("dlya=") && id.length > 5) { if ($("card").open) $("card").close(); return unwrap(id.slice(5).replaceAll("+", " ").trim().slice(0, 30)); }
  if (id.startsWith("moi=")) { // полку открыли с иконки, в адресе приехали страницы
    if ($("card").open) return; const l = phone.luggage(id.slice(4), store.all);
    if (l) { store.all = l.shelf; try { localStorage.setItem("shelf", JSON.stringify(l.shelf)); if (l.name && !reader()) localStorage.setItem("reader", l.name); } catch { /* останутся до закрытия */ } }
    history.replaceState(null, "", "#"); id = "";
  }
  const b = catalog.find(x => x.id === id) || base.find(x => x.id === id);
  if ($("card").open) $("card").close(); if (id.startsWith("zapiska=")) { history.replaceState(null, "", "#"); const code = id.slice(8); id = ""; await route(); return ledger.receive(code); }
  if ("#" + id === hall.HASH) { $("wait").hidden = $("shelf").hidden = $("book").hidden = true; $("hall").hidden = false; scrollTo(0, 0); return hall.show(); }
  if (id.startsWith("chitat=")) { const b = lib.find(id.slice(7)); if (!b) { history.replaceState(null, "", "#"); id = ""; } else { $("wait").hidden = $("shelf").hidden = $("book").hidden = true; $("read").hidden = false; reading = true; scrollTo(0, 0); reader_.wire($("read")); if (!wiredUp) { wiredUp = true; extras(bookCard); cast.wire(); if (!window.claude) sofar.wire({ charted: recap, keyForm: studio.keyForm, back: () => { $("card").close(); sofar.panel(); } }); } const who = b.kind === "audio" ? await import("./read/listen.js") : reader_; if (screen_ && screen_ !== who) await screen_.close(); screen_ = who; return who.open(b.id, $("read")); } }
  if ("#" + id === shelves.HASH) { $("wait").hidden = $("shelf").hidden = $("book").hidden = true; $("mybooks").hidden = false; scrollTo(0, 0); return shelves.show($("mybooks")); }
  if ("#" + id === stats.HASH) { $("wait").hidden = $("shelf").hidden = $("book").hidden = true; $("stats").hidden = false; scrollTo(0, 0); return stats.show($("stats")); }
  if (id === "dobavit") { history.replaceState(null, "", "#"); id = ""; }
  if (/^metro(=|$)/.test(id)) { $("wait").hidden = $("shelf").hidden = $("book").hidden = true; $("metro").hidden = false; return metro.show(id.slice(6)); }
  if (!b) { $("wait").hidden = true; $("book").hidden = true; $("shelf").hidden = false; delete $("card").dataset.book; drawShelf(); reply(); return; }
  if (book?.id !== id || stale) { stale = false;
    $("shelf").hidden = true; $("wait").hidden = false; $("wait").textContent = $t("Открываю книгу…");
    try { [book, looks] = await fetchBook(id); } catch { book = null; $("wait").textContent = $t("Книга не загрузилась. Проверь интернет и обнови страницу."); return; }
    text = null; tab = "now"; sel = []; focus = null; web = full = false; kind = null; spots = null; cams = {}; steps = []; step = -1; back = null; twin = null; useKinds(book.kinds); own()?.fresh();
  }
  $("book").dataset.book = $("card").dataset.book = id; for (const x of [$("book"), $("card")]) x.classList.toggle("mychart", !!b.mine);
  $("wait").hidden = true; $("shelf").hidden = true; $("book").hidden = false; $("title").textContent = book.short; $("msg").textContent = ""; let was = null; try { was = JSON.parse(sessionStorage.getItem("place")); sessionStorage.removeItem("place"); } catch { /* места нет */ }
  if (was?.id === id && Date.now() - was.at < 6e4 && views[was.tab]) ({ tab, web, kind, focus } = was); else was = null;
  const who = guest?.id === id ? guest.who : null, hub = guest?.hub; if (guest?.id === id && !who) tab = "now"; guest = null; if (who && !hub) { tab = "people"; was = null; }
  draw(true); if (who && hub) return showHub(who); if (who) return openCard(who); if (was) scrollTo(0, was.y); motion.settled().then(maybeRecall);
}

/* ---------- События ---------- */
$("pageform").addEventListener("submit", e => { e.preventDefault(); document.activeElement?.blur?.(); submit(); });
for (const id of ["page", "total"]) {
  $(id).addEventListener("focus", e => { motion.still($("page")); e.target.select(); $("show").hidden = false; $("minus").hidden = $("plus").hidden = true; });
  $(id).addEventListener("blur", () => setTimeout(() => { const s = cur(); if (s && !$("page").matches(":focus") && !$("total").matches(":focus") && num("page") === s.page && num("total") === s.total) fillForm(); }, 150));
}
$("minus").onclick = () => { const s = cur(); if (s.page > 1) move(s.page - 1, s.total); };
$("plus").onclick = () => { const s = cur(); if (s.page < s.total) move(s.page + 1, s.total); };
$("tabs").addEventListener("click", e => { const t = e.target.closest("[data-tab]"); if (t) { tab = t.dataset.tab; full = false; draw(true); } });
const open = pics => { const s = cur(); store.set(book.id, { ...s, got: [...new Set([...(s.got || []), ...pics])] }); };
$("view").addEventListener("click", e => {
  const near = s => e.target.closest(s), w = near("[data-who]"), box = near("[data-find].shut"), stage = near(".stage");
  if (stage && !w && own()?.blot) return calm.matches ? null : own().blot(stage, e);
  if (near("[data-mark]")) { // отметка читателя: знак и ключ. Второе нажатие снимает её, другой знак заменяет
    const m = near("[data-mark]").dataset.mark, s = cur(), was = s.got || [], y = scrollY; store.set(book.id, { ...s, got: [...was.filter(x => x.slice(1) !== m.slice(1)), ...(was.includes(m) ? [] : [m])] });
    draw(); [...document.querySelectorAll("[data-mark]")].find(b => b.dataset.mark === m)?.focus({ preventScroll: true }); return scrollTo(0, y);
  }
  if (own()?.click?.(e)) { const y = scrollY; draw(); return scrollTo(0, y); }
  if (stage && !w && book.air && !calm.matches && outside(stage.querySelector(".air")?.dataset.air)) { const r = stage.getBoundingClientRect(); for (let i = 0; i < 5; i++) butterfly(stage.querySelector(".air") || stage, (e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100, true); return; }
  if (box) { open([box.dataset.find]); const y = scrollY; draw(); scrollTo(0, y); return; }
  if (near("#openall")) { open(book.finds.filter(f => f.at <= place()).map(f => f.pic)); return draw(); }
  if (near("[data-go]")) { tab = near("[data-go]").dataset.go; return draw(true); }
  if (near("[data-turn]")) return turnTo(+near("[data-turn]").dataset.turn);
  if (near("[data-web]")) { web = near("[data-web]").dataset.web === "1"; return draw(true); }
  const cam = near("[data-cam]")?.dataset.cam, sort = near("[data-kind]")?.dataset.kind, hub = near("[data-hub]")?.dataset.hub;
  if (cam === "plus") return map.zoom(1.45); if (cam === "minus") return map.zoom(1 / 1.45); if (cam === "fit") return map.whole();
  if (cam === "full") { full = !full; return draw(true); }
  if (sort != null) { kind = sort || null; if (kind) full = false; return draw(true); }
  if (near("[data-pair]")) { const [a, b] = near("[data-pair]").dataset.pair.split(","); wish = b; return showHub(a); }
  if (hub) return showHub(hub);
  if (near("#whose")) return chooser();
  if (near("#unsel")) return map.tap(null);
  if (near("#recall")) return recall(); if (near("[data-guess]")) { const k = near("[data-guess]").dataset.guess; return ledger.guess(book.id, k, book.questions.find(q => q.at.toFixed(6) === k)?.text); } if (near("[data-right]")) return ledger.right(book.id, near("[data-right]").dataset.right); if (near("[data-burn]")) return ledger.burn(near("[data-burn]").dataset.burn); if (near("[data-readhere]")) return readHere(book.id);
  const deed = near("[data-chart]")?.dataset.chart; if (deed === "sum") return ledger.picture(book.id); if (deed === "write") return ledger.write(book.id); if (deed === "paste") return ledger.paste(); if (deed === "give") return ledger.give(book.id); if (deed === "drop") return ledger.farewell(book.id); if (deed === "unhide") return unhide(book.id);
  if (near("#jump")) return seek(true);
  if (w) openCard(w.dataset.who);
  else if (e.target.id === "seek") seek();
  else if (e.target.id === "fin") finished_(book.id);
});
$("view").addEventListener("keydown", e => {
  if (e.target.id === "phrase" && e.key === "Enter") seek();
});
$("view").addEventListener("toggle", e => { if (e.target.id === "fit" && e.target.open && !book.search) peek(); if (e.target.dataset?.twin) { if (e.target.open) twin = e.target.dataset.twin; else if (twin === e.target.dataset.twin) twin = null; } }, true);
$("view").addEventListener("input", e => {
  if (e.target.id !== "who") return;
  const q = plain(e.target.value); let n = 0;
  for (const c of document.querySelectorAll(".pc")) { c.hidden = !!q && !c.dataset.find.includes(q); n += !c.hidden; }
  for (const g of document.querySelectorAll(".group")) g.hidden = !g.querySelector(".pc:not([hidden])");
  $("nobody").hidden = n > 0;
});
$("card").addEventListener("click", e => {
  if (e.target.closest("[data-do],[data-goal],[data-copy],[data-read],[data-toscreen],[data-mapof],[data-makemap],[data-readmap],[data-wipe],[data-ended],[data-unread]")) return own_(e);
  const f = e.target.closest("[data-fav]");
  if (f) { const id = f.dataset.fav, on = hall.toggle(`${book.id}/${id}`); f.setAttribute("aria-pressed", on); f.innerHTML = `${heart(on)}<span>${on ? $t("В любимых") : $t("В любимые")}</span>`; f.nextElementSibling.hidden = $("card").querySelector(".mine").hidden = !on; if (tab === "people") { const y = scrollY; draw(); scrollTo(0, y); } return; }
  const h = e.target.closest("[data-hub]"); if (h) return showHub(h.dataset.hub);
  const w = e.target.closest("[data-who]"); if (w) openCard(w.dataset.who); else if (e.target === $("card") ? !motion.fresh() : e.target.closest(".x, [data-shut]")) $("card").close(); });
motion.pull($("card"));
$("rows").addEventListener("click", e => { const v = e.target.closest(".vol"); if (v && !v.dataset.own && !e.metaKey && !e.ctrlKey && !e.shiftKey) motion.openBook(v); });
addEventListener("hashchange", route);
document.addEventListener("visibilitychange", () => { if (!document.hidden && book && !$("book").hidden) maybeRecall(); });
const keep = () => { $("keep").innerHTML = phone.strip(); };
$("keep").addEventListener("click", e => { if (e.target.closest("#install")) phone.install($("card"), store.all, reader()); if (e.target.closest("#renew")) phone.renew(); });
const leaving = () => { try { sessionStorage.setItem("place", JSON.stringify({ id: $("book").hidden ? "" : book.id, tab, web, kind, focus, y: scrollY, at: Date.now() })); } catch { /* откроется с начала книги */ } }; // полка обновляется: вернёмся туда же
let wide = innerWidth < 640, across = innerWidth; addEventListener("resize", () => { if (across !== innerWidth) { across = innerWidth; if ($("map")?.centre && !$("book").hidden) { back = steps[step]?.path; draw(); } } if (wide !== innerWidth < 640) { wide = !wide; if (!$("shelf").hidden) drawShelf(); } });

if (location.search.startsWith("?v=")) history.replaceState(null, "", location.pathname + location.hash);
const localize = root => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) l.push(w.currentNode); for (const n of l) { const s = n.data.trim(); if (s) n.data = n.data.replace(s, t(s)); } for (const e of root.querySelectorAll("[aria-label],[placeholder],[title]")) for (const a of ["aria-label", "placeholder", "title"]) if (e.hasAttribute(a)) e.setAttribute(a, t(e.getAttribute(a))); };
if (tongue !== "ru") { localize(document.body); document.title = t(document.title); }
try { base = catalog = (await load("books/index.json")).map(b => ({ ...b, title: t(b.title), author: t(b.author), raw: { title: b.title, author: b.author } })); store.boot(); if (here) { lock.ask(); lock.watch(); } if (here) await Promise.race([Promise.all([lib.load(), stock.load()]).then(lift), new Promise(r => setTimeout(r, 2500))]); await route(); keep(); if (here) { lib.sweep(); inbox(); if (!lib.mine.ready) stock.ready.then(lift).then(() => lib.load()).then(() => { if (!$("shelf").hidden) drawShelf(); }); } phone.boot(keep, leaving); } catch (e) { $("wait").textContent = $t("Полка не загрузилась. Проверь интернет и обнови страницу."); console.error(e); }
