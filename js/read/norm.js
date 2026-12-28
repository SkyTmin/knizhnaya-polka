// Любой формат приводим к одному виду: куски чистой вёрстки по порядку, картинки, содержание и точное место каждого знака.
// Место в книге это номер знака от начала. Он не зависит от шрифта, экрана и формата файла.
import { clean, css } from "./clean.js";
import { Sorry } from "./sorry.js";
export const VERSION = 1;
const LIMIT = 90000, MIN = 30000;

export async function measure(blob) { // размер картинки нужен заранее, иначе страницы будут прыгать
  try { const b = await createImageBitmap(blob); const r = { w: b.width, h: b.height }; b.close(); return r.w && r.h ? r : null; } catch { /* svg и редкие виды */ }
  const url = URL.createObjectURL(blob); try { const i = new Image(); i.src = url; await i.decode(); return { w: i.naturalWidth || 600, h: i.naturalHeight || 600 }; } catch { return null; } finally { URL.revokeObjectURL(url); }
}
const MAGIC = [[/^\x89PNG/, "image/png"], [/^\xff\xd8/, "image/jpeg"], [/^GIF8/, "image/gif"], [/^RIFF....WEBP/s, "image/webp"], [/^BM/, "image/bmp"], [/^\s*(<\?xml[^>]*>\s*)?(<!--[^]*?-->\s*)?(<!DOCTYPE svg[^>]*>\s*)?<svg/, "image/svg+xml"], [/^....ftypavi/s, "image/avif"]];
export const typed = async blob => { const h = String.fromCharCode(...new Uint8Array(await blob.slice(0, 200).arrayBuffer())), m = MAGIC.find(x => x[0].test(h)); return m ? new Blob([blob], { type: m[1] }) : null; };

const len = n => n.textContent.length, heading = n => n.nodeType === 1 && (/^h[1-3]$/.test(n.localName) || (/^(div|section|header)$/.test(n.localName) && n.firstElementChild && heading(n.firstElementChild)));
function split(root) { // очень длинные главы режем по заголовкам или между абзацами
  if (len(root) <= LIMIT) return [root];
  const out = []; let piece = null, n = 0, chain = [];
  const open = () => { piece = root.cloneNode(false); n = 0; chain = []; out.push(piece); }; open();
  const spot = path => { let i = 0; while (i < chain.length && i < path.length && chain[i].of === path[i]) i++; chain.length = i; let at = i ? chain[i - 1].el : piece; for (; i < path.length; i++) { const el = path[i].cloneNode(false); at.append(el); chain.push({ of: path[i], el }); at = el; } return at; };
  const walk = (node, path) => { for (const k of [...node.childNodes]) { const l = len(k);
    if (l > LIMIT / 2 && k.nodeType === 1 && k.children.length > 1 && !/^(p|table|pre)$/.test(k.localName)) { walk(k, [...path, k]); continue; }
    if (n && (n + l > LIMIT || (n > MIN && heading(k)))) open();
    spot(path).append(k); n += l; } };
  walk(root, []); return out.filter(p => p.childNodes.length);
}

/* raw: { meta, cover, css: [{text, base}], sections: [{root, base, key, name, note}], toc: [{t, to, level}], asset(адрес, base) → Blob, link(адрес, base) → {to: "ключ#id"} | {out} }
   save: { asset(ключ, blob), part(номер, {html}) }   say(доля): сколько готово */
export async function normalize(raw, save, say = () => {}) {
  const keys = new Map(), wanted = new Set(raw.toc?.map(x => x.to)), links = [], parts = [], marks = new Map(); let count = 0;
  const image = async (src, base) => { const id = `${base || ""}|${src}`; if (keys.has(id)) return keys.get(id);
    let got = null; try { const b = await raw.asset(src, base), blob = b && await typed(b); if (blob) { const m = blob.size && await measure(blob); if (m) { const key = "a" + ++count; await save.asset(key, blob); got = { key, ...m }; } } } catch (e) { if (e?.name === "QuotaExceededError") throw e; }
    keys.set(id, got); return got; };
  // какие места нужны ссылкам, узнаём заранее, чтобы не помечать всё подряд
  for (const s of raw.sections) for (const a of s.root.querySelectorAll?.("a") || []) { const h = a.getAttribute("href") || a.getAttribute("xlink:href") || a.getAttributeNS("http://www.w3.org/1999/xlink", "href"), l = h && raw.link?.(h, s.base); if (l?.to) wanted.add(l.to); }
  const styled = new Set(raw.css?.flatMap(c => [...c.text.matchAll(/#(-?[_a-zA-Z][\w-]*)(?=[^;}]*\{)/g)].map(m => m[1])) || []);
  let at = 0; const box = document.createElement("template");
  for (const [i, s] of raw.sections.entries()) {
    const root = await clean(s.root, { styled, img: src => image(src, s.base), link: h => raw.link?.(h, s.base), id: id => wanted.has(`${s.key}#${id}`) ? `${s.key}#${id}` : null,
      svg: async svg => { try { const b = new Blob([new XMLSerializer().serializeToString(svg)], { type: "image/svg+xml" }), m = await measure(b); if (!m) return null; const key = "a" + ++count; await save.asset(key, b); return { key, ...m }; } catch { return null; } } });
    box.innerHTML = root.outerHTML; const whole = box.content.firstElementChild; marks.set(`${s.key}#`, at); // через строку: браузер потом прочтёт её точно так же
    if (!whole || (!len(whole).valueOf() && !whole.querySelector("img,hr"))) { for (const m of whole?.querySelectorAll("[data-i]") || []) marks.set(m.dataset.i, at); continue; }
    if (!whole.textContent.trim() && !whole.querySelector("img")) { for (const m of whole.querySelectorAll("[data-i]")) marks.set(m.dataset.i, at); continue; }
    for (const [k, p] of split(whole).entries()) {
      box.innerHTML = p.outerHTML; const el = box.content.firstElementChild, w = document.createTreeWalker(el, 5); let n = 0; const gone = [];
      while (w.nextNode()) { const x = w.currentNode; if (x.nodeType === 3) n += x.data.length; else if (x.dataset.i) { marks.set(x.dataset.i, at + n); gone.push(x); } }
      gone.forEach(x => x.remove()); el.normalize(); parts.push({ start: at, len: n, brk: k ? 0 : 1, note: s.note ? 1 : 0, name: k ? "" : s.name || "", html: el.outerHTML }); at += n;
    }
    say((i + 1) / raw.sections.length); await new Promise(r => setTimeout(r)); // даём экрану перерисоваться
  }
  if (!parts.length || !(at || count)) throw new Sorry("notext");
  for (const [n, p] of parts.entries()) { await save.part(n, { html: p.html.replace(/data-l="([^"]*)"/g, (m, k) => { const key = k.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&nbsp;", "\u00a0"), v = marks.get(key) ?? marks.get(key.replace(/#.*$/, "#")); return v == null ? "" : `data-to="${v}"`; }) }); delete p.html; }
  const fonts = { key: "bk-", list: [] }; let style = ""; for (const c of raw.css || []) { const had = fonts.list.length; style += css(c.text, "#read .bk", fonts); for (const f of fonts.list.slice(had)) f.base = c.base; }
  const faces = []; for (const f of fonts.list.slice(0, 24)) try { const b = await raw.asset(f.src, f.base); if (b?.size && b.size < 6e6) { const key = "f" + (faces.length + 1); await save.asset(key, b); faces.push({ key, name: "bk-" + f.name, weight: f.weight, style: f.style }); } } catch { /* шрифт не прочёлся, будет обычный */ }
  let toc = (raw.toc || []).map(x => ({ t: x.t.replace(/\s+/g, " ").trim().slice(0, 200), at: marks.get(x.to) ?? marks.get(x.to.replace(/#.*$/, "#")), level: x.level || 0 })).filter(x => x.t && x.at != null);
  if (!toc.length) toc = parts.filter(p => p.name).map(p => ({ t: p.name, at: p.start, level: 0 }));
  return { chars: at, parts, toc, css: style, faces, pics: count, norm: VERSION };
}

/* ---------- Место в тексте ---------- */
// Мягкие переносы, которые читалка вставляет для красоты, за знаки не считаются.
const books = new WeakMap(), SOFT = "\u00ad";
export function index(el) { let x = books.get(el); if (x) return x; const w = document.createTreeWalker(el, 4), nodes = [], starts = [], soft = []; let n = 0, k; while ((k = w.nextNode())) { if (!k.data) continue; const h = k.data.includes(SOFT) ? k.data.split(SOFT).length - 1 : 0; nodes.push(k); starts.push(n); soft.push(h); n += k.data.length - h; } x = { nodes, starts, soft, len: n, of: new Map(nodes.map((v, i) => [v, i])) }; books.set(el, x); return x; }
const real = (x, i, off) => { if (!x.soft[i]) return off; const d = x.nodes[i].data; let k = 0, n = 0; for (; k < d.length; k++) { if (d[k] === SOFT) continue; if (n++ === off) break; } return k; }; // номер знака → место в строке с переносами
const seat = (x, off) => { let a = 0, b = x.nodes.length - 1; while (a < b) { const m = a + b + 1 >> 1; x.starts[m] <= off ? a = m : b = m - 1; } return a; };
export function rangeAt(el, off, end) { // el: кусок на экране, off: сколько знаков от его начала. Без end отдаёт один знак
  const x = index(el), r = document.createRange(); if (!x.nodes.length) { r.selectNodeContents(el); return r; }
  off = Math.max(0, Math.min(off, x.len - 1)); const i = seat(x, off), k = real(x, i, off - x.starts[i]); r.setStart(x.nodes[i], k);
  if (end == null) { r.setEnd(x.nodes[i], Math.min(x.nodes[i].data.length, k + 1)); return r; }
  end = Math.max(off + 1, Math.min(end, x.len)); const j = seat(x, end - 1); r.setEnd(x.nodes[j], real(x, j, end - 1 - x.starts[j]) + 1); return r;
}
export function offsetOf(el, node, off) {
  const x = index(el); if (node.nodeType !== 3) { const next = node.childNodes[off]; let i; if (next) { i = x.nodes.findIndex(n => next.contains(n) || (next.compareDocumentPosition(n) & 4)); return i < 0 ? x.len : x.starts[i]; } i = x.nodes.findLastIndex(n => node.contains(n) || (node.compareDocumentPosition(n) & 2)); return i < 0 ? 0 : x.starts[i] + x.nodes[i].data.length - x.soft[i]; }
  const i = x.of.get(node); if (i == null) return 0; return x.starts[i] + (x.soft[i] ? node.data.slice(0, off).replaceAll(SOFT, "").length : off);
}
