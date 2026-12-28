// Приём книги: узнать формат, разобрать, очистить и сложить в память. До последнего шага на полке ничего не появляется, поэтому оборванное добавление не оставит битой книги.
import * as vault from "./vault.js";
import { sniff } from "./sniff.js";
import { openZip } from "./zip.js";
import { normalize, measure, typed } from "./norm.js";
import { Sorry } from "./sorry.js";

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
export async function stamp(file) { // отпечаток файла: по нему узнаём повтор
  const big = file.size > 60e6, part = big ? new Blob([file.slice(0, 8e6), file.slice(-8e6), String(file.size)]) : file; return hex(await crypto.subtle.digest("SHA-256", await part.arrayBuffer())).slice(0, 24);
}
export async function thumb(blob) { // обложка на полке: небольшая, чтобы полка открывалась сразу
  if (!blob?.size) return null; const b = await typed(blob); if (!b) return null; const m = await measure(b); if (!m || m.w < 20 || m.h < 20) return null;
  const url = URL.createObjectURL(b); try { const i = new Image(); i.src = url; await i.decode(); const k = Math.min(1, 520 / m.w, 800 / m.h), c = document.createElement("canvas"); c.width = Math.round(m.w * k); c.height = Math.round(m.h * k); const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height); return await vault.pack(await new Promise(r => c.toBlob(r, "image/jpeg", .85))); } catch { return null; } finally { URL.revokeObjectURL(url); }
}
const bare = n => { let s = n.replace(/\.(fb2|txt|html?)?\.(zip|gz)$/i, "").replace(/\.[a-z\d]{2,5}$/i, "").replace(/_/g, " ").replace(/\s+/g, " ").trim(); return s; };
const poor = t => !t || (t.match(/\?/g) || []).length > t.length * .4 || /^(untitled|unknown|no ?name|без названия|document\d*|microsoft word|cover|title)\b/i.test(t) || /\.(docx?|rtf|indd|qxd|pdf|html?|tex)$/i.test(t);
function named(meta, file) { // названия в файле нет: берём из имени файла, «Автор - Название»
  const f = bare(file.name || ""); let { title = "", author = "" } = meta; title = title.replace(/\s+/g, " ").trim(); if (poor(title)) { const m = f.match(/^(.{3,50}?)\s[-–—]\s(.{2,})$/); if (m && !author) { author = m[1]; title = m[2]; } else title = f || title; } if (/^(unknown|неизвестн\S*|anonymous|noname|admin|user)$/i.test(author.trim()) || (author.match(/\?/g) || []).length > author.length * .4) author = ""; return { ...meta, title: title.slice(0, 300), author: author.replace(/\s+/g, " ").trim().slice(0, 200) };
}
const all = async s => new Uint8Array(await s.file.arrayBuffer());
const parse = { // формат → общий вид
  epub: async s => (await import("./formats/epub.js")).read(s.zip), fb2: async s => (await import("./formats/fb2.js")).read(await all(s)), mobi: async s => (await import("./formats/mobi.js")).read(s.file),
  txt: async s => (await import("./formats/plain.js")).txt(await all(s), bare(s.file.name)), html: async s => (await import("./formats/plain.js")).page(await all(s), bare(s.file.name)), md: async s => (await import("./formats/plain.js")).md(await all(s), bare(s.file.name)),
  rtf: async s => (await import("./formats/rtf.js")).read(await all(s), bare(s.file.name)), docx: async s => (await import("./formats/office.js")).docx(s.zip, bare(s.file.name)), odt: async s => (await import("./formats/office.js")).odt(s.zip), doc: async s => (await import("./formats/office.js")).doc(await all(s)),
  lrf: async s => (await import("./formats/lrf.js")).read(await all(s)), pdb: async s => (await import("./formats/palm.js")).read(await all(s), s.type, bare(s.file.name)), pml: async s => (await import("./formats/old.js")).pmlText(await all(s), null, bare(s.file.name)), pmlz: async s => (await import("./formats/old.js")).pmlz(s.zip, bare(s.file.name)), htmlz: async s => (await import("./formats/old.js")).htmlz(s.zip), txtz: async s => (await import("./formats/old.js")).txtz(s.zip, bare(s.file.name)),
  tcr: async s => (await import("./formats/old.js")).tcr(await all(s), bare(s.file.name)), rb: async s => (await import("./formats/old.js")).rb(await all(s)), snb: async s => (await import("./formats/old.js")).snb(await all(s)),
  lit: async s => (await import("./formats/lit.js")).read(await all(s)), chm: async s => (await import("./formats/chm.js")).read(await all(s), bare(s.file.name)),
};
export const FORMATS = [...Object.keys(parse), "pdf", "djvu", "cbz", "cbr", "cb7", "audio"];
/* o: { say(доля), ask(): пароль или null, id: заново разобрать уже знакомую книгу, keep: прежняя запись } → { id, twin? } | { pack: [файлы] } */
export async function take(file, o = {}) {
  const say = o.say || (() => {}); await vault.open(); const s = await sniff(file); if (s.kind === "pack") return { pack: s.files };
  const hash = await stamp(file), books = await vault.all("books"), twin = !o.id && books.find(b => b.hash === hash && !b.gone); if (twin) return { id: twin.id, twin: true };
  const id = o.id || "my-" + hash.slice(0, 12), e = await vault.room(); if (e && e.all && e.all - e.used < file.size * 2.2 + 3e6) throw new Sorry("full");
  const wipe = async () => { await vault.erase(id); }; if (!o.id) await wipe();
  try {
    if (/^(cbr|cb7)$/.test(s.kind)) { const { repack } = await import("./formats/comic.js"); file = await repack(s.file, x => say(x * .3)); const z = await openZip(file, true), text = z.names.filter(n => /\.(epub|fb2|mobi|azw3|pdf|txt|rtf|docx?|djvu)$/i.test(n)); if (text.length && !z.names.some(n => /\.(jpe?g|png|webp|gif)$/i.test(n))) return { pack: await Promise.all(text.map(async n => new File([await z.bytes(n)], n.split("/").pop()))) }; s.zip = z; s.kind = "cbz"; } // сами читать RAR и 7z каждый раз слишком долго
    let book; if (s.kind === "pdf") book = await pdf(id, s.file, o, say); else if (s.kind === "djvu") book = await djvu(s.file, say); else if (s.kind === "cbz") { const { comic } = await import("./formats/comic.js"); book = await comic(s.zip, say); } else if (s.kind === "audio") { const { audio } = await import("./formats/audio.js"); if (!s.zip) file = s.file; book = await audio(s.file, s.zip, say); } else {
      if (!parse[s.kind]) throw new Sorry("soon"); const raw = await parse[s.kind](s); say(.15);
      if (raw.pages) book = raw.pages; else { const n = await normalize(raw, { asset: async (key, b) => vault.put("assets", { id, key, ...await vault.pack(b) }), part: (n, p) => vault.put("parts", { id, n, ...p }) }, x => say(.15 + x * .8)); book = { kind: "text", ...n, meta: raw.meta, cover: await thumb(await raw.cover) || null }; raw.done?.(); }
      if (!book.cover && book.pics) { const r = await vault.get("assets", [id, "a1"]), b = r && vault.unpack(r), m = b && await measure(b); if (m && m.h > m.w * 1.15 && m.w > 200 && book.parts[0].len < 400) book.cover = await thumb(b); } // первая картинка похожа на обложку
    }
    if (book.first) book.cover = await thumb(book.first); delete book.first; const meta = named(book.meta || {}, file), { meta: _, ...rest } = book, now = Date.now(), old = o.keep || {};
    const rec = { at: 0, far: 0, ...rest, id, hash, format: s.kind, name: file.name || "", size: file.size, title: meta.title || file.name, author: meta.author, lang: (meta.lang || "").slice(0, 12), series: meta.series || "", num: meta.num || "", year: meta.year || "", about: (meta.about || "").slice(0, 3000), rtl: !!meta.rtl, added: now, saved: now, ...old };
    await vault.put("files", { id, name: file.name || "", ...await vault.pack(file) }); await vault.put("books", rec); say(1); vault.stay(); return { id };
  } catch (err) { if (!o.id || !await vault.get("books", id).catch(() => 1)) await wipe().catch(() => {}); throw err; }
}
async function djvu(file, say) { const { openDJVU } = await import("./formats/djvu.js"), doc = await openDJVU(file); say(.6); const sizes = await doc.sizes(), toc = await doc.outline(), c = await doc.render(0, Math.min(3, 500 / sizes[0][0])), blob = await new Promise(r => c.toBlob(r, "image/jpeg", .85)); doc.close(); return { kind: "pages", engine: "djvu", chars: doc.count, sizes, toc, meta: {}, cover: await thumb(blob) }; }
async function pdf(id, file, o, say) {
  const { openPDF } = await import("./formats/pdf.js"); let doc, pass; for (let i = 0; ; i++) try { doc = await openPDF(file, pass); break; } catch (e) { if (e.code !== "password" || !o.ask) throw e; pass = await o.ask(i > 0); if (pass == null) throw e; }
  say(.3); const sizes = await doc.sizes(), toc = await doc.outline(), meta = await doc.meta(); say(.7); const [w] = sizes[0], c = await doc.render(0, Math.min(3, 500 / w)), blob = await new Promise(r => c.toBlob(r, "image/jpeg", .85)); const out = { kind: "pages", engine: "pdf", pass, chars: doc.count, sizes, toc, meta, cover: await thumb(blob) }; doc.close(); return out;
}
export async function pdfText(b, say) { // «просто текстом»: делаем один раз и храним рядом
  const { openPDF, asText } = await import("./formats/pdf.js"), f = await vault.get("files", b.id), doc = b.engine === "djvu" ? await (await import("./formats/djvu.js")).openDJVU(vault.unpack(f)) : await openPDF(vault.unpack(f), b.pass), pid = b.id + ":text"; try { const raw = await asText(doc, b.title, x => say(x * .7)), n = await normalize(raw, { asset: async () => {}, part: (n, p) => vault.put("parts", { id: pid, n, ...p }) }, x => say(.7 + x * .3)); const pageAt = []; for (const x of n.toc) if (x.t[0] === "\u0001") pageAt[+x.t.slice(1)] = x.at; const text = { ...n, toc: n.toc.filter(x => x.t[0] !== "\u0001"), pageAt: Array.from({ length: doc.count }, (_, i) => pageAt[i] ?? 0) }; return (await vault.change("books", b.id, r => ({ ...r, text }))); } finally { doc.close(); }
}
