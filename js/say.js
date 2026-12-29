// Все надписи приложения проходят через t(): ключ это сама русская фраза. Для русского словарь не нужен, для других языков лежит в lang/<язык>.json.
// t("Страница {n} из {m}", { n, m }); tn(5, "страница", "страницы", "страниц") → «5 страниц».
// Словарь грузится до всего остального (await внизу), поэтому t() можно звать и при загрузке модулей. Сменить язык значит открыть страницу заново.
export const LANGS = { ru: "Русский", en: "English", es: "Español", de: "Deutsch", fr: "Français", pt: "Português", tr: "Türkçe", zh: "简体中文" };
export const READY = ["ru", "en", "es", "de", "fr", "pt", "tr", "zh"]; // эти языки уже переведены целиком: только их предлагаем читателю
let words = null, rules = new Intl.PluralRules("ru"); export let tongue = "ru";
const fill = (s, o) => o ? s.replace(/\{(\w+)\}/g, (m, k) => k in o ? String(o[k]) : m) : s;
export const t = (s, o) => fill(words?.[s] ?? s, o);
const RU = { one: 0, few: 1, many: 2, other: 1 };
export const form = (n, ...f) => { const own = words?.[f.join("|")], k = rules.select(n); return own ? own[k] ?? own.other : f[RU[k]] ?? f[1]; };
export const tn = (n, ...f) => `${num(n)} ${form(n, ...f)}`;
export const num = n => Number(n).toLocaleString(tongue);
const MARKS = { ru: "«»", es: "«»", fr: "«»", de: "„“", zh: "《》" };
export const quoted = s => { const [a, b] = MARKS[tongue] || "“”"; return a + s + b; }; // название книги или чужие слова в кавычках своего языка
export async function fetched(path) { // словарь на плохой связи: ещё две попытки, иначе книга внезапно заговорит по-русски
  for (let n = 0; ; n++) try { const r = await fetch(path); if (r.ok) return await r.json(); throw Object.assign(new Error(path + " " + r.status), { none: r.status === 404 }); } catch (e) { if (e.none || n > 1 || navigator.onLine === false) throw e; await new Promise(f => setTimeout(f, 400 * 3 ** n)); }
}
export async function speak(lang) { // переключить язык; словаря нет, остаёмся на русском
  if (lang === "ru") { words = null; tongue = "ru"; } else { words = await fetched(`lang/${lang}.json`); tongue = lang; }
  rules = new Intl.PluralRules(tongue); document.documentElement.lang = tongue === "zh" ? "zh-Hans" : tongue;
}
/* ---------- Какой язык ---------- */
export function wanted() { // выбор читателя, потом язык телефона. Кто уже пользовался полкой по-русски, у того она русской и останется
  try { const s = localStorage.getItem("lang"); if (Object.hasOwn(LANGS, s)) return s; if (localStorage.getItem("shelf")) return "ru"; } catch { /* память закрыта */ }
  for (const l of navigator.languages || [navigator.language || "ru"]) { const k = l.slice(0, 2).toLowerCase(); if (READY.includes(k)) return k; if (/^(uk|be|kk|ky|uz|tg|tt|hy|az)$/.test(k)) return "ru"; } return READY.includes("en") ? "en" : "ru";
}
/* ---------- Слова на схемах: где можно перенести ---------- */
const kept = new Set(); let whole = null; // имена героев по-китайски: внутри них строку не рвём, только после точки между именем и отчеством
const seg = () => new Intl.Segmenter("zh", { granularity: "word" }), clip = s => (whole ? s.split(whole) : [s]).flatMap((x, i) => i % 2 ? [x] : x ? [...seg().segment(x)].map(y => y.segment) : []).reduce((o, w) => (/^[·，。、）”]/.test(w) && o.length ? o.push(o.pop() + w) : o.push(w), o), []);
export const glue = () => tongue === "zh" ? "" : " ";
export const bits = s => tongue === "zh" && /\p{Script=Han}/u.test(s) ? clip(s) : s.split(" "); // по-китайски пробелов нет
export function folds(s, n, min = 0) { // строки не длиннее n знаков; иероглиф шириной в две буквы
  const out = [], han = tongue === "zh" && /\p{Script=Han}/u.test(s), g = han ? "" : " ", top = han ? Math.ceil(n / 2) + 1 : n; for (const w of bits(String(s))) out.length && w.length > min && (out.at(-1) + g + w).length < top ? out.push(out.pop() + g + w) : out.push(w); return out;
}
/* ---------- Слова карты ---------- */
export const mark = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0; return "w" + h.toString(36); }; // отпечаток русской строки: строка изменилась, и старый перевод к ней уже не подойдёт
const CY = /[А-Яа-яЁё]/, KEEP = new Set(["alias", "search", "id", "bg", "quotes"]);
export function dress(map, dict) { // карта на языке читателя. Факты, сроки и порядок остаются от исходной, меняются только слова
  if (!dict) return map; let miss = 0; const say = (s, who) => { const w = (who && dict[mark(s + "@" + who)]) ?? dict[mark(s)]; if (w == null) { miss++; return s; } return w; }, has = map.lang && map.lang !== "ru" ? /\p{L}/u : CY;
  const walk = (v, who) => { if (typeof v === "string") return has.test(v) ? say(v, who) : v; if (Array.isArray(v)) return v.map(x => walk(x, who)); if (!v || typeof v !== "object") return v; const own = v.a && v.b && v.type ? v.a + "+" + v.b : v.names ? v.id : who, o = {}; for (const [k, x] of Object.entries(v)) o[k] = KEEP.has(k) ? x : walk(x, own); if (v.say) { o.ru = v.say; o.said = v.text; } return o; };
  const out = walk(map); if (tongue === "zh") { for (const x of (out.people || []).flatMap(p => p.names.flatMap(n => [n.name, n.short])).join("·").match(/\p{Script=Han}{3,}/gu) || []) kept.add(x); if (kept.size) whole = new RegExp(`(${[...kept].sort((a, b) => b.length - a.length).join("|")})`, "u"); } out.raw = map; out.miss = miss; return out;
}
if (typeof document !== "undefined" && typeof localStorage !== "undefined") { const l = wanted(); if (l !== "ru") try { localStorage.setItem("lang", l); await speak(l); /* запоминаем сразу: дальше полка уже не новая, и без этого она заговорила бы по-русски */ } catch { /* словарь не скачался: читаем по-русски */ } }
