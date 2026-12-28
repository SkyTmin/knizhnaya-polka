// Архивы ZIP: читаем по одному файлу, не разворачивая всё в память, и пишем резервную копию.
import { inflateSync } from "../../vendor/fflate/fflate.js";
import { Sorry } from "./sorry.js";

const LIMIT = 700e6, ONE = 250e6; // больше этого после распаковки честной книге не нужно: защита от «бомб»
export async function inflate(blob, size) {
  const top = size ? size + 65536 : ONE; // архив обещал меньше, чем отдаёт: дальше не разворачиваем
  if (typeof DecompressionStream === "function") try { const r = blob.stream().pipeThrough(new DecompressionStream("deflate-raw")).getReader(), out = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > top) { r.cancel().catch(() => {}); throw new Sorry("broken"); } out.push(value); } const all = new Uint8Array(n); n = 0; for (const x of out) { all.set(x, n); n += x.length; } return all; } catch (e) { if (e instanceof Sorry) throw e; /* старый браузер или лишний хвост */ }
  return inflateSync(new Uint8Array(await blob.arrayBuffer()), size ? { out: new Uint8Array(size) } : undefined);
}
const utf = new TextDecoder("utf-8", { fatal: true }), dos = new TextDecoder("ibm866");
const nameOf = b => { try { return utf.decode(b); } catch { return dos.decode(b); } };

export async function openZip(file, free) { // free: своя резервная копия, она бывает большой
  const tail = new Uint8Array(await file.slice(Math.max(0, file.size - 66000)).arrayBuffer()), T = new DataView(tail.buffer);
  let e = tail.length - 22; while (e >= 0 && T.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Sorry("broken");
  let count = T.getUint16(e + 10, true), size = T.getUint32(e + 12, true), at = T.getUint32(e + 16, true); const base0 = file.size - tail.length + e;
  if (at === 0xffffffff || count === 0xffff) { // большой архив ZIP64
    const l = e - 20; if (l >= 0 && T.getUint32(l, true) === 0x07064b50) { const z = new DataView(await file.slice(Number(T.getBigUint64(l + 8, true)), Number(T.getBigUint64(l + 8, true)) + 56).arrayBuffer()); count = Number(z.getBigUint64(32, true)); size = Number(z.getBigUint64(40, true)); at = Number(z.getBigUint64(48, true)); }
  }
  let shift = 0; const real = base0 - size; if (at !== real) { const h = await file.slice(at, at + 4).arrayBuffer(); if (h.byteLength < 4 || new DataView(h).getUint32(0, true) !== 0x02014b50) shift = real - at; } // перед архивом что-то приклеено
  const dir = new Uint8Array(await file.slice(at + shift, at + shift + size).arrayBuffer()), D = new DataView(dir.buffer), files = new Map(); let p = 0, total = 0;
  while (p + 46 <= dir.length && D.getUint32(p, true) === 0x02014b50) {
    const n = D.getUint16(p + 28, true), x = D.getUint16(p + 30, true), c = D.getUint16(p + 32, true), name = nameOf(dir.subarray(p + 46, p + 46 + n)).replaceAll("\\", "/");
    const f = { name, flag: D.getUint16(p + 8, true), way: D.getUint16(p + 10, true), pack: D.getUint32(p + 20, true), size: D.getUint32(p + 24, true), at: D.getUint32(p + 42, true) };
    for (let q = p + 46 + n; q + 4 <= p + 46 + n + x;) { const id = D.getUint16(q, true), len = D.getUint16(q + 2, true); if (id === 1) { let r = q + 4; for (const k of ["size", "pack", "at"]) if (f[k] === 0xffffffff) { f[k] = Number(D.getBigUint64(r, true)); r += 8; } } q += 4 + len; }
    f.at += shift; total += f.size; if (!name.endsWith("/")) files.set(name, f); p += 46 + n + x + c;
  }
  if (!files.size) throw new Sorry("empty");
  if (total > LIMIT && !free) throw new Sorry("huge");
  const low = new Map([...files.keys()].map(k => [k.toLowerCase(), k]));
  const find = name => files.get(name) || files.get(low.get(String(name).toLowerCase()));
  const bytes = async name => {
    const f = find(name); if (!f) return null;
    if (f.flag & 1) throw new Sorry("locked"); if (f.size > ONE) throw new Sorry("huge");
    const h = new DataView(await file.slice(f.at, f.at + 30).arrayBuffer()); if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) throw new Sorry("broken");
    const s = f.at + 30 + h.getUint16(26, true) + h.getUint16(28, true), body = file.slice(s, s + f.pack);
    if (f.way === 0) return new Uint8Array(await body.arrayBuffer());
    if (f.way !== 8) throw new Sorry("packed");
    try { return await inflate(body, f.size); } catch { throw new Sorry("broken"); }
  };
  const slice = async (name, type = "") => { const f = find(name); if (!f || f.way !== 0 || f.flag & 1) return null; const h = new DataView(await file.slice(f.at, f.at + 30).arrayBuffer()), s = f.at + 30 + h.getUint16(26, true) + h.getUint16(28, true); return file.slice(s, s + f.pack, type); }; // несжатый кусок отдаём прямо из файла, не копируя в память
  const text = async name => new TextDecoder().decode(await bytes(name) || new Uint8Array());
  return { names: [...files.keys()], has: n => !!find(n), size: n => find(n)?.size || 0, bytes, text, slice };
}

/* ---------- Запись ---------- */
const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? n >>> 1 ^ 0xedb88320 : n >>> 1; return n >>> 0; });
const crc = b => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0; };
export function zipper() { // add(имя, байты), потом done(): книги и так сжаты, поэтому складываем как есть
  const parts = [], dir = []; let at = 0, count = 0; const enc = new TextEncoder();
  return {
    add(name, data) {
      const n = enc.encode(name), b = data instanceof Uint8Array ? data : new Uint8Array(data), sum = crc(b), h = new DataView(new ArrayBuffer(30)), c = new DataView(new ArrayBuffer(46));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint32(14, sum, true); h.setUint32(18, b.length, true); h.setUint32(22, b.length, true); h.setUint16(26, n.length, true);
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x800, true); c.setUint32(16, sum, true); c.setUint32(20, b.length, true); c.setUint32(24, b.length, true); c.setUint16(28, n.length, true); c.setUint32(42, at, true);
      parts.push(new Blob([h.buffer, n, b])); dir.push(c.buffer, n); at += 30 + n.length + b.length; count++; // Blob сразу: браузер может держать его на диске, а не в памяти
      if (at > 3.9e9) throw new Sorry("huge");
    },
    done(type = "application/zip") {
      const d = new Blob(dir), e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, count, true); e.setUint16(10, count, true); e.setUint32(12, d.size, true); e.setUint32(16, at, true);
      return new Blob([...parts, d, e.buffer], { type });
    },
  };
}
