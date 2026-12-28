// PDF рисует открытая библиотека Mozilla PDF.js (Apache 2.0). Здесь мостик к ней и извлечение голого текста.
import { Sorry } from "../sorry.js";
import { bounds } from "../pages.js";
import { words } from "./xml.js";
let lib = null; const HERE = new URL("../../../vendor/pdfjs/", import.meta.url).href;
const pdfjs = () => lib ||= import("../../../vendor/pdfjs/pdf.min.mjs").then(m => { m.GlobalWorkerOptions.workerSrc = HERE + "pdf.worker.min.mjs"; return m; }).catch(e => { lib = null; throw e; });
export async function openPDF(blob, password) {
  const P = await pdfjs(); let doc;
  try { doc = await P.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), password, isEvalSupported: false, enableXfa: false, useSystemFonts: true, cMapUrl: HERE + "cmaps/", cMapPacked: true, standardFontDataUrl: HERE + "standard_fonts/", wasmUrl: HERE + "wasm/" }).promise; } catch (e) { throw e?.name === "PasswordException" ? new Sorry("password", password != null) : new Sorry("broken"); }
  const page = n => doc.getPage(n + 1); let queue = Promise.resolve();
  const render = (n, k) => { const job = queue.catch(() => {}).then(async () => { const p = await page(n), v = p.getViewport({ scale: k }), c = document.createElement("canvas"); c.width = Math.ceil(v.width); c.height = Math.ceil(v.height); await p.render({ canvas: c, canvasContext: c.getContext("2d"), viewport: v, background: "#fff" }).promise; return c; }); queue = job; return job; };
  return { doc, count: doc.numPages, render,
    async sizes() { const out = []; for (let n = 0; n < doc.numPages; n++) { const v = (await page(n)).getViewport({ scale: 1 }); out.push([Math.round(v.width), Math.round(v.height)]); } return out; },
    async margins(n) { const c = await render(n, .5); return bounds(c, c.width, c.height); },
    async words(n, k) { const p = await page(n), v = p.getViewport({ scale: k }), box = document.createElement("div"); box.style.setProperty("--total-scale-factor", k); box.style.setProperty("--scale-factor", k); await new P.TextLayer({ textContentSource: await p.getTextContent(), container: box, viewport: v }).render(); return box; },
    async pageText(n) { const c = await (await page(n)).getTextContent(); let s = ""; for (const i of c.items) { if (i.str) s += i.str; if (i.hasEOL) s = /[\p{L}]-$/u.test(s) ? s.slice(0, -1) : s + " "; } return s.replace(/\s+/g, " "); },
    async outline() { const out = [], walk = async (l, level) => { for (const x of l || []) { try { const d = typeof x.dest === "string" ? await doc.getDestination(x.dest) : x.dest; if (d?.[0]) out.push({ t: words({ textContent: x.title }), at: typeof d[0] === "number" ? d[0] : await doc.getPageIndex(d[0]), level }); } catch { /* пункт никуда не ведёт */ } await walk(x.items, level + 1); } }; await walk(await doc.getOutline().catch(() => null), 0); return out; },
    async meta() { const m = await doc.getMetadata().catch(() => null), i = m?.info || {}; return { title: i.Title || "", author: i.Author || "", lang: i.Language || "" }; },
    async text(say) { // строки по местам на листе → абзацы
      const out = []; for (let n = 0; n < doc.numPages; n++) { const p = await page(n), c = await p.getTextContent(), rows = []; let row = null; for (const i of c.items) { if (!i.str && !i.hasEOL) continue; const y = i.transform[5], x = i.transform[4], h = i.height || 10; if (row && Math.abs(row.y - y) < h * .5) { if (x - row.end > h * .2 && !/\s$/.test(row.s)) row.s += " "; row.s += i.str; row.end = x + i.width; } else if (i.str.trim()) { row = { y, x, h, s: i.str, end: x + i.width }; rows.push(row); } if (i.hasEOL) row = null; }
        const v = p.getViewport({ scale: 1 }).height; out.push(rows.filter(r => !(/^\s*[-–—]?\s*\d{1,4}\s*[-–—]?\s*$/.test(r.s) && (r.y < v * .09 || r.y > v * .91)))); say?.((n + 1) / doc.numPages); if (n % 8 === 0) await new Promise(r => setTimeout(r)); p.cleanup(); }
      const firsts = {}; for (const r of out) for (const e of [r[0], r.at(-1)]) if (e) { const k = e.s.replace(/\d+/g, "#").trim(); firsts[k] = (firsts[k] || 0) + 1; } return out.map(r => r.filter((e, i) => !((i === 0 || i === r.length - 1) && firsts[e.s.replace(/\d+/g, "#").trim()] > Math.max(3, out.length * .15)))); },
    close() { queue = Promise.resolve(); doc.loadingTask?.destroy?.(); } };
}
export async function asText(pdf, name, say) { // PDF → обычная книга, чтобы читать с телефона без увеличения
  const pages = await pdf.text(say), all = pages.flat(); if (all.reduce((n, r) => n + r.s.trim().length, 0) < 60) throw new Sorry("notext");
  const med = a => a.sort((x, y) => x - y)[a.length >> 1] || 0, size = med(all.map(r => Math.round(r.h * 2) / 2)), left = med(all.map(r => Math.round(r.x))), right = med(all.map(r => Math.round(r.end))), step = med(pages.flatMap(p => p.slice(1).map((r, i) => Math.round(p[i].y - r.y)).filter(d => d > 0)));
  const out = document.implementation.createHTMLDocument(""), outline = await pdf.outline(), sections = [], toc = []; let par = null, prev = null, box = null;
  pages.forEach((rows, n) => { const heads = outline.filter(o => o.at === n), fresh = !box || heads.length; if (fresh) { box = out.createElement("div"); sections.push({ root: box, base: "", key: "g" + sections.length, name: heads[0]?.t || "" }); for (const h of heads) toc.push({ t: h.t, to: `g${sections.length - 1}#`, level: h.level }); par = null; }
    const mark = out.createElement("a"); mark.id = "pg" + n; (par || box).append(mark);
    rows.forEach((r, i) => { const s = r.s.replace(/\s+/g, " ").trim(); if (!s) return; const big = r.h > size * 1.18, gap = i && prev ? prev.y - r.y : 0, cut = !par || big !== par.big || r.x > left + size * .8 && Math.abs((prev?.x ?? left) - r.x) > size * .5 || gap > step * 1.6 || (prev && prev.end < right - size * 4 && /[.!?…:»"”)]$/.test(prev.s.trim())); if (cut) { const e = out.createElement(big ? "h3" : "p"); if (!par && !box.childNodes.length) box.append(mark); box.append(e); e.append(s); par = e; par.big = big; } else { const l = par.lastChild; if (l?.nodeType === 3 && /[\p{L}][-\u00ad]$/u.test(l.data) && /^\p{Ll}/u.test(s)) { l.data = l.data.slice(0, -1); par.append(s); } else par.append(" " + s); } prev = r; }); });
  return { meta: { title: name }, css: [], sections, toc: [...toc, ...pages.map((_, n) => ({ t: "\u0001" + n, to: `${sections.find((x, i) => x.root.querySelector(`#pg${n}`))?.key}#pg${n}`, level: 9 }))], asset: () => null, link: () => null };
}
