// Карты читателя и то, какая книга к какой карте привязана. Факты карты никогда не сдвигаются: у пары «книга и карта» есть одна линейка, которая переводит место в файле в место на карте.
import * as vault from "../read/vault.js";
import { compile, pack, parse, isDraft, FORMAT, MAP } from "./format.js";
import { align, toChart, toFile, prints } from "./align.js";
import { whole, inner, readable } from "./whole.js";
import { dress } from "./skin.js";
import { dress as words, tongue, t } from "../say.js";
import { hold } from "./verify.js";
import "./stages.js";
export const charts = new Map(), links = new Map(), off = new Set() /* книги, у которых карту удалили: сама она к ним не вернётся */, hidden = new Map() /* наши карты, убранные с этой полки */; export let ready = Promise.resolve(); let shelf = () => [], fetchJSON = null, mark = 0;
const ENOUGH = .6, num = v => typeof v === "number" && isFinite(v);
export function setup(o) { shelf = o.shelf; fetchJSON = o.load; }
/* ---------- Память ---------- */
export const load = () => ready = fill();
async function fill() { // запись могла приехать из чужой копии, поэтому карту каждый раз читаем строго
  let l = []; try { l = await vault.all("maps"); } catch { return; } charts.clear(); links.clear(); off.clear(); hidden.clear();
  for (const r of l) try { if (r.gone) continue; if (r.id.startsWith("chart:")) keep(compile(r.chart).chart, r); else if (r.id.startsWith("hide:")) hidden.set(r.id.slice(5), r); else if (r.id.startsWith("link:") && r.off) off.add(r.id.slice(5)); else if (r.id.startsWith("link:") && Array.isArray(r.knots) && r.knots.every(k => num(k?.[0]) && num(k?.[1])) && num(r.size) && num(r.length) && num(r.last)) links.set(r.id.slice(5), r); } catch (e) { console.error("карта не прочиталась", e); }
}
const keep = (c, r = {}) => { delete c.map.skin; charts.set(c.id, { ...c, added: r.added || Date.now() }); dress(c.id, c.map); return c; };
export async function add(chart) { const r = { id: "chart:" + chart.id, chart, added: Date.now(), saved: Date.now() }; await vault.put("maps", r); mark++; return keep(chart, r); }
/* ---------- Удалить карту совсем ---------- */
const mapsOf = async (id, b) => { // всё, что держится за карту: она сама, линейки её книг и черновики нейросети
  const all = (await vault.all("maps")).filter(r => !r.gone), books = new Set([...bookOf(id), ...(b ? [b.id] : [])]), work = r => r.id.startsWith("work:") && (r.id0 === id || books.has(r.id.slice(5)) && !(r.id0 && r.id0 !== id && charts.has(r.id0)));
  return { books: [...books], recs: all.filter(r => r.id === "chart:" + id || r.id.startsWith("link:") && books.has(r.id.slice(5)) || work(r)) };
};
export async function wipe(id, b, ours, stop = () => {}) { // ours: карта с общей полки, её прячем только здесь. → { books, back(): вернуть как было }
  stop(new Set([...bookOf(id), ...(b ? [b.id] : [])])); const { books, recs } = await mapsOf(id, b), works = recs.filter(r => r.id.startsWith("work:")); stop(new Set(works.map(r => r.id.slice(5)))); const now = Date.now(), put = r => vault.put("maps", { ...r, saved: Date.now() });
  for (const r of works) await put({ id: r.id, gone: now }); if (ours) await put({ id: "hide:" + id, books }); else await put({ id: "chart:" + id, gone: now }); for (const x of books) await put({ id: "link:" + x, off: true });
  await load(); mark++; return { books, back: async () => { for (const r of recs) await put(r); for (const x of books) if (!recs.some(r => r.id === "link:" + x)) await put({ id: "link:" + x, gone: Date.now() }); if (ours) await put({ id: "hide:" + id, gone: Date.now() }); await load(); mark++; } };
}
export async function unhide(id) { // наша карта снова на полке. → книги, к которым она была подключена
  const r = hidden.get(id); hidden.delete(id); await vault.put("maps", { id: "hide:" + id, gone: Date.now(), saved: Date.now() }); mark++; return Array.isArray(r?.books) ? r.books.filter(x => typeof x === "string") : [];
}
/* ---------- Карта как книга на полке ---------- */
const PAINTS = ["#7a3b2e", "#2f5d62", "#5b4b8a", "#8a5a14", "#1f5a44", "#8a2a4f"];
export const entries = () => [...charts.values()].map(c => ({ id: c.id, title: c.map.title, short: c.map.short, author: c.map.author, year: +(/\d{3,4}/.exec(c.map.year || "")?.[0] || 0), cover: c.cover || c.map.cover || "city", spine: c.spine || c.map.colors?.main || PAINTS[[...c.id].reduce((n, x) => n + x.charCodeAt(0), 0) % PAINTS.length], frame: c.frame || "plain", mine: true, by: c.made?.by, ...(c.upto > 0 && c.upto < 1 ? { upto: c.upto } : {}) }));
const worn = new WeakMap(); export const open = id => { const c = charts.get(id); if (!c) return; if (!worn.has(c)) worn.set(c, c.words?.[tongue] && (c.lang || "ru").slice(0, 2) !== tongue ? words({ ...c.map, lang: c.lang }, c.words[tongue]) : c.map); return [worn.get(c), c.looks]; };
export const linkOf = book => links.get(book), bookOf = chart => [...links].filter(([, l]) => l.chart === chart).sort((a, b) => (b[1].saved || 0) - (a[1].saved || 0)).map(x => x[0]);
/* ---------- Линейка ---------- */
async function source(id) { // чем сверять: у наших старых книг есть сам текст, у остальных только отпечатки
  const c = charts.get(id); if (c) return c.prints && { prints: c.prints }; const [m] = await fetchJSON(id); if (m.search === "hash") return { prints: await (await fetch(`books/${id}/index.json`)).json() }; const r = await fetch(`books/${id}/text.json`); return { text: (await r.json()).join("") };
}
export async function tie(b, id) { // → { ok, score }
  const { text } = await whole(b), src = await source(id); if (!src) return { ok: false, score: 0 }; const L = align(text, src); if (L.score < ENOUGH) return { ok: false, score: L.score }; const r = { id: "link:" + b.id, chart: id, score: L.score, knots: L.knots, size: L.size, length: L.length, last: L.last, saved: Date.now() }; await vault.put("maps", r); links.set(b.id, r); off.delete(b.id); if (hidden.has(id)) await unhide(id); return { ok: true, score: L.score };
}
const plain = s => (s || "").toLowerCase().replaceAll("ё", "е").replace(/[^\p{L}\p{N}]+/gu, " ").trim(), wordsOf = s => plain(s).split(" ").filter(w => w.length > 3), root = w => w.slice(0, Math.max(4, w.length - 2));
const like = (b, c) => { const T = new Set(wordsOf(`${b.title} ${b.author} ${b.series || ""} ${(inner(b)?.toc || []).slice(0, 80).map(x => x.t).join(" ")}`).map(root)), t = wordsOf(c.title), a = wordsOf(c.author); return (t.length ? t.filter(w => T.has(root(w))).length / t.length : 0) + (a.some(w => T.has(root(w))) ? .6 : 0); };
export const signature = () => shelf().length + ":" + mark; // набор карт изменился: книгу стоит примерить заново
export async function match(b) { // сама ли подойдёт какая-нибудь карта: сперва по названию и автору, потом слово в слово
  if (!readable(b) || links.has(b.id) || off.has(b.id)) return null; let best = null; for (const [c] of shelf().map(c => [c, like(b, c)]).filter(x => x[1] >= .6).sort((x, y) => y[1] - x[1]).slice(0, 6)) try { const r = await tie(b, c.id); if (r.ok) { best = c; if (r.score > .97) break; } } catch (e) { console.error(e); }
  return best;
}
export const placeIn = (b, at) => { const L = links.get(b.id); return L ? toChart(L, at) : -1; }, placeAt = (b, pos) => { const L = links.get(b.id); return L ? toFile(L, pos) : 0; };
export const farOf = b => { const L = links.get(b.id); if (!L) return -1; if (b.done) return 1; const far = b.kind === "text" ? b.far || 0 : b.text?.pageAt?.[b.far || 0] || 0; return toChart(L, far); };
/* ---------- Файл ---------- */
export async function draftBook(b) { const w = await whole(b); return { paras: w.paras, size: w.size, prints: prints(w.text) }; }
export async function takeFile(file, b) { // → { chart, bad, draft }; b нужен черновику
  const j = parse(await file.text()), draft = j?.format === FORMAT && isDraft(j); return { ...compile(j, draft && b ? await draftBook(b) : null), draft };
}
function tonesOf(id, m) { // цвета своих видов связей у наших книг лежат в стилях: переносим их в файл
  const e = document.createElement("i"); e.dataset.book = id; e.hidden = true; document.body.append(e); const st = getComputedStyle(e), o = {}; for (const k of Object.keys(m.kinds || {})) { const c = st.getPropertyValue("--" + k).match(/#[0-9a-f]{3,6}\b/gi); if (c) o[k] = c.slice(0, 2); } e.remove(); return o;
}
export async function handOut(id, entry) { // карта файлом, без текста книги
  const c = charts.get(id); let out; if (c) { const { added, ...r } = c; out = r; } else { const [dressed, looks] = await fetchJSON(id), m = dressed.raw || dressed, src = await source(id), rules = await fetch(`books/${id}/rules.json`).then(r => r.ok ? r.json() : {}, () => ({})); out = { format: FORMAT, version: 1, id, title: m.title, author: m.author, year: m.year, lang: "ru", spine: entry.spine, frame: entry.frame, cover: entry.cover, made: { by: "hand", name: t("Книжная полка") }, map: { ...m, tones: tonesOf(id, m) }, looks, ...rules, prints: src.prints || prints(src.text) }; }
  return new File([pack(out)], `${(out.map.short || out.title).replace(/[\\/:*?"<>|]/g, "")}. ${t("Карта")}.json`, { type: "application/json" });
}
export { hold, MAP };
