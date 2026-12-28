// Комиксы: архив с картинками. CBZ читаем прямо из файла, CBR и CB7 один раз перекладываем в CBZ.
import { openZip, zipper } from "../zip.js";
import { measure, typed } from "../norm.js";
import { bounds } from "../pages.js";
import { xml, local, words } from "./xml.js";
import { view } from "./kit.js";
import { toText } from "../letters.js";
import { Sorry } from "../sorry.js";
export const PIC = /\.(jpe?g|png|gif|webp|bmp|avif)$/i; const order = new Intl.Collator("ru", { numeric: true, sensitivity: "base" }); const pages = names => names.filter(n => PIC.test(n) && !/(^|\/)(__MACOSX|\.)/.test(n)).sort((a, b) => order.compare(a, b));
async function size(b) { // ширина и высота из начала файла: раскрывать каждую картинку долго
  const v = view(b); if (b[0] === 0x89 && b[1] === 0x50) return [v.getUint32(16), v.getUint32(20)]; if (b[0] === 0x47 && b[1] === 0x49) return [v.getUint16(6, true), v.getUint16(8, true)];
  if (b[0] === 0xff && b[1] === 0xd8) for (let p = 2; p + 9 < b.length;) { if (b[p] !== 0xff) { p++; continue; } const m = b[p + 1]; if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [v.getUint16(p + 7), v.getUint16(p + 5)]; if (m === 0xff || m >= 0xd0 && m <= 0xd9 || m === 1) { p += m === 0xff ? 1 : 2; continue; } p += 2 + v.getUint16(p + 2); }
  const m = await measure(new Blob([b])); return m ? [m.w, m.h] : null;
}
export async function comic(zip, say = () => {}) { // → книга из страниц
  const names = [], sizes = []; let first = null; const list = pages(zip.names); if (!list.length) throw new Sorry("nobook"); for (const [i, n] of list.entries()) { const b = await zip.bytes(n), s = b?.length > 100 ? await size(b).catch(() => null) : null; if (s?.[0] > 0 && s[1] > 0) { names.push(n); sizes.push(s); first ||= new Blob([b]); } if (i % 6 === 0) { say(i / list.length); await new Promise(r => setTimeout(r)); } } if (!names.length) throw new Sorry("broken");
  const info = zip.names.find(n => /(^|\/)ComicInfo\.xml$/i.test(n)), d = info && xml(toText(await zip.bytes(info))), g = k => d ? words(local(d, k)[0]) : "", toc = []; if (d && names.length === list.length) for (const p of local(d, "Page")) if (p.getAttribute("Bookmark")) toc.push({ t: p.getAttribute("Bookmark"), at: Math.min(names.length - 1, +p.getAttribute("Image") || 0), level: 0 });
  if (!toc.length) { const dirs = names.map(n => n.split("/").slice(0, -1).pop() || ""); if (new Set(dirs).size > 1) dirs.forEach((x, i) => { if (x && x !== dirs[i - 1]) toc.push({ t: x, at: i, level: 0 }); }); } // папки внутри архива это главы
  return { kind: "pages", engine: "comic", names, chars: names.length, sizes, toc, first, meta: { title: g("Title") || (g("Series") && g("Series") + (g("Number") ? " " + g("Number") : "")), author: g("Writer") || g("Penciller"), lang: g("LanguageISO"), series: g("Series"), num: g("Number"), year: g("Year"), about: g("Summary"), rtl: /YesAndRightToLeft/i.test(g("Manga")) } };
}
export async function repack(file, say = () => {}) { // CBR и CB7 → CBZ
  const { Archive } = await import("../../../vendor/libarchive/libarchive.js"); Archive.init({ workerUrl: new URL("../../../vendor/libarchive/worker-bundle.js", import.meta.url).href }); let a; try { a = await Archive.open(file); if (await a.hasEncryptedData().catch(() => false)) throw new Sorry("password");
    const files = [], walk = (o, path) => { for (const [k, v] of Object.entries(o || {})) v instanceof File ? files.push([path + k, v]) : walk(v, path + k + "/"); }; walk(await a.extractFiles(e => say((files.n = (files.n || 0) + 1) % 40 / 40)), ""); const z = zipper(); let n = 0; for (const [p, f] of files) if (PIC.test(p) || /ComicInfo\.xml$/i.test(p) || /\.(epub|fb2|mobi|azw3|pdf|txt|rtf|docx?|djvu)$/i.test(p)) { z.add(p, new Uint8Array(await f.arrayBuffer())); n++; } if (!n) throw new Sorry("nobook"); return new File([z.done("application/vnd.comicbook+zip")], file.name.replace(/\.(cbr|cb7|rar|7z)$/i, "") + ".cbz", { type: "application/vnd.comicbook+zip" });
  } catch (e) { throw e instanceof Sorry ? e : new Sorry("broken"); } finally { a?.close?.().catch?.(() => {}); }
}
export async function openComic(blob, names) {
  const zip = await openZip(blob, true), urls = new Map(), get = n => { if (!urls.has(n)) urls.set(n, zip.bytes(names[n]).then(async b => URL.createObjectURL(await typed(new Blob([b])) || new Blob([b])))); return urls.get(n); };
  const render = async n => { const i = new Image(); i.src = await get(n); await i.decode().catch(() => {}); for (const k of [...urls.keys()]) if (Math.abs(k - n) > 6) { const u = urls.get(k); urls.delete(k); setTimeout(() => u.then(x => URL.revokeObjectURL(x), () => {}), 4000); } return i; };
  return { render, async margins(n) { const i = await render(n); return bounds(i, i.naturalWidth, i.naturalHeight); }, close() { for (const u of urls.values()) setTimeout(() => u.then(x => URL.revokeObjectURL(x), () => {}), 4000); urls.clear(); } };
}
