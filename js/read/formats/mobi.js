// MOBI, AZW, AZW3, PRC. Сами записи разбирает открытая библиотека foliate-js (MIT), а дальше всё идёт нашим путём.
import { MOBI } from "../../../vendor/foliate/mobi.js";
import { unzlibSync } from "../../../vendor/fflate/fflate.js";
import { html, words } from "./xml.js";
import { Sorry } from "../sorry.js";

export async function read(file) {
  const h = new DataView(await file.slice(0, 86).arrayBuffer()), first = h.getUint32(78), rec = new DataView(await file.slice(first, first + 40).arrayBuffer());
  if (rec.getUint16(12)) throw new Sorry("locked");
  let book; try { book = await new MOBI({ unzlib: unzlibSync }).open(file); } catch (e) { throw e instanceof Sorry ? e : new Sorry("broken"); }
  const docs = [], css = [], seen = new Set(), blobs = u => fetch(u).then(r => r.blob());
  for (const s of book.sections) { // библиотека отдаёт страницу, где картинки и стили уже стали временными адресами
    let d; try { d = html(await (await fetch(await s.load())).text()); } catch { docs.push(null); continue; }
    for (const l of d.querySelectorAll("link[href^='blob:']")) { const u = l.getAttribute("href"); if (!seen.has(u)) { seen.add(u); css.push({ text: await (await fetch(u)).text(), base: "" }); } }
    for (const l of d.querySelectorAll("style")) if (!seen.has(l.textContent)) { seen.add(l.textContent); css.push({ text: l.textContent, base: "" }); }
    docs.push(d);
  }
  if (!docs.some(d => d && words(d.body))) throw new Sorry("notext");
  const spots = new Map(); let n = 0; // ссылка → глава и отметка в ней
  const spot = async h => { if (!h || spots.has(h)) return; let v = null; try { const r = await book.resolveHref(h), d = r && docs[r.index]; if (d) { const e = r.anchor?.(d); if (e?.nodeType === 1) { if (!e.id) e.id = "k" + n++; v = `m${r.index}#${e.id}`; } else v = `m${r.index}#`; } } catch { /* ссылка в никуда */ } spots.set(h, v); };
  for (const d of docs) for (const a of d?.querySelectorAll("a[href]") || []) { const x = a.getAttribute("href"); if (/^(filepos|kindle):/.test(x)) await spot(x); }
  const toc = [], walk = async (list, level) => { for (const x of list || []) { await spot(x.href); if (spots.get(x.href)) toc.push({ t: words({ textContent: x.label }), to: spots.get(x.href), level }); await walk(x.subitems, level + 1); } }; await walk(book.toc, 0);
  // страница-оглавление в конце или начале файла: содержание у нас своё, в тексте она не мешает, но и главой не считается
  const m = book.metadata, cover = await Promise.resolve(book.getCover?.()).catch(() => null), one = v => Array.isArray(v) ? v.join(", ") : typeof v === "object" && v ? Object.values(v)[0] : v || "";
  const flip = a => /^[^,]+, [^,]+$/.test(a) ? a.split(", ").reverse().join(" ") : a; // «Достоевский, Фёдор» → «Фёдор Достоевский»
  return { meta: { title: one(m.title), author: (Array.isArray(m.author) ? m.author : [m.author]).filter(Boolean).map(flip).join(", "), lang: one(m.language), about: words(html(one(m.description)).body), year: one(m.published).match?.(/\d{4}/)?.[0] || "", series: "", num: "" },
    cover, css, toc, sections: docs.map((d, i) => d && { root: d.body, base: "", key: "m" + i, name: words(d.querySelector("h1,h2,h3")).slice(0, 120) }).filter(Boolean),
    asset: src => /^(blob|data):/.test(src) ? blobs(src) : null, link: h => /^(https?|mailto):/i.test(h) ? { out: h } : spots.get(h) ? { to: spots.get(h) } : h.startsWith("#") ? null : null, done: () => book.destroy?.() };
}
