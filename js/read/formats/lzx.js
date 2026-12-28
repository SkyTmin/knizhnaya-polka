// LZX: сжатие Microsoft, на нём сделаны CHM и LIT. Написано по открытому описанию формата CAB.
import { view } from "./kit.js";
import { Sorry } from "../sorry.js";
const EXTRA = [], BASE = []; for (let i = 0, b = 0; i < 51; i++) { EXTRA[i] = i < 4 ? 0 : Math.min(17, (i >> 1) - 1); BASE[i] = b; b += 1 << EXTRA[i]; }
function tree(lens) { // длины кодов → таблица «16 бит вперёд: какой это знак и сколько бит занял»
  const max = Math.max(1, ...lens), T = new Uint32Array(1 << max); let at = 0; for (let l = 1; l <= max; l++) for (let s = 0; s < lens.length; s++) if (lens[s] === l) { const n = 1 << max - l; T.fill(s << 5 | l, at, at + n); at += n; } return { max, T };
}
export function lzx(src, bits, size, step, starts) { // step: через сколько байт всё начинается заново, starts: где эти начала лежат
  const out = new Uint8Array(size), slots = [30, 32, 34, 36, 38, 42, 50][bits - 15], main = 256 + slots * 8; let o = 0;
  for (let seg = 0; o < size; seg++) {
    let p = starts(seg), buf = 0, left = 0; if (p == null || p >= src.length) break; const end = Math.min(size, o + step), from = o;
    const need = n => { while (left < n) { buf = (buf << 16 | (src[p + 1] || 0) << 8 | (src[p] || 0)) >>> 0; p += 2; left += 16; } }, get = n => { if (!n) return 0; if (n > 16) { const h = get(n - 16); return h * 65536 + get(16); } need(n); left -= n; return buf >>> left & (1 << n) - 1; };
    const sym = t => { need(t.max); const e = t.T[buf >>> left - t.max & (1 << t.max) - 1]; if (!e) throw new Sorry("broken"); left -= e & 31; return e >> 5; };
    const lens = (L, a, z) => { const pre = tree(Array.from({ length: 20 }, () => get(4))); while (a < z) { const s = sym(pre); if (s < 17) { L[a] = (L[a] + 17 - s) % 17; a++; } else if (s === 17) { for (let n = 4 + get(4); n-- && a < z;) L[a++] = 0; } else if (s === 18) { for (let n = 20 + get(5); n-- && a < z;) L[a++] = 0; } else { let n = 4 + get(1); const v = (L[a] + 17 - sym(pre)) % 17; while (n-- && a < z) L[a++] = v; } } };
    let r0 = 1, r1 = 1, r2 = 1, kind = 0, rest = 0, raw = 0, M, N, A; const ml = new Uint8Array(main), nl = new Uint8Array(249), e8 = get(1) ? get(16) * 65536 + get(16) : 0;
    while (o < end) { const stop = Math.min(end, from + ((o - from >> 15) + 1) * 32768);
      while (o < stop) {
        if (!rest) { if (kind === 3 && raw & 1) p++; kind = get(3); rest = raw = get(16) * 256 + get(8); if (!rest) throw new Sorry("broken"); if (kind === 1 || kind === 2) { if (kind === 2) A = tree(Array.from({ length: 8 }, () => get(3))); lens(ml, 0, 256); lens(ml, 256, main); M = tree(ml); lens(nl, 0, 249); N = tree(nl); } else if (kind === 3) { if (left >= 16) { p -= 2; left -= 16; } if (!left) need(16); left = 0; const v = view(src); r0 = v.getUint32(p, true); r1 = v.getUint32(p + 4, true); r2 = v.getUint32(p + 8, true); p += 12; } else throw new Sorry("broken"); }
        if (kind === 3) { const n = Math.min(rest, stop - o); out.set(src.subarray(p, p + n), o); p += n; o += n; rest -= n; continue; }
        let s = sym(M); if (s < 256) { out[o++] = s; rest--; continue; }
        s -= 256; let n = s & 7; if (n === 7) n += sym(N); n += 2; const k = s >> 3; let d;
        if (k === 0) d = r0; else if (k === 1) { d = r1; r1 = r0; r0 = d; } else if (k === 2) { d = r2; r2 = r0; r0 = d; } else { const x = EXTRA[k]; d = BASE[k] - 2; if (kind === 2 && x >= 3) d += get(x - 3) * 8 + sym(A); else d += get(x); r2 = r1; r1 = r0; r0 = d; }
        rest -= n; if (d > o) throw new Sorry("broken"); for (let i = 0; i < n && o < size; i++, o++) out[o] = out[o - d];
      }
      if (kind !== 3 || !rest) left -= left & 15; }
    if (e8) { const v = view(out); for (let f = from; f < o && f - from < 32768 * 32768; f += 32768) { const z = Math.min(o, f + 32768) - 10; for (let i = f; i < z; i++) if (out[i] === 0xe8) { const a = v.getInt32(i + 1, true), c = i - from; if (a >= -c && a < e8) v.setInt32(i + 1, a >= 0 ? a - c : a + e8, true); i += 4; } } }
  }
  return out;
}
export function unpack(content, control, table) { // общая для CHM и LIT обёртка: сведения о сжатии и таблица начал
  const c = view(control), t = view(table), unit = c.getUint32(8, true) > 1 ? 32768 : 1, step = c.getUint32(12, true) * unit, win = c.getUint32(16, true) * unit, bits = Math.max(15, Math.min(21, Math.round(Math.log2(win)))), size = t.getUint32(16, true), head = t.getUint32(12, true), n = t.getUint32(4, true), block = t.getUint32(32, true) || 32768;
  return lzx(content, bits, size, step, seg => { const i = seg * step / block; return i < n ? t.getUint32(head + i * 8, true) : null; });
}
export const varint = (b, s) => { let v = 0, x; do { x = b[s.p++]; v = v * 128 + (x & 127); } while (x & 128 && s.p < b.length); return v; };
