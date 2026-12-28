// Книга с полки, которую можно читать прямо здесь: у старых книг текст лежит рядом с картой. Складываем его в ту же память, что и книги читателя, и дальше читалка у них одна.
import * as vault from "./vault.js";
import { normalize } from "./norm.js";
import { thumb } from "./add.js";
import * as lib from "./library.js";
import { Sorry } from "./sorry.js";
export const homeId = chart => "home-" + chart;
const ROMAN = /^(?=[IVXLC])(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})\.?(\s|$)/;
function heads(paras, chapters, size) { // какие абзацы это заголовки: они короткие и стоят прямо у начала главы
  const h = new Map(); let n = 0; const at = paras.map(p => { const a = n; n += p.length; return a; }); const near = (i, c) => Math.abs(at[i] - c.at * size) < 60; paras.forEach((p, i) => { const s = p.trim(); if (!s || s.length > 90 || /^[—–-]\s/.test(s)) return; const caps = s.length > 2 && s === s.toUpperCase() && /\p{L}/u.test(s), sign = ROMAN.test(s) || /^(глава|часть|эпилог)(\s|$)/i.test(s); if ((sign && s.length < 90 && !/[а-я][.!?…]$/.test(s)) || (caps && !/^[*\s]+$/.test(s)) || (chapters.some(c => near(i, c)) && s.length < 70 && !/[.!?…:,»]$/.test(s) && !/^\p{Ll}/u.test(s))) h.set(i, 1); }); return { h, at };
}
export async function settle(entry, book, art, say = () => {}) { // → id книги в библиотеке
  const id = homeId(entry.id); if (lib.find(id)) return id; const r = await fetch(`books/${entry.id}/text.json`); if (!r.ok) throw new Sorry("broken"); const paras = await r.json(), size = paras.reduce((n, p) => n + p.length, 0), { h, at } = heads(paras, book.chapters, size);
  await vault.erase(id); const root = document.createElement("body"), toc = [], marks = new Map(book.chapters.map((c, k) => { let i = at.findIndex((a, i) => a + paras[i].length > c.at * size + 1 && paras[i]); while (i > 0 && h.has(i - 1)) i--; return [i, [c, k]]; }));
  paras.forEach((p, i) => { if (!p.trim()) return; const el = document.createElement(h.has(i) ? "h2" : /^\*[\s*]*$/.test(p.trim()) ? "h3" : "p"); el.textContent = p; if (marks.has(i)) { const [c] = marks.get(i); el.id = "c" + toc.length; toc.push({ t: c.name, to: `0#${el.id}`, level: 0 }); } root.append(el); });
  const n = await normalize({ sections: [{ root, base: "", key: "0" }], toc, css: [], asset: async () => null }, { asset: async () => {}, part: (k, p) => vault.put("parts", { id, n: k, ...p }) }, say);
  const cover = art ? await paint(art, entry).catch(() => null) : null, now = Date.now(); await vault.put("books", { at: 0, far: 0, kind: "text", ...n, cover, id, home: entry.id, hash: id, format: "txt", name: "", size: size * 2, title: entry.title, author: entry.author, lang: "ru", series: "", num: "", year: book.year || "", about: "", added: now, saved: now }); await lib.load(); return id;
}
async function paint(svg, entry) { // обложка: тот же рисунок, что на полке
  const W = 520, H = 780, c = document.createElement("canvas"), g = c.getContext("2d"); c.width = W; c.height = H; g.fillStyle = entry.spine || "#1d5c3f"; g.fillRect(0, 0, W, H); const box = document.createElement("div"); box.innerHTML = svg; const el = box.firstElementChild; el.setAttribute("xmlns", "http://www.w3.org/2000/svg"); el.setAttribute("width", 1040); el.setAttribute("height", 780); const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(el)], { type: "image/svg+xml" }));
  try { const i = new Image(); i.src = url; await i.decode(); g.drawImage(i, -260, 190, 1040, 780); } finally { URL.revokeObjectURL(url); } g.fillStyle = "#fff8e6"; g.fillRect(0, 0, W, 230); g.fillStyle = "#2b1a1a"; await document.fonts.load('48px "Yeseva One"', "Абв").catch(() => {}); let s = 58, l = []; const wrap = () => { l = []; let x = ""; for (const w of entry.title.split(" ")) { const n = x ? x + " " + w : w; if (g.measureText(n).width > W - 60 && x) { l.push(x); x = w; } else x = n; } l.push(x); }; do { s -= 3; g.font = `${s}px "Yeseva One",Georgia,serif`; wrap(); } while (l.length * s * 1.1 > 120 && s > 20); l.forEach((x, i) => g.fillText(x, 30, 56 + s + i * s * 1.08)); g.font = '600 24px "Golos Text",sans-serif'; g.fillText(entry.author, 30, 208);
  return thumb(await new Promise(r => c.toBlob(r, "image/png")));
}
