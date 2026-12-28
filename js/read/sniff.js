// Узнаёт книгу по содержимому: расширение часто врёт, а Телеграм его иногда и вовсе теряет.
import { openZip } from "./zip.js";
import { toText } from "./letters.js";
import { Sorry } from "./sorry.js";

const ext = n => (n.toLowerCase().match(/\.([a-z\d]{1,6})$/) || [])[1] || "", IMG = /\.(jpe?g|png|gif|webp|bmp|avif)$/i, BOOK = /\.(epub|fb2|mobi|azw3?|prc|pdf|txt|html?|md|rtf|docx?|odt|lit|lrf|snb|pdb|djvu?|chm|tcr|rb|pml|cbz|cbr|cb7)$/i;
export async function sniff(file, depth = 0) { // → { kind, zip?, file }
  if (!file.size) throw new Sorry("empty");
  const b = new Uint8Array(await file.slice(0, 4096).arrayBuffer()), s = String.fromCharCode(...b), e = ext(file.name), at = (i, w) => s.startsWith(w, i);
  if (at(0, "PK\x03\x04") || at(0, "PK\x05\x06")) {
    const zip = await openZip(file), has = n => zip.has(n), names = zip.names.filter(n => !/(^|\/)(__MACOSX|\.)/.test(n));
    if (has("META-INF/container.xml") || names.some(n => /\.opf$/i.test(n)) && !BOOK.test(names.find(n => BOOK.test(n) && !/\.html?$/i.test(n)) || "")) { if (has("META-INF/rights.xml") && !has("META-INF/container.xml")) throw new Sorry("locked"); return { kind: /^(htmlz|txtz)$/.test(e) ? e : "epub", zip, file }; }
    if (has("word/document.xml")) return { kind: "docx", zip, file }; if (has("content.xml") && has("mimetype")) return { kind: "odt", zip, file };
    const pics = names.filter(n => IMG.test(n)); if (e === "cbz" || (pics.length > 3 && pics.length >= names.length * .8)) return { kind: "cbz", zip, file };
    if (e === "pmlz" || names.filter(n => /\.pml$/i.test(n)).length === 1 && names.every(n => /\.pml$/i.test(n) || IMG.test(n))) return { kind: "pmlz", zip, file };
    if (e === "htmlz" || e === "txtz") return { kind: e, zip, file };
    const loud = names.filter(n => /\.(mp3|m4a|m4b|aac|ogg|oga|opus|flac|wav)$/i.test(n)); if (loud.length && !names.some(n => BOOK.test(n) && !/\.(txt|pdf|html?)$/i.test(n))) return { kind: "audio", zip, file };
    const inside = names.filter(n => BOOK.test(n)).sort((a, b) => zip.size(b) - zip.size(a)); if (!inside.length || depth > 1) throw new Sorry("nobook");
    const stems = new Map(), rank = n => ["fb2", "epub", "azw3", "mobi"].indexOf(ext(n)) + 1 || 9; for (const n of inside) { const k = n.split("/").pop().replace(/\.[^.]+$/, "").toLowerCase(), o = stems.get(k); if (/read.?me|прочти|license|лицензия|www\.|^index$/.test(k) && inside.length > 1) continue; if (!o || rank(n) < rank(o)) stems.set(k, n); } // одна книга в разных форматах: берём лучший
    const more = stems.size ? [...stems.values()] : [inside[0]], out = []; for (const n of more.slice(0, 40)) out.push(new File([await zip.bytes(n)], n.split("/").pop()));
    return out.length > 1 ? { kind: "pack", files: out, file } : sniff(out[0], depth + 1);
  }
  if (s.slice(0, 1024).includes("%PDF-")) return { kind: "pdf", file };
  const type = s.slice(60, 68); if (type === "BOOKMOBI" || type === "TEXtREAd" || /^(PNRdPPrs|PNPdPPrs|zTXTGPlm|DataPlkr|TEXtTlDc)$/.test(type)) return { kind: type === "BOOKMOBI" ? "mobi" : "pdb", type, file };
  if (at(0, "ITOLITLS")) return { kind: "lit", file }; if (at(0, "ITSF")) return { kind: "chm", file }; if (at(0, "L\0R\0F\0\0\0")) return { kind: "lrf", file }; if (at(0, "SNBP000B")) return { kind: "snb", file };
  if (at(0, "AT&TFORM")) return { kind: "djvu", file }; if (at(0, "{\\rtf")) return { kind: "rtf", file }; if (at(0, "\xd0\xcf\x11\xe0")) return { kind: "doc", file }; if (at(0, "!!8-Bit!!")) return { kind: "tcr", file }; if (at(0, "\xb0\x0c\xb0\x0c")) return { kind: "rb", file };
  if (at(0, "Rar!")) return { kind: "cbr", file }; if (at(0, "7z\xbc\xaf\x27\x1c")) return { kind: "cb7", file }; if (at(0, "CONT") && e.startsWith("kfx") || at(0, "\xeaDRMION") || at(0, "\xe0\x01\x00\xea")) throw new Sorry("kfx"); if (at(0, "TPZ")) throw new Sorry("locked");
  if (at(4, "ftypM4") || at(0, "ID3") || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && b[1] !== 0xfe && b[1] !== 0xff) || at(0, "OggS") || at(0, "fLaC") || (at(0, "RIFF") && at(8, "WAVE")) || (at(4, "ftyp") && /^(m4a|m4b|mp4|aax?)$/.test(e))) { if (/^aax?c?$/.test(e) && e !== "aac") throw new Sorry("locked"); return { kind: "audio", file }; }
  if (at(0, "\x1f\x8b")) { if (depth > 1) throw new Sorry("nobook"); const { gunzipSync } = await import("../../vendor/fflate/fflate.js"); let g; try { g = gunzipSync(new Uint8Array(await file.arrayBuffer())); } catch { throw new Sorry("broken"); } return sniff(new File([g], file.name.replace(/\.gz$/i, "")), depth + 1); }
  if (at(0, "\x89PNG") || at(0, "\xff\xd8\xff") || at(0, "GIF8") || (at(0, "RIFF") && at(8, "WEBP")) || at(4, "ftyphei")) throw new Sorry("unknown");
  const head = toText(b), nul = b.reduce((n, x) => n + !x, 0) / b.length, rare = b.reduce((n, x) => n + (x < 9 || (x > 13 && x < 32 && x !== 27)), 0) / b.length, wide = (b[0] === 0xff && b[1] === 0xfe) || (b[0] === 0xfe && b[1] === 0xff);
  if (/<FictionBook/i.test(head)) return { kind: "fb2", file };
  if (rare > .02 && !wide && !(nul > .3 && nul < .55)) throw new Sorry("unknown");
  if (/^\s*(<!--[^]*?-->\s*)*(<\?xml[^>]*>\s*)?(<!doctype html|<html|<head|<body)/i.test(head) || /^x?html?$/.test(e)) return { kind: "html", file };
  if (e === "pml" || /\\v[^]*\\v/.test(head.slice(0, 500)) && /\\[xXpPcr]/.test(head)) return { kind: "pml", file };
  if (/^(md|markdown|mdown)$/.test(e)) return { kind: "md", file }; return { kind: "txt", file };
}
