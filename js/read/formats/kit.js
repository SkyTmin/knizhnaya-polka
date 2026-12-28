// Общие инструменты разборщиков: сборка глав из одной длинной страницы, старые сжатия, чтение чисел.
import { html, words } from "./xml.js";
import { Sorry } from "../sorry.js";
import { HEAD } from "./plain.js";
export const esc = s => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const view = b => new DataView(b.buffer, b.byteOffset, b.byteLength);
export const latin = b => { let s = ""; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return s; };
export const join = list => { const out = new Uint8Array(list.reduce((n, x) => n + x.length, 0)); let p = 0; for (const x of list) { out.set(x, p); p += x.length; } return out; };
export const bytes = async f => new Uint8Array(await f.arrayBuffer());
const DIV = /^(div|section|article|main|body|center)$/;
const heading = e => /^h[1-6]$/.test(e.localName) && words(e) ? +e.localName[1] : 0;

/* Одна длинная страница → главы. o: { meta, cover, css, asset, link, promote } */
export function chapters(str, o = {}) {
  const d = typeof str === "string" ? html(str) : str; let root = d.body; if (!words(root) && !root.querySelector("img")) throw new Sorry("notext");
  while (root.children.length === 1 && DIV.test(root.firstElementChild.localName) && ![...root.childNodes].some(n => n.nodeType === 3 && n.data.trim())) root = root.firstElementChild;
  if (o.promote !== false && !root.querySelector("h1,h2,h3")) { // заголовков в файле нет: узнаём по словам «Глава первая» и по виду
    const ps = [...root.querySelectorAll("p")], like = ps.filter(p => { const s = words(p); return s && s.length < 90 && HEAD.test(s) && !/[,;]$/.test(s); }); if (like.length > 1 && like.length < ps.length * .3) for (const p of like) { const h = d.createElement("h2"); h.append(...p.childNodes); h.id = p.id; p.replaceWith(h); }
  }
  const all = [...root.querySelectorAll("h1,h2,h3,h4")].filter(h => words(h)), n = {}; for (const h of all) n[heading(h)] = (n[heading(h)] || 0) + 1; const cut = [1, 2, 3].find(l => n[l] > 1) || [1, 2, 3].find(l => n[l]) || 0;
  const sections = [], fresh = () => { const box = d.createElement("div"); sections.push({ root: box, base: o.base || "", key: "c" + sections.length, name: "" }); return box; }; let box = fresh();
  const starts = e => e.nodeType === 1 && (heading(e) && heading(e) <= cut || DIV.test(e.localName) && (e.firstElementChild && starts(e.firstElementChild)));
  for (const k of [...root.childNodes]) { if (cut && starts(k) && [...box.childNodes].some(x => x.nodeType === 1 && !(heading(x) && heading(x) < heading(k)) && (words(x) || x.querySelector("img")))) box = fresh(); box.append(k); }
  const where = new Map(), toc = []; let i = 0; for (const s of sections) { for (const h of s.root.querySelectorAll("h1,h2,h3,h4")) { if (!words(h)) continue; if (!h.id) h.id = "toc" + i++; toc.push({ t: words(h).slice(0, 160), to: `${s.key}#${h.id}`, level: Math.max(0, heading(h) - (cut || 1)) }); if (!s.name && !toc.at(-1).level) s.name = words(h).slice(0, 120); } for (const e of s.root.querySelectorAll("[id],a[name]")) for (const k of [e.id, e.getAttribute("name")]) if (k && !where.has(k)) { where.set(k, s.key); if (!e.id) e.id = k; } }
  if (o.notes?.length) { const b = d.createElement("div"); b.innerHTML = o.notes.map(([id, h]) => `<div id="${id}">${h}</div>`).join(""); for (const [id] of o.notes) where.set(id, "notes"); sections.push({ root: b, base: "", key: "notes", name: "", note: true }); }
  return { meta: o.meta || {}, cover: o.cover || null, css: o.css || [], sections: sections.filter(s => words(s.root) || s.root.querySelector("img")), toc: o.toc ? o.toc.map(x => ({ ...x, to: where.has(x.id) ? `${where.get(x.id)}#${x.id}` : `${sections[0].key}#` })) : toc.length > 1 ? toc : [], asset: o.asset || (() => null),
    link: h => /^(https?|mailto):/i.test(h) ? { out: h } : h.startsWith("#") && where.has(h.slice(1)) ? { to: `${where.get(h.slice(1))}#${h.slice(1)}` } : o.link?.(h) || null };
}
export const LOOK = ".ac{text-align:center;text-indent:0}.ar{text-align:right;text-indent:0}.verse{text-indent:0;margin-left:1.5em}td,th{padding-left:.5em;padding-right:.5em;border-top-style:solid;border-bottom-style:solid;border-left-style:solid;border-right-style:solid;border-top-width:1px;border-bottom-width:1px;border-left-width:1px;border-right-width:1px}table{border-collapse:collapse}h1,h2,h3{text-align:center;margin-top:1.4em;margin-bottom:.8em}";

export function palmdoc(b) { // сжатие старых карманных компьютеров
  const out = []; for (let i = 0; i < b.length;) { const c = b[i++]; if (c >= 1 && c <= 8) { for (let k = 0; k < c && i < b.length; k++) out.push(b[i++]); } else if (c < 0x80) out.push(c); else if (c >= 0xc0) out.push(32, c ^ 0x80); else { const v = c << 8 | b[i++], far = v >> 3 & 0x7ff; let n = (v & 7) + 3; if (!far || far > out.length) continue; while (n--) out.push(out[out.length - far]); } } return Uint8Array.from(out);
}

/* Много страниц и адреса внутри архива → книга. files: [{ path, doc, name }], get(путь) → байты */
export function site({ files, toc = [], meta = {}, cover = null, css = [], get }) {
  const norm = p => p.replace(/\\/g, "/").replace(/^\/+/, "").toLowerCase(), keys = new Map(files.map((f, i) => [norm(f.path), "s" + i])), full = (h, base) => { const r = join2(base, h); return [keys.get(norm(r.path)), r.hash, r.path]; };
  for (const f of files) for (const a of f.doc.querySelectorAll("a[name]:not([id])")) a.id = a.getAttribute("name");
  const all = [...css]; for (const f of files) for (const s of f.doc.querySelectorAll("style")) if (!all.some(c => c.text === s.textContent)) all.push({ text: s.textContent, base: f.path });
  if (!toc.length) for (const f of files) for (const h of f.doc.querySelectorAll("h1,h2,h3")) { const t = words(h); if (!t || toc.length > 400) continue; h.id ||= "h-" + toc.length; toc.push({ t: t.slice(0, 120), href: "/" + f.path.split("/").map(encodeURIComponent).join("/") + "#" + encodeURIComponent(h.id), level: h.localName[1] - 1 }); }
  return { meta, cover, css: all, sections: files.map((f, i) => ({ root: f.doc.body, base: f.path, key: "s" + i, name: (f.name || words(f.doc.querySelector("h1,h2,h3"))).slice(0, 120) })), toc: toc.map(x => { const [k, h] = full(x.href, ""); return k && { t: x.t, to: `${k}#${h}`, level: x.level || 0 }; }).filter(Boolean),
    asset: async (src, base) => { if (/^data:/.test(src)) return (await fetch(src)).blob(); const b = await get(join2(base, src).path); return b ? new Blob([b]) : null; }, link: (h, base) => { if (/^(https?|mailto):/i.test(h)) return { out: h }; if (/^[a-z-]+:/i.test(h)) return null; const [k, id] = full(h, base); return k ? { to: `${k}#${id}` } : null; } };
}
import { join as join2 } from "./xml.js";
