// Где в карте то место, которое открыто в файле. Сверяем не файл, а слова: одна карта подходит к разным изданиям.
// Ответ это узлы [[знак в файле, доля карты], …] по возрастанию. Между узлами место считается ровно, а где слова не сошлись, берётся меньшее: лучше открыть факт позже, чем раньше.
export const STEP = 400; const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }), enc = new TextEncoder();
const crc = s => { let c = ~0; for (const b of enc.encode(s)) c = CRC[(c ^ b) & 255] ^ c >>> 8; return ~c >>> 0; };
const one = ch => { const c = ch.toLowerCase(); return c.length === ch.length ? c : ch; }; // «İ» при переводе в строчные становится длиннее и сдвинуло бы все места
export function words(text) { // [[слово, место]]
  const low = text.replace(/[\p{Lu}\p{Lt}]/gu, one).replaceAll("ё", "е"), out = []; let glue = ""; for (const m of low.matchAll(/[\p{L}\p{N}](?:[\p{L}\p{N}\p{M}]|\u00ad(?=[\p{L}\p{N}]))*/gu)) { const w = m[0].replaceAll("\u00ad", ""); if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u.test(w)) { for (let i = 0; i < w.length; i++) out.push([w[i], m.index + i]); continue; } out.push([w, m.index]); } void glue; return out; // в китайском нет пробелов, там слово это один знак
}
/* ---------- Отпечатки: по ним место находится, а книгу не прочесть ---------- */
export function prints(text) {
  const w = words(text), bags = Array.from({ length: Math.floor(text.length / STEP) + 1 }, () => new Set()); for (let i = 0; i + 2 < w.length; i++) bags[Math.floor(w[i][1] / STEP)].add(crc(`${w[i][0]} ${w[i + 1][0]} ${w[i + 2][0]}`) & 4095); return { step: STEP, length: text.length, bags: bags.map(b => [...b].sort((x, y) => x - y).map(h => A[h >> 6] + A[h & 63]).join("")) };
}
const open = j => j.bags.map(b => { const s = new Set(); for (let i = 0; i + 1 < b.length; i += 2) s.add(A.indexOf(b[i]) << 6 | A.indexOf(b[i + 1])); return s; });
/* ---------- Самая длинная цепочка, идущая вперёд в обоих текстах ---------- */
function chain(p) { // p: [[a, b]] по возрастанию a
  const tail = [], prev = new Int32Array(p.length); for (let i = 0; i < p.length; i++) { let lo = 0, hi = tail.length; while (lo < hi) { const m = lo + hi >> 1; if (p[tail[m]][1] < p[i][1]) lo = m + 1; else hi = m; } prev[i] = lo ? tail[lo - 1] : -1; tail[lo] = i; } const out = []; for (let i = tail.at(-1) ?? -1; i >= 0; i = prev[i]) out.push(p[i]); return out.reverse();
}
function thin(k, gap) { const out = []; for (const x of k) if (!out.length || (x[0] - out.at(-1)[0] >= gap && x[1] > out.at(-1)[1])) out.push(x); return out; }
export function byText(file, own) { // у карты есть сам текст: сходство слово в слово
  const F = words(file), O = words(own); for (const N of [6, 4, 3]) { const once = W => { const m = new Map(); for (let i = 0; i + N <= W.length; i++) { let k = W[i][0]; for (let j = 1; j < N; j++) k += " " + W[i + j][0]; m.set(k, m.has(k) ? -1 : i); } return m; }, f = once(F), o = once(O), p = []; for (const [k, i] of f) { const j = i >= 0 ? o.get(k) : -1; if (j >= 0) p.push([F[i][1], O[j][1]]); } const c = chain(p); if (c.length * 4 < O.length && N > 3) continue; const seen = new Uint8Array(Math.floor(own.length / 200) + 1), full = new Uint8Array(seen.length); for (const x of c) seen[Math.floor(x[1] / 200)] = 1; for (const x of O) full[Math.floor(x[1] / 200)] = 1; const n = full.reduce((a, v) => a + v, 0); return { score: n ? seen.reduce((a, v, i) => a + (v & full[i]), 0) / n : 0, knots: thin(c, 120).map(([a, b]) => [a, b / own.length]) }; }
}
export function byPrints(file, j) { // текста нет, только отпечатки
  const w = words(file), B = open(j), at = new Map(); B.forEach((s, i) => { for (const h of s) (at.get(h) || at.set(h, []).get(h)).push(i); }); const H = []; for (let i = 0; i + 2 < w.length; i++) H.push([crc(`${w[i][0]} ${w[i + 1][0]} ${w[i + 2][0]}`) & 4095, w[i][1]]);
  const rough = [], W = 24; for (let i = 0; i + W <= H.length; i += W >> 1) { const n = new Map(); for (let k = i; k < i + W; k++) for (const b of at.get(H[k][0]) || []) n.set(b, (n.get(b) || 0) + 1); let best = -1, top = 0, second = 0; for (const [b, c] of n) { const v = c + (n.get(b + 1) || 0) * .5; if (v > top) { if (Math.abs(b - best) > 1) second = top; top = v; best = b; } else if (v > second && Math.abs(b - best) > 1) second = v; } if (top >= W * .55 && top > second * 1.6) rough.push([i, best]); }
  const c = chain(rough.map(([i, b]) => [i, b + i / 1e9])).map(([i, b]) => [i, Math.floor(b)]), first = new Map(); for (const [i, b] of c) if (!first.has(b)) first.set(b, i); const knots = [], seen = new Set(c.map(x => x[1])); // граница между кусками: где слова левого сменяются словами правого
  for (const [b, i] of first) { if (!b || !B[b - 1].size) continue; const lo = Math.max(0, i - 130), hi = Math.min(H.length, i + 100); let right = 0; for (let k = lo; k < hi; k++) right += B[b].has(H[k][0]); let left = 0, best = -1, cut = lo; for (let k = lo; k < hi; k++) { const v = left + right; if (v > best) { best = v; cut = k; } left += B[b - 1].has(H[k][0]); right -= B[b].has(H[k][0]); } knots.push([H[cut][1], b * j.step / j.length]); }
  const full = B.filter(s => s.size > 8).length; return { score: full ? Math.min(1, seen.size / full) : 0, knots: thin(knots.sort((x, y) => x[0] - y[0]), 60) };
}
/* ---------- Пользоваться узлами ---------- */
export function toChart(L, at) { // знак в файле → доля карты
  const k = L.knots; if (!k.length) return 0; if (at < k[0][0]) return 0; let lo = 0, hi = k.length - 1; while (lo < hi) { const m = lo + hi + 1 >> 1; if (k[m][0] <= at) lo = m; else hi = m - 1; } if (lo === k.length - 1) { const [a, b] = k[lo], left = L.size - a; return at >= L.last ? 1 : b + (at - a) / Math.max(1, L.last - a) * (1 - b) * (left > 0 ? 1 : 0); }
  const [a, b] = k[lo], [c, d] = k[lo + 1], f = c - a, g = (d - b) * L.length; if (g > f * 1.6 + 300 || f > g * 1.6 + 3000) return b; return b + (d - b) * (at - a) / f; // в файле кусок пропущен или вставлен чужой: ждём следующего узла
}
export function toFile(L, pos) { const k = L.knots; if (!k.length || pos <= k[0][1]) return pos <= 0 || !k.length ? 0 : k[0][0]; if (pos >= 1) return L.last; let i = k.findLastIndex(x => x[1] <= pos); if (i === k.length - 1) return Math.min(L.last, k[i][0] + Math.round((pos - k[i][1]) / Math.max(1e-9, 1 - k[i][1]) * (L.last - k[i][0]))); return k[i][0] + Math.round((k[i + 1][0] - k[i][0]) * (pos - k[i][1]) / (k[i + 1][1] - k[i][1])); }
export function align(file, own) { // own: { text } или { prints }
  const length = own.text ? own.text.length : own.prints.length, r = own.text ? byText(file, own.text) : byPrints(file, own.prints), k = r.knots, end = k.at(-1); // конец карты в файле: после последнего узла столько же знаков, сколько осталось в карте (дальше примечания и чужие рассказы)
  const pace = k.length > 1 ? (end[0] - k[0][0]) / Math.max(1, (end[1] - k[0][1]) * length) : 1; return { ...r, size: file.length, length, last: end ? Math.min(file.length, Math.round(end[0] + (1 - end[1]) * length * pace)) : file.length };
}
