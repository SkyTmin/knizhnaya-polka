// PDB: книги карманных компьютеров Palm. Одна коробка, а внутри бывает разное: PalmDoc, zTXT, eReader.
import { view, latin, join, palmdoc, chapters, LOOK } from "./kit.js";
import { make } from "./pml.js";
import { txt, page } from "./plain.js";
import { toText } from "../letters.js";
import { Unzlib, unzlibSync } from "../../../vendor/fflate/fflate.js";
import { Sorry } from "../sorry.js";
export function read(b, type, name) {
  const v = view(b), n = v.getUint16(76), at = i => i < n ? v.getUint32(78 + i * 8) : b.length, rec = i => b.subarray(at(i), Math.max(at(i), at(i + 1))), h = rec(0), H = view(h), own = toText(b.subarray(0, b.subarray(0, 32).indexOf(0) < 0 ? 31 : b.indexOf(0))).replace(/_/g, " ").trim(), told = d => { if (/<(html|body|p|div)\b/i.test(latin(d.subarray(0, 3000)))) return page(d, name); const r = txt(d, name || own); if (/[\sа-яё]/i.test(own) && !/^[\s_]*$/.test(own) && own.length < 31) r.meta = { ...r.meta, title: own }; return r; };
  if (type === "TEXtREAd") { const way = H.getUint16(0), count = Math.min(H.getUint16(8), n - 1), list = []; if (way !== 1 && way !== 2) throw new Sorry(way === 17480 ? "soon" : "locked"); for (let i = 1; i <= count; i++) list.push(way === 2 ? palmdoc(rec(i)) : rec(i)); return told(join(list)); }
  if (type === "zTXTGPlm") { const count = Math.min(H.getUint16(2), n - 1), all = join(Array.from({ length: count }, (_, i) => rec(i + 1))), out = []; try { const u = new Unzlib(x => out.push(x)); u.push(all, true); } catch (e) { if (!out.length) throw new Sorry("broken"); } return told(join(out)); }
  if (type === "PNRdPPrs" || type === "PNPdPPrs") return reader(rec, H, h.length, n);
  throw new Sorry("soon");
}
function reader(rec, H, size, n) { // eReader: текст на языке PML, картинки и сноски лежат отдельными записями
  if (size !== 132 && size < 200) throw new Sorry("soon"); const way = H.getUint16(0); if (way !== 2 && way !== 10) throw new Sorry("locked"); const G = i => H.getUint16(i), open = i => { const d = rec(i); return way === 2 ? palmdoc(d) : unzlibSync(d); }, cp = d => toText(d);
  const body = []; for (let i = 1; i < Math.min(G(12), n); i++) body.push(open(i)); const src = cp(join(body)); const pics = new Map(); for (let i = 0; i < G(20); i++) { const d = rec(G(40) + i); if (d.length > 62) pics.set(latin(d.subarray(4, 36)).replace(/\0[^]*/, ""), d.subarray(62)); }
  const notes = [], take = (from, count, pre) => { if (!count || !from || from >= n) return; const ids = latin(open(from)).match(/[^\0-\x1f]+(?=\0)/g) || []; ids.forEach((id, i) => { if (from + i + 1 < n) notes.push([pre + id, make(cp(open(from + i + 1)))]); }); }; take(G(48), G(28), "fn-"); take(G(50), G(30), "sd-");
  let info = []; if (G(24)) info = cp(rec(G(44))).split("\0"); const cover = pics.get("cover.png"); return chapters(make(src), { meta: { title: info[0] || "", author: info[1] || "" }, cover: cover ? new Blob([cover]) : null, css: [{ text: LOOK, base: "" }], notes, asset: s => { const d = pics.get(s) || pics.get(s.split("/").pop()); return d ? new Blob([d]) : null; } });
}
