// Все надписи приложения проходят через t(): ключ это сама русская фраза. Для русского словарь не нужен, для других языков лежит в lang/<язык>.json.
// t("Страница {n} из {m}", { n, m }); tn(5, "страница", "страницы", "страниц") → «5 страниц».
let words = null, rules = new Intl.PluralRules("ru"); export let tongue = "ru";
const fill = (s, o) => o ? s.replace(/\{(\w+)\}/g, (m, k) => k in o ? String(o[k]) : m) : s;
export const t = (s, o) => fill(words?.[s] ?? s, o);
const RU = { one: 0, few: 1, many: 2, other: 1 };
export const form = (n, ...f) => { const own = words?.[f.join("|")], k = rules.select(n); return own ? own[k] ?? own.other : f[RU[k]] ?? f[1]; };
export const tn = (n, ...f) => `${num(n)} ${form(n, ...f)}`;
export const num = n => Number(n).toLocaleString(tongue);
export async function speak(lang) { // переключить язык; словаря нет, остаёмся на русском
  if (lang === "ru") { words = null; tongue = "ru"; } else { const r = await fetch(`lang/${lang}.json`); if (!r.ok) throw new Error("lang " + lang); words = await r.json(); tongue = lang; }
  rules = new Intl.PluralRules(tongue); document.documentElement.lang = tongue;
}
