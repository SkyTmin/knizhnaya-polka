// Скорость чтения: у каждой книги своя. Мерим в знаках, поэтому размер шрифта и короткие страницы ни на что не влияют; у сканов и комиксов знаков нет, там считаем страницы.
// Что проверено на людях, прочитавших целый роман (tools/exam_tempo.mjs): свежие страницы важнее старых, а в начале книги читают медленнее и потом разгоняются.
// Число слов, предложений и страниц прогноз не улучшает. Менять формулу, только если экзамен стал лучше.
import { find } from "./library.js";
const KEY = "pace", KEEP = 120, PAGE = 900, MIX = 6, FADE = 30, LOW = .4, HIGH = 2.5; // помним 120 последних замеров; среднее по другим книгам весит как 6 страниц и сходит на нет к тридцатой
const NEAR = 5000, FAR = 30000, TURN = 20000; // замер теряет половину веса: для ближних страниц через 5 тысяч знаков, для дальних через 30 тысяч
const TAU = 80000, WARM = .1, TOP = .4, STEP = .025, BLOCK = 2000, BLOCKS = 400; // разгон: в начале медленнее на WARM, разница тает за TAU знаков
const MARKS = [0, .1, .25, .5, .75], WHOLE = .95; // где запоминаем прогноз на всю книгу; сравниваем, только если прочитано здесь не меньше 95%
let raw = null, data = null, warm = null;
const fresh = base => ({ v: 3, base, books: {} }), num = v => typeof v === "number" && isFinite(v) && v > 0 ? v : 0, zero = v => typeof v === "number" && isFinite(v) && v >= 0;
function read() {
  let s = null; try { s = localStorage.getItem(KEY); } catch { /* памяти нет: считаем до закрытия */ } if (data && s === raw) return data; raw = s; warm = null; let j = null; try { j = JSON.parse(s); } catch { /* испорчено: начнём заново */ }
  if (typeof j === "number") return data = fresh(j >= 150 && j <= 4000 ? j / 60 : 0); /* так скорость хранилась раньше: одно число на все книги, знаков в минуту */ if (!j || typeof j !== "object" || !j.books || typeof j.books !== "object") return data = fresh(0);
  const list = (l, keep) => (Array.isArray(l) ? l : []).filter(keep); data = fresh(num(j.base));
  for (const [k, x] of Object.entries(j.books)) if (/^[\w:-]{3,60}$/.test(k) && x && typeof x === "object") data.books[k] = { u: x.u === "p" ? "p" : "c", a: String(x.a || "").slice(0, 120), done: !!x.done, k: num(x.k), n: num(x.n), s: num(x.s), l: list(x.l, q => Array.isArray(q) && num(q[0]) && num(q[1]) && (q[2] == null || zero(q[2]))).slice(-KEEP), h: list(x.h, q => Array.isArray(q) && zero(q[0]) && num(q[1]) && num(q[2])).slice(-BLOCKS), ...(road(x.r) ? { r: road(x.r) } : {}) };
  return data;
}
function road(r) { return r && typeof r === "object" && zero(r.to) && zero(r.n) && zero(r.s) ? { to: r.to, n: r.n, s: r.s, end: r.end === 1 || r.end === 2 ? r.end : 0, f: (Array.isArray(r.f) ? r.f : []).filter(q => Array.isArray(q) && zero(q[0]) && num(q[1]) && zero(q[2])).slice(0, MARKS.length) } : null; }
const write = () => { warm = null; try { raw = JSON.stringify(data); localStorage.setItem(KEY, raw); } catch { raw = localStorage.getItem(KEY); } };
const unit = (b, text) => b.kind === "text" || text ? "c" : "p", key = (b, text) => b.kind !== "text" && text ? b.id + ":text" : b.id, rec = (b, text) => read().books[key(b, text)];
const sum = l => l.reduce((n, q) => n + q[0], 0), median = l => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const over = (k, x) => x.done || !!find(k.replace(":text", ""))?.done;
/* ---------- Разгон ---------- */
// Место x: одна и та же страница в начале книги занимает в 1 + A·exp(-x/TAU) раз больше времени, чем в глубине. span: сколько «ровных» знаков в куске от x до y.
const span = (x, y, A) => y - x + A * TAU * (Math.exp(-x / TAU) - Math.exp(-y / TAU));
function placed(l, end) { let x = end; const out = []; for (let i = l.length - 1; i >= 0; i--) { x = l[i][2] ?? Math.max(0, x - l[i][0]); out[i] = [l[i][0], l[i][1], x]; } return out; } // старые замеры без места: шли подряд до сегодняшнего
function gain(books) { // как разгоняется этот читатель. Пока данных мало, берём две трети того, что было у людей на экзамене (там 15%)
  const sets = books.filter(h => h.length > 3).map(h => h.map(([x, n, s]) => [x + n / 2, n, Math.log(s / n)])); let best = WARM, low = Infinity;
  for (let A = 0; A <= TOP + 1e-9; A += STEP) { let e = ((A - WARM) / .1) ** 2; for (const h of sets) { let w = 0, m = 0; const z = h.map(([x, n, v]) => { const q = v - Math.log(1 + A * Math.exp(-x / TAU)); w += n; m += q * n; return [q, n]; }); m /= w; for (const [q, n] of z) e += (q - m) ** 2 * n / BLOCK / .12; } if (e < low) { low = e; best = A; } } return best;
}
const mine = () => warm ??= gain(Object.values(read().books).filter(x => x.u === "c").map(x => x.h));
/* ---------- С чего начинает книга ---------- */
const even = x => x.u === "p" ? x.n : x.h.length && x.done ? x.h.reduce((n, q) => n + span(q[0], q[0] + q[1], mine()), 0) * x.n / x.h.reduce((n, q) => n + q[1], 0) : span(0, x.n, mine());
function mean(l, near, flat) { // знаков в секунду: у каждой книги свой вес, но не больше ста страниц
  let t = 0, w = 0; for (const [, x] of l) { const q = Math.min(x.n, PAGE * 100) * (near && x.a === near ? 3 : 1); t += x.s / (flat ? x.n : even(x)) * q; w += q; } return w ? w / t : 0;
}
function before(b, text) { // знаков в секунду без разгона или 0, если ещё не знаем
  const D = read(), me = key(b, text), own = D.books[me]; if (own?.done && own.k >= 3) return even(own) / own.s; /* перечитывает: берём прошлый раз */ if (unit(b, text) === "p") return 0;
  // среднее по другим книгам: сначала дочитанные, если их нет, то начатые
  const l = Object.entries(D.books).filter(([k, x]) => k !== me && x.u === "c" && x.n && x.s), done = l.filter(([k, x]) => x.k >= 10 && over(k, x)); const m = mean(done.length ? done : l.filter(([, x]) => x.k >= 20), String(b.author || "").trim().toLowerCase()); return m || D.base;
}
const good = (l, prior) => { const c = median([...l.map(q => q[0] / q[1]), ...prior ? [prior, prior, prior] : []]); return l.filter(q => { const r = q[0] / q[1] / c; return r >= LOW && r <= HIGH; }); }; // отвлёкся или пролистнул: такие страницы не в счёт
/* ---------- Прогноз ---------- */
function level(l, p, half, A) { // секунд на «ровный» знак: чем старше страница, тем меньше её вес
  let n = 0, s = 0, w = 1; for (let i = l.length - 1; i >= 0; i--) { const [a, t, x] = l[i]; n += w * (A == null ? a : span(x, x + a, A)); s += w * t; if (A != null) w *= .5 ** (a / half); } if (!p) return s / n;
  const q = MIX * Math.max(0, 1 - l.length / FADE) * (l.length ? median(l.map(v => v[0])) : PAGE); return (s + q / p) / (n + q);
}
function now(b, text, at) { const x = rec(b, text), p = before(b, text), all = x?.l || [], l = all.length ? good(placed(all, at ?? Math.max(x.n, sum(all))), p) : []; return !p && l.length < 3 ? null : { l, p }; }
const ahead = (l, p, A, x, y) => { const w = TURN / (TURN + y - x); return (w * level(l, p, NEAR, A) + (1 - w) * level(l, p, FAR, A)) * span(x, y, A); }; // секунд от места x до места y
export function rate(b, text, at) { // знаков (или страниц) в секунду сейчас, 0 если рано говорить
  const q = now(b, text, at); if (!q) return 0; if (unit(b, text) === "p") return 1 / level(q.l, q.p); const x = at ?? (q.l.length ? q.l.at(-1)[2] + q.l.at(-1)[0] : 0); return PAGE / ahead(q.l, q.p, mine(), x, x + PAGE);
}
export function left(b, text, from, to) { // минут от места до места, 0 если ещё не знаем или читать там нечего
  if (!(to > from)) return 0; const q = now(b, text, from); if (!q) return 0; let s = 0; if (unit(b, text) === "p") s = level(q.l, q.p) * (to - from); else { let x = from; const skip = text && b.kind !== "text" ? [] : extra(b), cut = skip.reduce((n, [u, v]) => n + Math.max(0, Math.min(v, to) - Math.max(u, from)), 0); if (cut >= to - from) return 0; s = ahead(q.l, q.p, mine(), x, to - cut); }
  return Math.max(1, Math.round(s / 60));
}
export const own = (b, text) => rec(b, text)?.l.length || 0; // сколько страниц этой книги уже замерено
/* ---------- Замеры ---------- */
function stack(h, a, n, s) { // история книги кусками по две тысячи знаков: по ней видно разгон, и по ней прогноз проверяет сам себя
  const z = h.at(-1); if (z && z[1] < BLOCK && Math.abs(z[0] + z[1] - a) < 400) { z[1] += n; z[2] = Math.round((z[2] + s) * 10) / 10; } else h.push([a, n, Math.round(s * 10) / 10]); return h.length > BLOCKS ? pack(h, BLOCKS / 2) : h;
}
function pack(h, top) { while (h.length > top) { const o = []; for (let i = 0; i < h.length; i += 2) { const p = h[i], q = h[i + 1]; if (!q) o.push(p); else if (Math.abs(p[0] + p[1] - q[0]) < 4000) o.push([p[0], p[1] + q[1], Math.round((p[2] + q[2]) * 10) / 10]); else o.push(p, q); } if (o.length === h.length) return h.slice(-top); h = o; } return h; }
export function add(b, text, from, to, sec) { // страница прочитана
  const u = unit(b, text), n = to - from, v = n / sec; if (!(sec > 2) || (u === "c" ? n < 150 || v < 2.5 || v > 67 : n < 1 || sec > 900 * n)) return false; if (u === "c" && extra(b, text).some(([x, y]) => from >= x && from < y)) return false;
  const D = read(), k = key(b, text), x = D.books[k] ||= { u, a: "", done: false, k: 0, n: 0, s: 0, l: [], h: [] }; x.a = String(b.author || "").trim().toLowerCase(); const p = before(b, text);
  if (u === "c") { x.l = placed(x.l, from).map(([a, s, y]) => [a, s, Math.round(y)]); if (!x.h.length) for (const [a, s, y] of x.l.length ? good(x.l, p) : []) x.h = stack(x.h, y, a, s); }
  if (good([...x.l, [n, sec]], p).some(q => q[0] === n && q[1] === sec)) { x.k++; x.n += n; x.s += sec; if (u === "c") x.h = stack(x.h, Math.round(from), Math.round(n), sec); }
  x.l.push([Math.round(n), Math.round(sec * 10) / 10, Math.round(from)]); x.l = x.l.slice(-KEEP); write(); return true;
}
export function finish(b) { let any = false; for (const text of [false, true]) { const x = rec(b, text); if (x && (b.kind !== "text" || !text)) { x.done = x.k > 0; x.l = []; x.h = pack(x.h, 60); any = true; if (x.r && !x.r.end) { const all = size(b, text), gap = all - x.r.to; x.r.end = 1; if (gap > 0 && gap < (x.u === "c" ? 5000 : 3)) x.r.n += gap - idle(b, text, x.r.to, all); } /* последняя страница открыта: дальше листать некуда */ } } if (any) write(); } // книга дочитана: дальше нужны только суммы и разгон
export const limit = (b, text, amount) => Math.max(180, 3 * amount / (rate(b, text) || (unit(b, text) === "c" ? 15 : 1 / 60))); // дольше этого на странице не сидят
export const overall = () => { const D = read(); const m = mean(Object.entries(D.books).filter(([, x]) => x.u === "c" && x.k >= 3 && x.s), "", true); return (m || D.base) * 60; }; // знаков в минуту по всем книгам
/* ---------- За сколько прочитана и какой был прогноз ---------- */
// r: to докуда дошёл, n сколько прочитано глазами, s сколько секунд на это ушло, f прогнозы на всю книгу [место, секунд, n тогда], end книга закончена: дальше не считаем.
const size = (b, text) => b.kind !== "text" && text ? b.text.chars : b.chars, idle = (b, text, x, y) => extra(b, text).reduce((n, [u, v]) => n + Math.max(0, Math.min(v, y) - Math.max(u, x)), 0);
export function depart(b, text, past = { s: 0, c: 0 }) { // открыл книгу. past: сколько читал её до того, как появился этот счёт
  if (b.kind === "audio" || b.done) return; const D = read(), k = key(b, text), to = (b.kind !== "text" && text ? b.tat : b.far) || 0, x = D.books[k] ||= { u: unit(b, text), a: String(b.author || "").trim().toLowerCase(), done: false, k: 0, n: 0, s: 0, l: [], h: [] };
  if (x.r && (to || !x.r.to)) return; x.r = to ? { to, n: Math.min(to, past.c), s: past.s, end: 0, f: [] } : { to: 0, n: 0, s: 0, end: 0, f: [] }; write(); // начал с нуля: и счёт с нуля
}
export function linger(b, text, a, sec) { const r = rec(b, text)?.r; if (!r || r.end === 2 || a < r.to - 2 || !(sec > 0)) return false; r.s = Math.round((r.s + sec) * 10) / 10; write(); return true; } // страница открыта, но ещё не перевёрнута
export function seal(b, text) { const r = rec(b, text)?.r; if (r?.end === 1) { r.end = 2; write(); } }
export function walk(b, text, a, e, eye, lent = 0) { // страница перевёрнута: считаем только новое, перечитанное не в счёт
  const x = rec(b, text), r = x?.r; if (!r || r.end || e <= r.to) return; const from = Math.max(a, r.to), n = e - from - idle(b, text, from, e), s = Math.min(eye, limit(b, text, e - a)) * (e - from) / (e - a); r.to = e;
  if (n > 0 && s > (x.u === "c" ? n / 67 : 2)) { r.n += n; r.s = Math.round((r.s + Math.max(0, s - lent)) * 10) / 10; } // быстрее не читают: пролистал или слушал голос
  const all = size(b, text), at = MARKS.findLastIndex(m => e / all >= m), had = r.f.length ? MARKS.findLastIndex(m => r.f.at(-1)[0] / all >= m) : -1;
  if (at > had && (x.l.length >= 6 || e / all >= .1)) { const m = left(b, text, e, all); if (m) r.f.push([Math.round(e), Math.round(r.s + m * 60), Math.round(r.n)]); } write();
}
export function trip(b, text) { // → { s, whole, f: [{ at, s, ok }] }: секунд чтения, вся ли книга прочитана здесь, прогнозы и можно ли их сравнить
  const r = rec(b, text)?.r; if (!r || !(r.s >= 60)) return null; const all = size(b, text), real = all - idle(b, text, 0, all); return { s: r.s, whole: r.n >= real * WHOLE, f: r.f.map(([at, s, n]) => ({ at: at / all, s, ok: r.n - n >= (all - at - idle(b, text, at, all)) * WHOLE })) };
}
/* ---------- Сам себя проверяет ---------- */
const kept = new Map();
export function trust(b, text) { const k = key(b, text), n = rec(b, text)?.h.length || 0, q = kept.get(k); if (q?.n === n) return q.v; const v = replay(b, text); kept.set(k, { n, v }); return v; }
function replay(b, text) { // повторяем прошлые прогнозы, как если бы дальше ничего не знали, и сравниваем с тем, что вышло. Средняя ошибка (0.06 это 6%), 0 если проверять не на чем
  if (unit(b, text) === "p") return 0; const h = rec(b, text)?.h || [], rest = Object.entries(read().books).filter(([k, x]) => k !== key(b, text) && x.u === "c").map(([, x]) => x.h); let e = 0, k = 0; const step = Math.max(1, Math.floor(h.length / 40));
  for (let i = 5; i < h.length - 4; i += step) { const A = gain([...rest, h.slice(0, i)]), past = h.slice(Math.max(0, i - 60), i).map(([x, n, s]) => [n, s, x]); for (const j of new Set([Math.min(h.length, i + 5), h.length])) { let f = 0, s = 0; const c = h.slice(i, j), n = c.reduce((a, q) => a + q[1], 0); f = ahead(past, 0, A, c[0][0], c[0][0] + n); s = c.reduce((a, q) => a + q[2], 0); e += Math.abs(f / s - 1); k++; } } return k >= 15 ? e / k : 0;
}
/* ---------- Что не читают ---------- */
const EXTRA = /^[\s\d.:*–—-]*(примечани|сноск|комментари|содержани|оглавлени|об автор|выходные данные|именной указатель|предметный указатель|библиограф|(end|foot)?notes?\s*$|notes (to|on)\b|(table of )?contents|about the authors?|copyright|index\s*$|bibliograph|colophon|notas?\s*($|al? |do |de )|índice|contenido|sobre (el|la|o|a|os|las|los) autor|anmerkung|fußnote|endnote|inhalt(sverzeichnis)?\s*$|über (den|die) autor|impressum|sommaire|table des matières|à propos de l.auteur|notes? de|notlar|dipnot|içindekiler|yazar hakkında|künye|sumário|注释|註釋|目录|目錄|关于作者|作者简介|版权)/i;
const seen = new WeakMap();
export function extra(b, text) { // куски книги, которые не читают подряд: примечания, оглавление, выходные данные. Только с самого начала и с самого конца: глава посреди книги может называться как угодно
  if (b.kind !== "text" || text || !Array.isArray(b.parts)) return []; if (seen.has(b.parts)) return seen.get(b.parts); const out = b.parts.filter(p => p.note).map(p => [p.start, p.start + p.len]), l = b.toc || [], end = b.chars;
  let i = 0; while (i < l.length && EXTRA.test(l[i].t)) i++; if (i && i < l.length) out.push([l[0].at, l[i].at]); let j = l.length; while (j > i && EXTRA.test(l[j - 1].t)) j--; if (j < l.length && j > 0) out.push([l[j].at, end]);
  out.sort((a, c) => a[0] - c[0]); const res = []; for (const [x, y] of out) { const z = res.at(-1); if (z && x <= z[1]) z[1] = Math.max(z[1], y); else if (y > x) res.push([x, y]); } const all = res.reduce((n, [x, y]) => n + y - x, 0), ok = all < end * .6 ? res : []; seen.set(b.parts, ok); return ok;
}
