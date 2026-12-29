// Скорость чтения: у каждой книги своя. Мерим в знаках, поэтому размер шрифта ни на что не влияет; у сканов и комиксов знаков нет, там считаем страницы.
// Новая книга начинает со среднего по прочитанным (книги того же автора весят больше), и с каждой страницей это среднее значит всё меньше.
import { find } from "./library.js";
const KEY = "pace", KEEP = 120, PAGE = 900, MIX = 6, FADE = 30, LOW = .4, HIGH = 2.5; // помним 120 последних замеров; среднее весит как 6 страниц и сходит на нет к тридцатой
let raw = null, data = null;
const fresh = base => ({ v: 2, base, books: {} }), num = v => typeof v === "number" && isFinite(v) && v > 0 ? v : 0;
function read() {
  let s = null; try { s = localStorage.getItem(KEY); } catch { /* памяти нет: считаем до закрытия */ } if (data && s === raw) return data; raw = s; let j = null; try { j = JSON.parse(s); } catch { /* испорчено: начнём заново */ }
  if (typeof j === "number") return data = fresh(j >= 150 && j <= 4000 ? j / 60 : 0); /* так скорость хранилась раньше: одно число на все книги, знаков в минуту */ if (!j || typeof j !== "object" || !j.books || typeof j.books !== "object") return data = fresh(0);
  data = fresh(num(j.base)); for (const [k, x] of Object.entries(j.books)) if (/^[\w:-]{3,60}$/.test(k) && x && typeof x === "object") data.books[k] = { u: x.u === "p" ? "p" : "c", a: String(x.a || "").slice(0, 120), done: !!x.done, k: num(x.k), n: num(x.n), s: num(x.s), l: (Array.isArray(x.l) ? x.l : []).filter(q => Array.isArray(q) && num(q[0]) && num(q[1])).slice(-KEEP) }; return data;
}
const write = () => { try { raw = JSON.stringify(data); localStorage.setItem(KEY, raw); } catch { raw = localStorage.getItem(KEY); } };
const unit = (b, text) => b.kind === "text" || text ? "c" : "p", key = (b, text) => b.kind !== "text" && text ? b.id + ":text" : b.id, rec = (b, text) => read().books[key(b, text)];
const median = l => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const over = (k, x) => x.done || !!find(k.replace(":text", ""))?.done;
function mean(l, near) { // знаков в секунду: у каждой книги свой вес, но не больше ста страниц
  let t = 0, w = 0; for (const [, x] of l) { const q = Math.min(x.n, PAGE * 100) * (near && x.a === near ? 3 : 1); t += x.s / x.n * q; w += q; } return w ? w / t : 0;
}
function before(b, text) { // с чего начинает эта книга: знаков в секунду или 0, если ещё не знаем
  const D = read(), me = key(b, text), own = D.books[me]; if (own?.done && own.k >= 3) return own.n / own.s; /* перечитывает: берём прошлый раз */ if (unit(b, text) === "p") return 0;
  // среднее по другим книгам: сначала дочитанные, если их нет, то начатые
  const l = Object.entries(D.books).filter(([k, x]) => k !== me && x.u === "c" && x.n && x.s), done = l.filter(([k, x]) => x.k >= 10 && over(k, x)); const m = mean(done.length ? done : l.filter(([, x]) => x.k >= 20), String(b.author || "").trim().toLowerCase()); return m || D.base;
}
const good = (l, prior) => { const c = median([...l.map(q => q[0] / q[1]), ...prior ? [prior, prior, prior] : []]); return l.filter(q => { const r = q[0] / q[1] / c; return r >= LOW && r <= HIGH; }); }; // отвлёкся или пролистнул: такие страницы не в счёт
export function rate(b, text) { // знаков (или страниц) в секунду, 0 если рано говорить
  const x = rec(b, text), p = before(b, text), l = x?.l.length ? good(x.l, p) : []; if (!p && l.length < 3) return 0; let n = 0, s = 0; for (const q of l) { n += q[0]; s += q[1]; } if (!p) return n / s; const w = MIX * Math.max(0, 1 - l.length / FADE) * (l.length ? median(l.map(q => q[0])) : PAGE); return (n + w) / (s + w / p);
}
export const own = (b, text) => rec(b, text)?.l.length || 0; // сколько страниц этой книги уже замерено
export function add(b, text, amount, sec) { // страница прочитана
  const u = unit(b, text), v = amount / sec; if (!(sec > 2) || (u === "c" ? amount < 150 || v < 2.5 || v > 67 : amount < 1 || sec > 900 * amount)) return false;
  const D = read(), k = key(b, text), x = D.books[k] ||= { u, a: "", done: false, k: 0, n: 0, s: 0, l: [] }; x.a = String(b.author || "").trim().toLowerCase(); if (good([...x.l, [amount, sec]], before(b, text)).some(q => q[0] === amount && q[1] === sec)) { x.k++; x.n += amount; x.s += sec; } x.l.push([Math.round(amount), Math.round(sec * 10) / 10]); x.l = x.l.slice(-KEEP); write(); return true;
}
export function finish(b) { let any = false; for (const text of [false, true]) { const x = rec(b, text); if (x && (b.kind !== "text" || !text)) { x.done = x.k > 0; x.l = []; any = true; } } if (any) write(); } // книга дочитана: дальше нужны только суммы
export const limit = (b, text, amount) => Math.max(180, 3 * amount / (rate(b, text) || (unit(b, text) === "c" ? 15 : 1 / 60))); // дольше этого на странице не сидят
export const left = (b, text, amount) => { const r = rate(b, text); return r ? Math.max(1, Math.round(amount / r / 60)) : 0; }; // минут, 0 если ещё не знаем
export const overall = () => { const D = read(); const m = mean(Object.entries(D.books).filter(([, x]) => x.u === "c" && x.k >= 3 && x.s)); return (m || D.base) * 60; }; // знаков в минуту по всем книгам
