// Переносы. Где браузер умеет сам, не мешаем. Русские слова иначе делим по слогам: правила П. Христова, известные ещё по «Хыпхенации».
const G = "[аеёиоуыэюяіїє]", C = "[бвгґджзклмнпрстфхцчшщ]", X = "[йьъ]", L = "[а-яёіїєґ]", re = s => new RegExp(s, "gi");
const RULES = [`(${X})(${L}${L})`, `(${G})(${G}${L})`, `(${G}${C})(${C}${G})`, `(${C}${G})(${C}${G})`, `(${G}${C})(${C}${C}${G})`, `(${G}${C}${C})(${C}${C}${G})`].map(re);
const word = /[а-яёіїєґ]{5,}/gi, known = {};
export const split = w => { let s = w; for (const r of RULES) s = s.replace(r, "$1\u00ad$2").replace(r, "$1\u00ad$2"); return s.replace(/^(.)\u00ad/, "$1").replace(/\u00ad(.)$/, "$1"); };
export function native(lang) { // проверяем делом: длинное слово в узкой колонке
  const l = (lang || "ru").slice(0, 2).toLowerCase(); if (!/^(ru|uk|be|bg)$/.test(l)) return true; if (l in known) return known[l];
  const d = document.createElement("div"); d.lang = l; d.style.cssText = "position:absolute;visibility:hidden;width:6em;font:16px/20px serif;overflow-wrap:normal;word-break:normal;hyphens:auto;-webkit-hyphens:auto"; d.textContent = "достопримечательностями"; document.body.append(d); known[l] = d.offsetHeight > 25; d.remove(); return known[l];
}
export function hyphenate(el) { const w = document.createTreeWalker(el, 4, n => n.parentElement.closest("h1,h2,h3,pre,code") ? 2 : 1), list = []; while (w.nextNode()) list.push(w.currentNode); for (const n of list) if (word.test(n.data)) { word.lastIndex = 0; n.data = n.data.replace(word, split); } word.lastIndex = 0; }
