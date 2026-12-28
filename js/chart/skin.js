// Вид карты, которую добавил читатель: сама раскладывает схему «кто кому кто» и красит страницу выбранной палитрой.
import { weave } from "../weave.js";
import { KINDS } from "../links.js";
import { t as $t } from "../say.js";
import { palette, TYPES } from "./style.js";
/* ---------- Где кто стоит ---------- */
const plans = new WeakMap();
export function plan(book) { // раскладку считаем один раз по всей книге: места не прыгают, пока читаешь. Пустые ряды складываются, поэтому впереди ничего не видно
  if (plans.has(book)) return plans.get(book); const ids = book.people.map(p => p.id), n = ids.length, no = new Map(ids.map((id, i) => [id, i])), w = new Map(), key = (a, b) => a < b ? a * n + b : b * n + a, HARD = { kin: 3, love: 3, friend: 2 };
  for (const t of book.ties) { const a = no.get(t.a), b = no.get(t.b); if (a == null || b == null || a === b) continue; const k = key(a, b); w.set(k, Math.max(w.get(k) || 0, HARD[t.type] || 1.4)); } const near = ids.map(() => []); for (const [k, v] of w) { const a = Math.floor(k / n), b = k % n; near[a].push([b, v]); near[b].push([a, v]); } const deg = near.map(l => l.reduce((s, x) => s + x[1], 0)), order = ids.map((_, i) => i).sort((a, b) => deg[b] - deg[a]);
  // главная линия каждого: к самому заметному из тех, с кем он связан
  const via = ids.map((_, i) => near[i].filter(([j]) => deg[j] > deg[i] || deg[j] === deg[i] && j < i).sort((x, y) => y[1] * 2 + deg[y[0]] - x[1] * 2 - deg[x[0]])[0]?.[0] ?? -1);
  const W = Math.max(3, Math.min(9, Math.ceil(Math.sqrt(n * 1.5)))), H = Math.ceil(n / W) + 1, cell = new Int32Array(W * H).fill(-1), at = new Int32Array(n), free = [...cell.keys()].sort((a, b) => Math.hypot(a % W - (W - 1) / 2, (Math.floor(a / W) - (H - 1) / 2) * 1.3) - Math.hypot(b % W - (W - 1) / 2, (Math.floor(b / W) - (H - 1) / 2) * 1.3)); order.forEach((i, k) => { at[i] = free[k]; cell[free[k]] = i; });
  const dist = (p, q) => { const dx = Math.abs(p % W - q % W), dy = Math.abs(Math.floor(p / W) - Math.floor(q / W)); return dx + dy * 1.4 + (dy > 1 ? (dy - 1) * 9 : 0) + (dy === 0 && dx > 1 ? 1 : 0); }, cost = i => { let c = 0; for (const [j, v] of near[i]) c += dist(at[i], at[j]) * (via[i] === j || via[j] === i ? v * 4 : v * .5); return c; };
  let seed = 7; const rnd = () => (seed = seed * 48271 % 2147483647) / 2147483647, N = Math.min(60000, n * 1500); for (let s = 0; s < N; s++) { const i = Math.floor(rnd() * n), p = at[i], q = Math.floor(rnd() * cell.length), j = cell[q]; if (p === q) continue; const was = cost(i) + (j >= 0 ? cost(j) : 0); at[i] = q; if (j >= 0) at[j] = p; const d = cost(i) + (j >= 0 ? cost(j) : 0) - was, T = 14 * (1 - s / N) ** 2 + .01; if (d <= 0 || rnd() < Math.exp(-d / T)) { cell[q] = i; cell[p] = j; } else { at[i] = p; if (j >= 0) at[j] = q; } }
  const r = { SPOT: Object.fromEntries(ids.map((id, i) => [id, [at[i] % W, Math.floor(at[i] / W)]])), VIA: Object.fromEntries(ids.flatMap((id, i) => via[i] >= 0 ? [[id, ids[via[i]]]] : [])), MORE: [...w].filter(([k, v]) => v > 1.9 && via[Math.floor(k / n)] !== k % n && via[k % n] !== Math.floor(k / n)).slice(0, Math.ceil(n * .6)).map(([k]) => [ids[Math.floor(k / n)], ids[k % n]]) }; plans.set(book, r); return r;
}
/* ---------- Палитры ---------- */
// бумага, буквы, тусклые, панель, линия, шапка, акцент: светлая и тёмная
export const PALETTES = {
  meadow: null, // цвета полки
  sepia: [["#fbf4e4", "#38291c", "#705a45", "#f0e3c6", "#cdb78f", "#5a3a22", "#9c3a1c"], ["#221910", "#f3e8d5", "#c4b094", "#33271a", "#5a4631", "#170f08", "#ff9d6e"]], ink: [["#f4f5f8", "#1a2138", "#525c78", "#e2e6f0", "#aeb7cc", "#1e2a4d", "#a81d4d"], ["#101526", "#e8ecf7", "#a9b4cf", "#1b2340", "#3b4a72", "#0a0e1b", "#ff8fae"]],
  wine: [["#fdf3f2", "#331820", "#7a5058", "#f6dfdf", "#d9acae", "#5e1a2c", "#a3213f"], ["#210f15", "#fbe9ea", "#d0a5ab", "#34191f", "#63333d", "#16080c", "#ff93a8"]], sea: [["#eff7f8", "#10292f", "#456068", "#d8ebee", "#9cc3ca", "#0e4753", "#b0451b"], ["#0b1c21", "#e2f2f4", "#9fc0c6", "#143038", "#2f5863", "#061115", "#ffab7a"]],
  sand: [["#fff8ea", "#3a2a10", "#75603a", "#fbe8bf", "#dcbf7e", "#7a4d0c", "#a4400f"], ["#231a0b", "#fbefd6", "#cfb98d", "#37290f", "#66502a", "#171005", "#ffae66"]], frost: [["#f3f8fc", "#152633", "#4d6373", "#ddeaf3", "#a5c0d3", "#25506e", "#7a3fa0"], ["#0e1922", "#e6f0f7", "#a6bccb", "#182a38", "#365468", "#081017", "#d5a8f5"]],
  forest: [["#f3f8ef", "#1a2817", "#50634b", "#dfecd6", "#a9c39c", "#2a4a23", "#a5430f"], ["#111a0f", "#e9f3e4", "#acc2a4", "#1c2b18", "#3e5a37", "#0a1108", "#ffae7a"]], violet: [["#f8f4fc", "#271a38", "#625276", "#eae0f5", "#c0aada", "#42286a", "#b0265e"], ["#170f22", "#f0e8fa", "#bbaacd", "#271a38", "#4d3a6b", "#0d0815", "#ff96bd"]],
};
const KEYS = ["--bg", "--ink", "--dim", "--panel", "--line", "--green", "--pink"], FILL = { "--pinkbg": 6 };
export function dress(id, { paint, tones, tone, type }) { // краски страницы этой карты; tone: один цвет, из которого выводятся остальные; tones: цвета её собственных видов связей, [для светлого, для тёмного]
  let s = document.getElementById("skin-" + id); const p = PALETTES[paint] || (tone && !paint ? palette(tone) : null), face = Object.hasOwn(TYPES, type || "") ? `"${TYPES[type]}",Georgia,serif` : "", own = Object.entries(tones || {}).map(([k, [a, b]]) => `--${k}:light-dark(${a},${b || a})`), css = [...p ? [...KEYS.map((k, i) => `${k}:light-dark(${p[0][i]},${p[1][i]})`), ...Object.entries(FILL).map(([k, i]) => `${k}:${p[0][i]}`)] : [], ...own, ...face ? [`--serif:${face}`] : []], bonds = Object.keys(tones || {}).map(k => `[data-book="${id}"] :is(.bond,.tie,.glow).${k}{stroke:var(--${k})}`).join("");
  if (!css.length) return s?.remove(); if (!s) { s = document.createElement("style"); s.id = "skin-" + id; document.head.append(s); } s.textContent = `[data-book="${id}"]{${css.join(";")}}${bonds}${face ? `[data-book="${id}"] :is(h1,h2,h3,dt,.place b,.pc b,.chap summary,.twins summary){font-family:${face}}` : ""}`;
}
/* ---------- То, что app.js ждёт от вида книги ---------- */
const skins = new WeakMap(), TABS = [["now", $t("Сейчас")], ["people", $t("Герои")], ["tree", $t("Связи")], ["past", $t("История")], ["words", $t("Слова")]];
export function skinOf(book) { // у книги с родовым древом остаётся общий семейный вид
  if (book.tree) return undefined; if (!skins.has(book)) skins.set(book, { TABS: TABS.map(([k, n]) => [k, book.tabs?.[k] || n]), fresh() {}, NAMES: { tree: $t("Кто кому кто"), empty: $t("Пока известно слишком мало людей. Загляни через страницу.") }, grove: (ids, ties, o) => weave({ ...plan(book), KIND: Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v[0]])) }, ids, ties, o) }); return skins.get(book);
}
