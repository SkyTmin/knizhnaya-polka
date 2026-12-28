// Карта внутри чтения: имена героев в тексте нажимаются, а рядом всегда есть «Что было». Ничего дальше прочитанного.
import * as reader from "./reader.js";
import * as marks from "./marks.js";
import * as picked from "./picked.js";
import { menu } from "./extras.js";
import * as stock from "../chart/stock.js";
import * as names from "../chart/names.js";
import { readable, whole } from "../chart/whole.js";
import * as vault from "./vault.js";
import { update } from "./library.js";
import { t, tongue } from "../say.js";
import { HL } from "./ink.js";
const I = { cast: '<circle cx="9" cy="8" r="3.200"/><path d="M3.500 19c0-4 2.500-6 5.500-6s5.500 2 5.500 6M15.500 5.300a3 3 0 0 1 0 5.600M17 13.500c2.300.700 3.700 2.600 3.700 5.500"/>', web: '<circle cx="6" cy="6" r="2.500"/><circle cx="18" cy="8" r="2.500"/><circle cx="10" cy="18" r="2.500"/><path d="M8.400 6.500l7.200 1M7 8.300l2.200 7.300M16.500 10l-4.800 6"/>' };
let app = null, ix = null, skip = new Set(), chart = null, link = null, book = null, live = [], later = 0, began = -1; // chart: карта открытой книги
export const wants = () => localStorage.getItem("names") !== "0";
/* ---------- Где читатель на карте ---------- */
const own = at => { const { b, textMode } = reader.now(); return b.kind === "text" || textMode ? at : b.text?.pageAt?.[at] || 0; }; // место на экране → знак в тексте
export function placeOf(at) { // докуда можно рассказывать, если читатель смотрит на это слово
  const { b } = reader.now(), far = stock.farOf(b); return b.away || at == null ? Math.max(0, far) : Math.max(far, stock.placeIn(b, own(at)), 0);
}
export function follow() { const { b } = reader.now(); if (b && link) app.follow(b, link.chart, stock.farOf(b), began); }
/* ---------- Подключение ---------- */
export const meet = o => { app = o; };
export function wire() { // app: o: { load(id) → карта, hero(id, герой, pos) → html, story(id, pos, герои) → html, follow, go(id, герой), pick(b), entry(id), start(id) }
  const P = reader.plug; P.open.push(begin); P.close.push(() => { follow(); clear(); }); P.drawn.push(() => { clearTimeout(later); later = setTimeout(paint, 60); }); P.move.push(p => { if (p.first) return; clearTimeout(follow.t); follow.t = setTimeout(() => { follow(); const b = reader.now().b; if (link) edge(b); else if (b) invite(b); }, 900); if (link) requestAnimationFrame(paint); }); (P.done ||= []).push(() => follow());
  P.tap.push((x, y, e) => { if (!link || !wants()) return false; const h = named(e.clientX, e.clientY, reader.now().eng.look?.flow !== "scroll" && (x < .2 || x > .8) ? 3 : 12); if (!h) return false; who(h, h.a); return true; }); // у краёв экран листает страницу, но если палец попал прямо в имя, главнее имя
  picked.actions.push({ id: "who", icon: I.cast, name: () => t("Кто это"), show: s => !!link && !!hitsIn(s).length, run: s => { const h = hitsIn(s)[0]; who(h, s.a); } });
  menu.push({ icon: I.cast, name: t("Карта книги"), show: () => readable(reader.now().b), run: panel });
}
export async function begin() { // книга открылась: есть ли у неё карта
  clear(); const { b, root } = reader.now(); if (!b || !readable(b)) return; const id = b.id; await stock.ready; if (reader.now().b?.id !== id) return; link = stock.linkOf(id);
  if (!link && b.tried !== stock.signature()) { await new Promise(r => setTimeout(r, 700)); if (reader.now().b?.id !== id) return; const c = await stock.match(b); if (reader.now().b?.id !== id) return; b.tried = stock.signature(); vault.change("books", id, x => x && { ...x, tried: b.tried }).catch(() => {}); if (c) { link = stock.linkOf(id); await joined(b); reader.say(t("К этой книге есть карта: имена героев можно нажимать"), t("Открыть"), panel); } }
  if (!link) return void (bare = id); try { [chart] = await app.load(link.chart); } catch { link = null; return; } if (reader.now().b?.id !== id) return clear(); book = b; began = app.start(link.chart); ix = names.index(chart.raw ? chart.raw.people.map((p, i) => ({ ...p, names: [...p.names, ...chart.people[i].names] })) : chart.people); // книга может быть и на языке карты, и на языке читателя
  if (!link.common || (link.tongue || "ru") !== tongue) { const w = await whole(b); if (reader.now().b?.id !== id) return clear(); link.common = names.common(w.text, ix); link.tongue = tongue; vault.put("maps", link).catch(() => {}); } skip = new Set(link.common);
  if (!edge(b)) ahead(b); let q = root.querySelector("#castkey"); if (!q) { q = document.createElement("button"); q.id = "castkey"; q.className = "ic"; q.innerHTML = reader.svg(I.cast); q.setAttribute("aria-label", t("Карта книги")); q.onclick = panel; root.querySelector(".tools").prepend(q); } paint(); follow();
}
export async function joined(b) { // только что связали: если карту читатель уже прошёл дальше, книга откроется там же
  const l = stock.linkOf(b.id), pos = app.start(l.chart), far = stock.farOf(b); if (b.kind !== "text" || pos <= far + .002 || pos >= 1) return; const at = stock.placeAt(b, pos); if (at <= (b.far || 0)) return; const start = (b.at || 0) < 500; if (reader.now().b?.id === b.id) { b.far = at; if (start) { b.away = false; await reader.jump(at, { quiet: true }); } } else await update(b.id, () => ({ far: at, ...(start ? { at, away: false } : {}) }));
}
let bare = ""; // книга, к которой карту искали и не нашли
function invite(b) { // герои уже пошли, а карты нет: предлагаем один раз на книгу
  if (bare !== b.id || stock.off.has(b.id) || b.invited || b.done || (b.far || 0) / b.chars < .02 || !app.can(b) || document.querySelector("#teach:not([hidden])")) return; b.invited = true; vault.change("books", b.id, x => x && { ...x, invited: true }).catch(() => {}); reader.say(t("Легко запутаться, кто есть кто? К этой книге можно создать карту героев."), t("Как это"), () => app.pick(b));
}
async function ahead(b) { // на карте отмечено дальше, чем здесь: читал в другой читалке. Сами не прыгаем, спрашиваем один раз про это место
  const far = stock.farOf(b); if (b.kind !== "text" || began <= far + .004 || began >= 1 || link.ahead === began) return; const at = stock.placeAt(b, began), l = link; l.ahead = began; vault.put("maps", l).catch(() => {}); reader.say(t("На карте отмечено {n}% книги. Перейти туда?", { n: Math.round(began * 100) }), t("Перейти"), async () => { b.far = Math.max(b.far || 0, at); b.away = false; await reader.jump(at, { quiet: true }); });
}
function edge(b) { // карта сделана не до конца книги: один раз говорим об этом, когда читатель сам дошёл до края
  const upto = stock.charts.get(link.chart)?.upto; if (!(upto > 0 && upto < 1) || link.edge === upto || stock.farOf(b) < upto - .004) return; link.edge = upto; vault.put("maps", link).catch(() => {}); reader.say(t("Карта кончается здесь: дальше чат не дочитал."), t("Продлить"), () => app.grow(b)); return true;
}
function clear() { clearTimeout(follow.t); HL.delete("hero"); link = chart = book = ix = null; live = []; reader.now().root?.querySelector("#castkey")?.remove(); }
/* ---------- Имена на странице ---------- */
function paint() {
  const { eng, b } = reader.now(); if (!eng?.live || !link || !ix || b !== book || !(b.kind === "text" || reader.now().textMode)) { live = []; return void HL.delete("hero"); } if (!wants()) { live = []; return void HL.delete("hero"); }
  const out = [], rs = []; for (const s of eng.live()) { const p = eng.d.parts[s.n]; s.names ||= [...names.scan(s.bk.textContent.replaceAll("\u00ad", ""), ix, skip)]; for (const h of s.names) { const a = p.start + h.a, pos = placeOf(a), seen = h.hits.filter(x => x.at <= pos), own = seen.filter(x => !x.by), hits = own.length ? own : seen; if (hits.length) out.push({ a, b: p.start + h.b, hits }); } } live = out;
  for (const h of out) { const r = marks.pieces(eng, h.a, h.b)[0]; if (r) rs.push(r); } rs.length ? HL.set("hero", rs) : HL.delete("hero");
}
function named(x, y, d) { const { eng } = reader.now(); let best = null, near = d + 1; for (const h of live) for (const r of marks.pieces(eng, h.a, h.b)) for (const q of r.getClientRects()) { if (!q.width || y < q.top - 6 || y > q.bottom + 6) continue; const k = Math.max(q.left - x, x - q.right, 0); if (k < near) { near = k; best = h; } } return best; } // имя под пальцем: по рамке слова, а не по ближайшей букве
const hitsIn = s => live.filter(h => h.a < s.b && h.b > s.a);
export const onPage = () => { const { pos } = reader.now(), a = pos.start ?? pos.at, e = pos.end ?? a, l = new Set(); for (const h of live) if (h.a >= a && h.a < e && h.hits.length === 1) l.add(h.hits[0].id); return [...l]; };
/* ---------- Карточка и «Что было» ---------- */
function who(h, at) { const pos = placeOf(at); if (h.hits.length === 1) return hero(h.hits[0].id, pos); const d = reader.sheet(`<h2>${t("Кого из них зовут?")}</h2><p class="hint">${t("Так зовут не одного героя. Выбери по описанию.")}</p>${app.faces(link.chart, h.hits.map(x => x.id), pos)}`, "castpane"); listen(d, pos); }
function hero(id, pos) { const d = reader.sheet(app.hero(link.chart, id, pos), "castpane"); listen(d, pos); }
function listen(d, pos) { d.onclick = e => { const w = e.target.closest("[data-visit],[data-who]"), g = e.target.closest("[data-goto]"); if (g) { d.close(); return leave(g.dataset.goto); } if (w) hero((w.dataset.visit || w.dataset.who).split("/").pop(), pos); }; }
function leave(who) { follow(); app.go(link.chart, who); }
export function panel() {
  const { b, pos: p } = reader.now(); if (!link) return app.pick(b); const pos = placeOf(p.start ?? p.at), d = reader.sheet(`${app.story(link.chart, pos, onPage())}<div class="btns"><button class="go" data-goto="">${reader.svg(I.web)}${t("Открыть карту")}</button></div><label class="rflag"><span>${t("Подчёркивать имена героев")}<small>${t("Нажми на имя, и вспомнишь, кто это")}</small></span><input type="checkbox" data-names ${wants() ? "checked" : ""}></label><div class="btns"><button class="plainbtn" data-other>${t("Другая карта")}</button><button class="plainbtn" data-bye>${t("Удалить карту")}</button></div>`, "castpane"); listen(d, pos);
  d.onchange = e => { if ("names" in e.target.dataset) { localStorage.setItem("names", e.target.checked ? "1" : "0"); paint(); } }; d.addEventListener("click", e => { if (e.target.closest("[data-other]")) { d.close(); app.pick(b); } if (e.target.closest("[data-bye]")) { d.close(); app.wipe(b, stock.linkOf(b.id).chart); } });
}
