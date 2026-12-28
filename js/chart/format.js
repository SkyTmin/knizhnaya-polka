// «Карта книги» одним файлом. Внутри только данные: этот список и есть всё, что в карте может быть. Чего в списке нет, при чтении файла пропадает.
// Место в книге пишется двумя способами. В готовой карте это доля книги от 0 до 1. В черновике, который пишет человек или нейросеть, это "номер абзаца|кусочек фразы":
// факт открывается после конца предложения с этой фразой. Черновик в готовую карту превращает compile, для этого нужна сама книга.
import { portrait } from "../portrait.js";
import { t } from "../say.js";
export const FORMAT = "polka-chart", VERSION = 1, MAX = 12e6;
const own = Object.prototype.hasOwnProperty, BAD = id => id in Object.prototype;
/* ---------- Что бывает в карте ---------- */
// S(n) строка, I имя-ключ, C цвет, D рисунок значка, N число, F да/нет, E место «после», B место «с начала», O(…) набор полей, L(…) список, M(…) словарь
const S = n => ({ k: "S", n }), I = { k: "I" }, C = { k: "C" }, D = { k: "D" }, N = { k: "N" }, F = { k: "F" }, E = { k: "E" }, B = { k: "B" }, O = o => ({ k: "O", o }), L = (of, max = 4000) => ({ k: "L", of, max }), M = (of, max = 400) => ({ k: "M", of, max });
const said = n => L(O({ at: E, text: S(n) })), seen = L(O({ id: I, at: E, to: E, text: S(300) })), KIND = { k: "K" };
export const MAP = O({
  id: I, title: S(200), short: S(80), author: S(160), year: S(20), lang: S(12), pages: N, lead: N, tail: N, length: N, colors: O({ main: C, soft: C, accent: C }), cover: I, skin: I, paint: I, air: I, search: I, tone: C, type: I, tabs: O({ now: S(12), people: S(12), tree: S(12), past: S(12), words: S(12) }), faces: S(600), chest: S(60), kinds: M(KIND, 12), tones: M(L(C, 2), 20),
  recall: O({ title: S(80), before: S(80), near: S(80), asks: S(80), ties: O({ title: S(80), kinds: L(I, 12) }) }),
  chapters: L(O({ at: B, part: S(120), name: S(200) })), groups: L(O({ id: I, name: S(80), tint: C }), 40),
  people: L(O({ id: I, group: I, names: L(O({ at: E, name: S(120), short: S(60), role: S(160) }), 60), alias: S(400), look: E, female: F, facts: said(400), want: said(300), mark: said(200), stages: L(O({ at: E, text: I })), moves: L(O({ at: E, group: I })), seen: E, clan: S(60), dead: E }), 600),
  ties: L(O({ a: I, b: I, at: E, type: I, text: S(300), say: L(S(60), 2), to: I })), scenes: L(O({ at: B, bg: I, place: S(120), time: S(120), text: S(400), who: L(O({ id: I, at: E, to: E })) })),
  events: L(O({ at: E, text: S(400), hour: S(20), said: S(120) })), questions: L(O({ at: E, to: E, text: S(300) })), glossary: L(O({ at: E, term: S(120), text: S(500) })),
  tree: O({ names: L(S(60), 20), full: F, raised: L({ k: "R" }, 4), root: I, unions: L(O({ a: I, b: I, at: E, wed: F })), rows: L(L(I), 20), bonds: L(O({ a: I, b: I, at: E, kind: I })), children: L(O({ id: I, a: I, b: { ...I, nil: true }, at: E, adopted: F })), kin: L(O({ id: I, a: I, b: { ...I, nil: true }, at: E })) }),
  finds: L(O({ at: E, pic: I, name: S(80), text: S(300) })), places: L(O({ at: E, bg: I, text: S(200) })), spots: L(O({ at: E, id: I, name: S(120), text: S(300) })), walks: L(O({ day: N, who: L(I), name: S(120), text: S(300), stops: L(O({ at: E, spot: I })) })), stack: L(O({ at: E, n: N, s: N, text: S(200) })),
  ideas: L(O({ at: E, quote: S(300), text: S(600), weigh: F, was: S(200) })), order: L(O({ at: E, who: I, when: S(120), text: S(300) })), things: L(O({ at: E, pic: I, name: S(80), price: S(80), cost: E, notes: said(300) })),
  secrets: L(O({ id: I, at: E, text: S(300), knows: seen, hide: seen, over: O({ at: E, text: S(300) }) })), letters: L(O({ at: E, a: { ...I, nil: true }, b: { ...I, nil: true }, text: S(300) })),
});
export const LOOK = O({ hair: L({ k: "W" }, 3), back: { k: "W" }, w: N, h: N, jaw: N, fat: N, neck: N, my: N, gap: N, browW: N, skin: C, browC: C, eyes: L({ k: "W" }, 3), brow: { k: "W" }, nose: { k: "W" }, mouth: { k: "W" }, beard: L({ k: "W" }, 3), cloth: L({ k: "W" }, 4), extra: L({ k: "W" }, 12) });
export const FILE = O({ format: S(20), version: N, id: I, title: S(200), author: S(160), year: S(20), lang: S(12), spine: C, frame: I, cover: I, fit: I, upto: N, made: O({ by: I, name: S(80), date: S(20) }), prints: O({ step: N, length: N, bags: L({ k: "H" }, 60000) }), quotes: L(L({ k: "Q" }, 2), 20000), ok: L(S(400), 2000), apart: L(S(90), 4000), words: M(M(S(2000), 20000), 12) });
/* ---------- Строгое чтение: лишнее выбрасываем, испорченное называем ---------- */
export function read(v, type, x, path = "") { // x: { bad(путь, что), end(ссылка, путь), begin(…) }
  const no = why => { x.bad(path, why); return undefined; };
  switch (type.k) {
    case "S": case "Q": if (type.k === "Q" && typeof v === "number") return isFinite(v) ? v : no("n"); if (typeof v === "number") v = String(v); if (typeof v !== "string") return no("text"); v = v.replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").replaceAll("<", "‹").replaceAll(">", "›"); return v.length > (type.n || 120) ? v.slice(0, (type.n || 120) - 1).trimEnd() + "…" : v;
    case "I": if ((v == null || v === "") && type.nil) return v ?? null; return typeof v === "string" && /^[a-z_][\w-]{0,39}$/i.test(v) && !BAD(v) ? v : no("id");
    case "C": return typeof v === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v) ? v : no("color");
    case "D": return typeof v === "string" && v.length < 900 && /^M[MLHVCSQTAZ0-9 .,\-e]*$/i.test(v) ? v : no("icon");
    case "W": return typeof v === "string" && /^([a-z][a-z0-9]{0,15}(:#([0-9a-f]{3}|[0-9a-f]{6}))?|#([0-9a-f]{3}|[0-9a-f]{6}))$/i.test(v) && !BAD(v.split(":")[0]) ? v : no("look");
    case "H": return typeof v === "string" && v.length < 6000 && /^[\w-]*$/.test(v) ? v : no("prints");
    case "R": return Array.isArray(v) ? read(v, L(S(60), 4), x, path) : read(v, S(60), x, path);
    case "K": { if (v && !Array.isArray(v) && typeof v === "object") v = [v.name, v.title || v.name, ...(v.icon ? [v.icon] : [])]; if (!Array.isArray(v) || v.length < 2) return no("kind"); const o = [read(v[0], S(24), x, path), read(v[1], S(80), x, path)], d = v[2] && read(v[2], D, x, path); return d ? [...o, d] : o; }
    case "N": v = typeof v === "string" && /^-?\d+(\.\d+)?$/.test(v) ? +v : v; return typeof v === "number" && isFinite(v) && Math.abs(v) < 1e10 ? v : no("n");
    case "F": return !!v && v !== "false";
    case "E": case "B": if (typeof v === "number" && !(x.end && Number.isInteger(v))) { if (v === 9 || (v >= 0 && v <= 1.001)) return v; return no("place"); } if (typeof v === "number") v = String(v); if (typeof v !== "string") return no("place"); return x.end ? (type.k === "B" ? x.begin(v, path) : x.end(v, path)) : no("draft");
    case "L": { if (v == null) return undefined; if (!Array.isArray(v)) return no("list"); if (v.length > type.max) x.bad(path, "many"); const out = []; for (const [i, e] of v.slice(0, type.max).entries()) { const r = read(e, type.of, x, `${path}[${i}]`); if (r !== undefined) out.push(r); } return out; }
    case "M": { if (!v || typeof v !== "object" || Array.isArray(v)) return no("dict"); const out = {}; for (const [k, e] of Object.entries(v).slice(0, type.max)) { if (!/^[a-z_][\w-]{0,39}$/i.test(k) || BAD(k)) { x.bad(path + "." + k.slice(0, 40), "id"); continue; } const r = read(e, type.of, x, path + "." + k); if (r !== undefined) out[k] = r; } return out; }
    case "O": { if (!v || typeof v !== "object" || Array.isArray(v)) return no("object"); const out = {}; for (const k of Object.keys(v)) { if (!own.call(type.o, k)) { x.extra?.(path + "." + k.slice(0, 40)); continue; } if (v[k] === undefined || (v[k] === null && !type.o[k].nil)) continue; const r = read(v[k], type.o[k], x, path ? path + "." + k : k); if (r !== undefined) out[k] = r; } return out; }
  }
}
export function looksOf(v, x) { // внешность: каждое описание пробуем нарисовать. Не рисуется, значит у героя будет тень
  const out = {}; if (!v || typeof v !== "object") return out; for (const [k, e] of Object.entries(v).slice(0, 900)) { if (!/^[a-z_][\w-]{0,39}$/i.test(k) || BAD(k)) continue; const l = read(e, LOOK, { bad() {} }, k); try { const hue = (q, ...c) => l[q]?.[0] && c.forEach((x, i) => l[q][i + 1] ??= x); hue("hair", "#4a2f22"); hue("eyes", "#4b3a2e"); hue("beard", l.hair?.[1] || "#4a2f22"); hue("cloth", "#4a5a78", "#f4e9d2"); const s = portrait(l); if (/undefined|NaN/.test(s)) throw 0; out[k] = l; } catch { x.bad("looks." + k, "look"); } } return out;
}
/* ---------- Черновик → готовая карта ---------- */
const soft = s => s.toLowerCase().replaceAll("ё", "е").replace(/[\u2018\u2019\u02bc]/g, "'").replace(/[«»“”„]/g, '"').replace(/[‐‑–—]/g, "-").replace(/[\u00a0\n\t]/g, " ").replaceAll("…", "."); // длина не меняется
export function finder(paras, size) { // paras: [{ at, text }]; отдаёт { end, begin, quotes }
  const low = [], S = i => low[i] ??= soft(paras[i].text), quotes = new Map(); let whole = null;
  const seek = (p, q) => { const s = soft(q.trim()).replace(/^\.+|\.{2,}$/g, "").trim(); if (!s) return null; for (const d of [0, 1, -1, 2, -2, 3, -3]) { const i = p + d < 0 || p + d >= paras.length ? -1 : S(p + d).indexOf(s); if (i >= 0) return [p + d, i, s.length]; } // модель ошиблась номером: берём, только если такая фраза в книге одна
    whole ??= paras.map((_, i) => S(i)).join("\n"); if (s.length < 12) return null; const i = whole.indexOf(s); if (i < 0 || whole.indexOf(s, i + 1) >= 0) return null; let n = 0, k = 0; while (n + S(k).length < i) n += S(k++).length + 1; return [k, i - n, s.length]; };
  const end = (ref, path, bad) => { if (ref === "never") return 9; const m = /^\s*#?(\d+)\s*(?:\|([^]*))?$/.exec(ref); if (!m || !paras[+m[1]]) { bad(path, "place", ref); return undefined; } const p = +m[1], round = x => Math.round(x / size * 1e6) / 1e6; if (!m[2]?.trim()) return round(paras[p].at + paras[p].text.length); const f = seek(p, m[2]); if (!f) { bad(path, "quote", ref); return undefined; } const [i, a, n] = f, text = paras[i].text, r = /[.!?…]+[»"”)]*(?=\s|$)/g; r.lastIndex = a + n; const e = r.exec(text), v = round(paras[i].at + (e ? e.index + e[0].length : text.length)); quotes.set(v, text.slice(a, a + Math.min(n, 90))); return v; };
  return { quotes, end, begin: (ref, path, bad) => /^\s*#?\d+\s*$/.test(ref) && paras[+ref.replace(/\D/g, "")] ? Math.round(paras[+ref.replace(/\D/g, "")].at / size * 1e6) / 1e6 : end(ref, path, bad) };
}
const NOW = { family: "#ffd97a", house: "#f7b3c6", guests: "#a9d8f2", servants: "#b9e08a", past: "#d5cbe6" }, TINTS = ["#ffd97a", "#a9d8f2", "#f7b3c6", "#b9e08a", "#d5cbe6", "#f6c79a", "#a6dccb", "#e9b8d8", "#cfd8a0", "#b8c6ea"];
const TONES = [["#8a5a00", "#f3c164"], ["#00716f", "#6dd6cd"], ["#7d4f33", "#dcae8c"], ["#5e5e66", "#b9b9c2"], ["#4c6a1e", "#bcd67c"], ["#6a3fb0", "#c4a8ff"], ["#b0322a", "#ff9b8e"], ["#54647a", "#a9bdd6"]]; // краски для своих видов связей: светлая страница, тёмная
const by = l => l.sort((a, b) => a.at - b.at);
function settle(m, bad) { // то, что build_book.py делает с нашими книгами: порядок, сроки не раньше героя, недостающие поля
  const first = {}, ids = new Set(); m.people = (m.people || []).filter(p => { if (!p.id || ids.has(p.id) || !p.names?.length) { bad("people." + (p.id || "?"), "hero"); return false; } ids.add(p.id); by(p.names); first[p.id] = p.names[0].at; return true; }); const G = new Set((m.groups ||= []).map(g => g.id));
  for (const [i, g] of m.groups.entries()) if (!g.tint && !NOW[g.id]) g.tint = TINTS[i % TINTS.length];
  for (const p of m.people) { if (!G.has(p.group)) { bad(`people.${p.id}.group`, "group"); p.group = m.groups[0]?.id || "all"; if (!m.groups.length) { m.groups.push({ id: "all", name: t("Герои"), tint: TINTS[0] }); G.add("all"); } } for (const n of p.names) { n.short ||= n.name; n.role ??= ""; } p.alias ??= ""; p.look ??= first[p.id]; p.female ??= false; by(p.facts ||= []); by(p.want ||= []); for (const k of ["mark", "stages", "moves"]) if (p[k]) by(p[k]).forEach(v => v.at = Math.max(v.at, first[p.id])); if (p.seen != null) p.seen = Math.max(p.seen, first[p.id]); }
  const two = (l, path) => (l || []).filter((x, i) => { if (!ids.has(x.a) || !ids.has(x.b) || x.a === x.b) { bad(`${path}[${i}]`, "pair"); return false; } x.at = Math.max(x.at, first[x.a], first[x.b]); return true; }); m.ties = by(two(m.ties, "ties")); for (const x of m.ties) { x.text ??= ""; if (!x.say?.length) x.say = [x.text.length < 24 ? x.text : ""]; if (x.to && x.to !== x.a && x.to !== x.b) delete x.to; }
  by(m.scenes ||= []); for (const s of m.scenes) { s.place ??= ""; s.time ??= ""; s.text ??= ""; s.who = (s.who || []).filter(w => ids.has(w.id) || (bad("scenes." + w.id, "hero"), false)); } for (const k of ["chapters", "events", "questions"]) by(m[k] ||= []); m.glossary ||= []; for (const q of m.questions) q.to ??= 9; for (const k of ["finds", "places", "ideas", "things", "stack", "letters", "secrets"]) if (m[k]) by(m[k]);
  const mine = Object.keys(m.kinds || {}); if (mine.length) { m.tones ||= {}; mine.forEach((k, i) => { if (!m.tones[k]?.length && !["kin", "love", "friend", "foe", "power"].includes(k)) m.tones[k] = TONES[i % TONES.length]; }); }
  if (m.tree) { const T = m.tree; T.unions = two(T.unions, "tree.unions"); T.bonds = two(T.bonds, "tree.bonds"); T.rows = (T.rows || []).map(r => r.filter(i => ids.has(i))).filter(r => r.length); T.children = (T.children || []).filter(c => ids.has(c.id) && ids.has(c.a)).map(c => ({ ...c, b: ids.has(c.b) ? c.b : null, at: Math.max(c.at, first[c.id]) })); if (!ids.has(T.root) || !T.children.length) { bad("tree", "tree"); delete m.tree; } }
  if (!m.chapters.length) m.chapters = [{ at: 0, part: "", name: m.short || m.title }]; for (const c of m.chapters) c.part ??= ""; if (!m.scenes.length) m.scenes = [{ at: 0, bg: m.cover || "city", place: m.short || m.title, time: "", text: "", who: [] }]; return m;
}
/* ---------- Файл → карта ---------- */
export const idOf = (title, author) => { let h = 2166136261; for (const c of (author + "|" + title).toLowerCase().replaceAll("ё", "е").replace(/[^\p{L}\p{N}|]/gu, "")) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return "k" + h.toString(36); };
export function parse(text) { // ответ нейросети часто приходит с пояснениями вокруг: берём то, что между первой и последней скобкой
  if (text.length > MAX) throw Object.assign(new Error("big"), { code: "big" }); const a = text.indexOf("{"), b = text.lastIndexOf("}"); if (a < 0 || b < a) throw Object.assign(new Error("json"), { code: "json" }); try { return JSON.parse(text.slice(a, b + 1)); } catch { throw Object.assign(new Error("json"), { code: "json" }); }
}
export function patch(text) { // ответ чата оборвался на полуслове или в нём кавычка не там: закрываем скобки и берём всё, что дошло целым
  const a = text.indexOf("{"); if (a < 0) throw Object.assign(new Error("json"), { code: "json" }); let out = "", str = false, open = [], good = null; const next = i => { while (i < text.length && /\s/.test(text[i])) i++; return text[i]; };
  for (let i = a; i < text.length; i++) { const c = text[i]; if (str) { if (c === "\\") { out += c + (text[++i] ?? ""); continue; } if (c === '"') { const n = next(i + 1); if (n === undefined || ",:}]".includes(n)) { str = false; out += c; } else out += '\\"'; } else out += c === "\n" ? "\\n" : c < " " ? " " : c; continue; }
    if (c === '"') { str = true; out += c; } else if (c === "{" || c === "[") { open.push(c === "{" ? "}" : "]"); out += c; } else if (c === "}" || c === "]") { if (open.pop() !== c) break; out += c; good = [out.length, open.toReversed().join("")]; if (!open.length) break; } else if (c === ",") { if (!"}]".includes(next(i + 1) || ",")) out += c; } else out += c; }
  try { return JSON.parse(out.slice(0, good[0]) + good[1]); } catch { throw Object.assign(new Error("json"), { code: "json" }); }
}
export const isDraft = j => { const at = j?.map?.people?.[0]?.names?.[0]?.at ?? j?.map?.chapters?.[0]?.at ?? j?.map?.events?.[0]?.at; return typeof at === "string" || Number.isInteger(at) && at > 1 && at !== 9; };
export function compile(j, book) { // book: { paras, size, prints } нужен только черновику. Отдаёт { chart, bad: [{ path, why, ref }] }
  if (j?.format !== FORMAT || !j.map) throw Object.assign(new Error("format"), { code: "format" }); if (j.version > VERSION) throw Object.assign(new Error("version"), { code: "version" });
  const bad = [], note = (path, why, ref) => bad.push({ path, why, ...(ref ? { ref } : {}) }), draft = isDraft(j); if (draft && !book) throw Object.assign(new Error("needbook"), { code: "needbook" }); const f = draft && finder(book.paras, book.size), x = { bad: note, extra: p => note(p, "extra"), ...(f ? { end: (r, p) => f.end(r, p, note), begin: (r, p) => f.begin(r, p, note) } : {}) };
  const { map, looks, ...head } = j, h = read(head, FILE, x), m = drop(read(map, MAP, x, ""), note); for (const k of ["title", "author", "year"]) { h[k] ??= m[k]; m[k] ??= h[k] || ""; } m.short ||= m.title; h.lang ||= m.lang || "ru"; if (!m.title) throw Object.assign(new Error("title"), { code: "title" }); settle(m, note);
  if (draft) { m.length = book.size; h.prints = book.prints; h.quotes = [...f.quotes].sort((a, b) => a[0] - b[0]); } const chart = { ...h, format: FORMAT, version: VERSION, id: h.id || idOf(m.title, m.author), map: m, looks: looksOf(looks, x) }; m.id = chart.id; return { chart, bad };
}
function drop(m, note) { // запись, у которой не нашлось места в книге, выбрасываем целиком: факт без места это выдумка
  const need = (l, path) => l?.filter((e, i) => { if (e.at !== undefined) return true; note(`${path}[${i}]`, "noplace"); return false; }); for (const k of Object.keys(m)) if (Array.isArray(m[k]) && MAP.o[k].of?.o?.at) m[k] = need(m[k], k); for (const p of m.people || []) for (const k of ["names", "facts", "want", "mark", "stages", "moves"]) if (p[k]) p[k] = need(p[k], `people.${p.id}.${k}`); if (m.tree) for (const k of ["unions", "bonds", "children", "kin"]) if (m.tree[k]) m.tree[k] = need(m.tree[k], "tree." + k); for (const s of m.secrets || []) for (const k of ["knows", "hide"]) if (s[k]) s[k] = need(s[k], "secrets." + k); for (const w of m.walks || []) w.stops = need(w.stops || [], "walks"); for (const w of m.things || []) w.notes = need(w.notes || [], "things"); return m;
}
export function pack(chart) { const { prints, ...rest } = chart; return JSON.stringify({ ...rest, ...(prints ? { prints } : {}) }); } // порядок полей: сначала то, что читает человек
