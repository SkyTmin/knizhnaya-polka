// Толковый словарь: находит слово в любой форме и достаёт, что оно значит. Без сервера: файлы лежат в dict/ кусками по первым буквам,
// собирает их tools/build_dict.py. Здесь только поиск, карточку рисует meaning.js.
export const key = s => s.toLowerCase().replaceAll("ё", "е").replaceAll("\u0301", "").replace(/^[^а-я]+|[^а-я]+$/g, "");
let index = null, get = null; const parts = new Map();
export const source = f => { get = f; index = null; parts.clear(); }; // откуда брать файлы: телефон берёт из склада, проверка с диска
export const head = () => index ||= get("index.bin").then(JSON.parse).then(x => ({ ...x, par: x.par.map(p => new Set(p.split("|"))) })).catch(e => { index = null; throw e; });
const home = (map, w) => { for (let n = Math.min(5, w.length); n; n--) { const f = map[w.slice(0, n)]; if (f != null) return f; } return null; };
async function part(n) {
  if (!parts.has(n)) { const p = get(String(n).padStart(3, "0") + ".bin").then(s => s.split("\n")); parts.set(n, p); p.catch(() => parts.delete(n)); if (parts.size > 12) parts.delete(parts.keys().next().value); }
  return parts.get(n);
}
const senses = s => s.split("\x1f").map(x => { const [l, g, ref] = x.split("\x1e"); return { label: l, g, ref: ref || "" }; });
function entry(x, h) { const [w, p, , , n, y, s] = x; return { word: w, key: key(w), pos: h.pos[+p], n: +n, syn: y ? y.split(",") : [], senses: senses(s) }; }
async function exact(w, deep = true) { // все статьи, к которым подходит форма слова
  const h = await head(), f = home(h.map, w); if (f == null) return []; const out = [], to = new Set();
  for (const s of await part(f)) {
    if (s[0] === "=") { const [a, b] = s.slice(1).split("\t"); if (a === w && deep) for (const k of b.split(",")) to.add(k); continue; } if (s[0] === "~") continue;
    if (s[0].toLowerCase().replace("ё", "е") !== w[0]) continue; const x = s.split("\t"), k = key(x[0]), stem = k.slice(0, +x[2]);
    if (k === w || (deep && w.startsWith(stem) && h.par[+x[3]].has(w.slice(stem.length)))) out.push({ ...entry(x, h), same: k === w });
  }
  for (const k of to) if (!out.some(e => e.key === k)) for (const e of await exact(k, false)) out.push({ ...e, same: false });
  return out;
}
// Какая статья вероятнее. Само слово главнее чужой формы, если только чужое не встречается намного чаще: «стали» это «стать», а не «сталь»
const RARE = /минералы|химия|техника|медицина|животные|растения|биология|местное|географ|жаргон|блатное|языкознание/;
const order = (l, big) => l.map((e, i) => [e, e.n + (e.same ? 2 : 0) + (/^[А-ЯЁ]/.test(e.word) ? big ? -1 : -9 : 0) - (RARE.test(e.senses[0].label) ? .5 : 0) - i / 1e3]).sort((a, b) => b[1] - a[1]).map(x => x[0]).filter((e, i, all) => !i || e.same || e.n || !all[0].same);
// Хвостики и приставки, которые словарь отдельно не знает. Пояснение это не догадка: смысл у частицы один
const TAILS = ["с", "то", "ка", "таки", "либо", "нибудь", "де", "тка", "ста"], FRONTS = { пре: "очень", наи: "самый", полу: "наполовину", не: "не" };
/** Найти слово. Ответ: { list: статьи, tail: частица, front: приставка, parts: [слова], said } */
export async function find(text) {
  const w = key(text); if (!w || !/^[а-я]+(-[а-я]+)*$/.test(w)) return { list: [] };
  const big = /^[^А-Яа-яЁё]*[А-ЯЁ]/.test(text); let list = order(await exact(w), big); if (list.length) return { list };
  const m = w.match(/^(.+)-([а-я]+)$/); if (m && TAILS.includes(m[2])) { const r = await find(m[1]); if (r.list.length) return { ...r, tail: m[2] }; }
  if (m) { const l = [...new Set(w.split("-"))]; if (l.length > 1 || l[0] !== w) { const ok = []; for (const x of l) if (x.length > 1 && (await exact(x)).length) ok.push(x); if (ok.length) return ok.length === 1 && l.length === 1 ? { list: order(await exact(ok[0])), twice: true } : { list: [], parts: ok }; } }
  for (const [f, say] of Object.entries(FRONTS)) if (w.startsWith(f) && w.length > f.length + 3) { list = order(await exact(w.slice(f.length))); if (list.length) return { list, front: f, say }; }
  return { list: [] };
}
/** Статья по начальной форме: для «то же, что…» */
export const open = async k => order(await exact(key(k), false), /^[А-ЯЁ]/.test(k));
const VERB = /(ть|ться|ти|тись|чь|чься)$/;
// Стоит ли выражение в самой строке. У глагола меняется хвост («бил баклуши»), остальное в таких выражениях застыло
function stands(l, c) {
  const verb = l.some(x => VERB.test(x)), stiff = l.some(x => x.length < 3), like = (p, x) => x === p || (p.length > 3 && x.length > 2 && (VERB.test(p) ? x.slice(0, Math.max(2, p.length - 3)) === p.slice(0, Math.max(2, p.length - 3)) : !verb && !stiff && Math.abs(x.length - p.length) < 4 && x.slice(0, Math.max(3, p.length - 2)) === p.slice(0, Math.max(3, p.length - 2))));
  for (let i = 0; i < c.length; i++) { const w = c.slice(i, i + l.length + 1); if (l.every(p => w.some(x => like(p, x)))) return true; } return false;
}
/** Выражения с этим словом. Сначала те, что стоят в самом предложении. here: true значит «вот оно, в этой строке» */
export async function talk(list, around) {
  const c = (around || "").toLowerCase().replaceAll("ё", "е").match(/[а-я]+/g) || [], out = new Map(), h = await head();
  for (const k of new Set(list.map(e => e.key))) { const f = home(h.map, k); if (f == null) continue; for (const s of await part(f)) if (s[0] === "~" && s.startsWith("~" + k + "\t")) { const [, p, g] = s.split("\t"), l = key(p).match(/[а-я]+/g) || []; if (!out.has(p)) out.set(p, { phrase: p, senses: senses(g), here: l.length > 1 && stands(l, c) }); } }
  return [...out.values()].sort((a, b) => b.here - a.here || VERB.test(b.phrase.split(" ")[0]) - VERB.test(a.phrase.split(" ")[0]) || a.phrase.length - b.phrase.length);
}
