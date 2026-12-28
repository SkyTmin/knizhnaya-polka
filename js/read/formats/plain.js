// Простой текст, Markdown и обычные веб-страницы.
import { html, words } from "./xml.js";
import { toText } from "../letters.js";
import { Sorry } from "../sorry.js";

const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const HEAD = /^\s{0,40}((часть|глава|книга|том|раздел|пролог|эпилог|предисловие|послесловие|введение|заключение|chapter|part|book|prologue|epilogue|introduction|kapitel|chapitre|capítulo|capitolo|bölüm)(\s+[\divxlcdm]+|\s+[а-яёa-z]+(ая|ый|ой|ий|ья|ое)?)?[.:]?(\s.{0,70})?|[ivxlcdm]{1,7}\.?|\d{1,3}\.?|第.{1,8}[章回节卷部])\s*$/iu;
export function book(text, name = "") { // общий путь для всех форматов, где есть только голые слова
  text = text.replace(/\r\n?/g, "\n").replace(/\f/g, "\n\n").replace(/\u0000/g, ""); if (!text.trim()) throw new Sorry("notext");
  const lines = text.split("\n"), full = lines.filter(l => l.trim()), blank = lines.length - full.length, avg = full.reduce((n, l) => n + l.length, 0) / (full.length || 1), long = full.filter(l => l.length > 90).length / (full.length || 1);
  let paras; // строки бывают разные: абзац на строку, абзацы через пустую строку или «столбик» с переносом каждой строки
  if (long > .25 || blank < full.length * .02 && avg > 75 && !full.some(l => /^\s{2,}/.test(l))) paras = lines.map(l => l.trim()).filter(Boolean);
  else if (full.filter(l => /^(\s{2,}|\t)/.test(l)).length > full.length * .08 && blank < full.length * .5) { paras = []; for (const l of lines) { if (!l.trim()) { paras.push(""); continue; } if (/^(\s{2,}|\t)/.test(l) || !paras.length || !paras.at(-1) || HEAD.test(l)) paras.push(l.trim()); else paras[paras.length - 1] = glue(paras.at(-1), l.trim()); } paras = paras.filter(Boolean); }
  else if (blank > full.length * .05) paras = text.split(/\n\s*\n/).flatMap(b => { const r = b.split("\n").map(l => l.trim()).filter(Boolean); if (!r.length) return []; const verse = r.length > 1 && r.every(l => l.length < 46) && r.filter(l => /^[A-ZА-ЯЁ«"—–-]/.test(l)).length > r.length * .8; return verse ? [r] : [r.reduce(glue)]; });
  else paras = lines.map(l => l.trim()).filter(Boolean);
  const out = document.implementation.createHTMLDocument(""), sections = [], toc = []; let box = null, k = 0, size = 0;
  const start = () => { box = out.createElement("div"); sections.push({ root: box, base: "", key: "p" + k++ }); size = 0; }; start();
  const isHead = p => typeof p === "string" && p.length < 90 && HEAD.test(p) && !/[,;]$/.test(p), many = paras.filter(isHead).length; let last = -9;
  paras.forEach((p, i) => { const h = isHead(p) && many > 1 && many < paras.length * .3; if (h) { if (size > 200 && last !== i - 1) start(); const e = out.createElement(last === i - 1 ? "h3" : "h2"); e.textContent = p; box.append(e); if (last === i - 1 && toc.length) toc.at(-1).t += ". " + p; else { toc.push({ t: p, to: `p${k - 1}#`, level: 0 }); sections.at(-1).name = p; } last = i; return; }
    const e = out.createElement("p"); if (Array.isArray(p)) { e.className = "v"; p.forEach((l, j) => { if (j) e.append(out.createElement("br")); e.append(l); }); size += p.join("").length; } else { e.textContent = /^([*✱⁂•~—–-]\s*){1,7}$/.test(p) ? "* * *" : p; if (e.textContent === "* * *") e.className = "stars"; size += p.length; } box.append(e); });
  return { meta: { title: name, author: "", lang: "" }, cover: null, css: [{ text: ".v{text-indent:0;margin-top:.6em;margin-bottom:.6em;margin-left:1.5em}.stars{text-align:center;text-indent:0;margin-top:1em;margin-bottom:1em}h2,h3{text-align:center;margin-top:1.6em;margin-bottom:1em}", base: "" }], sections, toc, asset: () => null, link: () => null };
}
const glue = (a, b) => /[а-яёa-z]-$/i.test(a) && /^[а-яёa-z]/.test(b) ? a.slice(0, -1) + b : a + " " + b;
export const txt = (bytes, name) => book(toText(bytes), name);

export function page(bytes, name, str) { // сохранённая веб-страница
  str ??= toText(bytes, String.fromCharCode(...bytes.subarray(0, 2000)).match(/charset=["']?([\w-]+)/i)?.[1]); const d = html(str); for (const e of d.querySelectorAll("nav,footer,aside,[hidden],[aria-hidden=true]")) e.remove();
  const art = [...d.querySelectorAll("article,main")].sort((a, b) => b.textContent.length - a.textContent.length)[0], root = art && art.textContent.length > d.body.textContent.length * .5 ? art : d.body, toc = [];
  root.querySelectorAll("h1,h2,h3").forEach((h, i) => { if (!h.id) h.id = "h" + i; toc.push({ t: words(h), to: `h#${h.id}`, level: +h.localName[1] - 1 }); }); if (!words(root) && !root.querySelector("img")) throw new Sorry("notext");
  const g = n => d.querySelector(`meta[name="${n}" i],meta[property="${n}" i]`)?.getAttribute("content") || ""; const css = [...d.querySelectorAll("style")].map(s => ({ text: s.textContent, base: "" }));
  return { meta: { title: g("og:title") || g("dc.title") || words(d.querySelector("title")) || words(d.querySelector("h1")) || name, author: g("author") || g("dc.creator"), lang: d.documentElement.lang || "" }, cover: null, css, sections: [{ root, base: "", key: "h" }], toc: toc.length > 1 ? toc : [], asset: src => /^data:/.test(src) ? fetch(src).then(r => r.blob()) : null, link: h => /^(https?|mailto):/i.test(h) ? { out: h } : h.startsWith("#") ? { to: `h${h}` } : null };
}
export function md(bytes, name, str) { // Markdown: заголовки, списки, цитаты, код, таблицы, ссылки
  str ??= toText(bytes); str = str.replace(/\r\n?/g, "\n").replace(/^---\n[^]*?\n---\n/, "");
  const defs = {}, notes = {}; str = str.replace(/^\[\^([^\]]+)\]:\s*(.+(?:\n {2,}.+)*)/gm, (m, k, v) => { notes[k] = v; return ""; }).replace(/^\[([^\]]+)\]:\s*(\S+).*$/gm, (m, k, u) => { defs[k.toLowerCase()] = u; return ""; });
  const run = s => { const code = []; s = esc(s.replace(/(`+)(.+?)\1/g, (m, q, c) => `\u0001${code.push(c) - 1}\u0001`)); const link = (txt, u) => `<a href="${u}">${txt}</a>`;
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g, '<img alt="$1" src="$2">').replace(/\[\^([^\]]+)\]/g, (m, k) => notes[k] ? `<sup><a role="doc-noteref" href="#fn-${k}">${k}</a></sup>` : m).replace(/\[([^\]]+)\]\(([^)\s]+)[^)]*\)/g, (m, a, u) => link(a, u)).replace(/\[([^\]]+)\]\[([^\]]*)\]/g, (m, a, k) => defs[(k || a).toLowerCase()] ? link(a, defs[(k || a).toLowerCase()]) : m).replace(/&lt;(https?:[^\s&]+)&gt;/g, (m, u) => link(u, u))
      .replace(/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g, "<strong>$2</strong>").replace(/(?<![\w*])\*(?=\S)(.+?)(?<=\S)\*(?!\w)/g, "<em>$1</em>").replace(/(?<![\p{L}\d_])_(?=\S)(.+?)(?<=\S)_(?![\p{L}\d_])/gu, "<em>$1</em>").replace(/~~(.+?)~~/g, "<s>$1</s>").replace(/ {2,}\n|\\\n/g, "<br>").replace(/\\([\\`*_{}[\]()#+.!-])/g, "$1");
    return s.replace(/\u0001(\d+)\u0001/g, (m, i) => `<code>${esc(code[i])}</code>`); };
  const blocks = lines => { let o = ""; for (let i = 0; i < lines.length;) { const l = lines[i]; let m; if (!l.trim()) { i++; continue; }
    if ((m = l.match(/^(```|~~~)/))) { const c = []; for (i++; i < lines.length && !lines[i].startsWith(m[1]); i++) c.push(lines[i]); i++; o += `<pre><code>${esc(c.join("\n"))}</code></pre>`; continue; }
    if ((m = l.match(/^(#{1,6})\s+(.*?)\s*#*$/))) { o += `<h${m[1].length}>${run(m[2])}</h${m[1].length}>`; i++; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { o += "<hr>"; i++; continue; }
    if (/^>/.test(l)) { const q = []; while (i < lines.length && (/^>/.test(lines[i]) || (lines[i].trim() && q.length))) q.push(lines[i++].replace(/^>\s?/, "")); o += `<blockquote>${blocks(q)}</blockquote>`; continue; }
    if ((m = l.match(/^(\s*)([-*+]|\d+[.)])\s+/))) { const num = /\d/.test(m[2]), items = [], pad = m[1].length; while (i < lines.length) { const x = lines[i].match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/); if (x && x[1].length <= pad + 1 && /\d/.test(x[2]) === num) { items.push([x[3]]); i++; } else if (!lines[i].trim() ? /^\s{2,}\S/.test(lines[i + 1] || "") : /^\s{2,}/.test(lines[i])) items.at(-1).push(lines[i++].replace(/^\s{2,4}/, "")); else if (lines[i].trim() && !/^(#|>|```)/.test(lines[i]) && lines[i - 1]?.trim() && !x) items.at(-1).push(lines[i++]); else break; } o += `<${num ? "ol" : "ul"}>${items.map(t => `<li>${t.length > 1 ? blocks(t).replace(/^<p>([^]*?)<\/p>/, "$1") : run(t[0])}</li>`).join("")}</${num ? "ol" : "ul"}>`; continue; }
    if (/\|/.test(l) && /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/.test(lines[i + 1] || "")) { const cells = s => s.trim().replace(/^\||\|$/g, "").split("|").map(c => run(c.trim())); let t = `<tr>${cells(l).map(c => `<th>${c}</th>`).join("")}</tr>`; for (i += 2; i < lines.length && /\|/.test(lines[i]); i++) t += `<tr>${cells(lines[i]).map(c => `<td>${c}</td>`).join("")}</tr>`; o += `<table>${t}</table>`; continue; }
    const p = [l]; i++; if (/^(=+|-+)\s*$/.test(lines[i] || "")) { o += /^=/.test(lines[i]) ? `<h1>${run(l)}</h1>` : `<h2>${run(l)}</h2>`; i++; continue; } while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|>|```|~~~|\s*([-*+]|\d+[.)])\s)/.test(lines[i])) p.push(lines[i++]); o += `<p>${run(p.join("\n"))}</p>`; } return o; };
  let h = blocks(str.split("\n")); const ks = Object.keys(notes); if (ks.length) h += `<hr>${ks.map(k => `<div id="fn-${esc(k)}">${run(`${k}. ${notes[k]}`)}</div>`).join("")}`; return page(null, name, `<body>${h}</body>`);
}
