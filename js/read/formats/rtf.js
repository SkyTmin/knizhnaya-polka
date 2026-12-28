// RTF: старый общий формат Word и WordPad. Буквы в нём записаны байтами разных таблиц, поэтому собираем их пачками.
import { esc, chapters, latin, LOOK } from "./kit.js";
import { Sorry } from "../sorry.js";
const SETS = { 0: 0, 77: "macintosh", 128: "shift_jis", 129: "euc-kr", 134: "gb18030", 136: "big5", 161: "windows-1253", 162: "windows-1254", 163: "windows-1258", 177: "windows-1255", 178: "windows-1256", 186: "windows-1257", 204: "windows-1251", 222: "windows-874", 238: "windows-1250" };
const PAGES = { 437: "windows-1252", 850: "windows-1252", 866: "ibm866", 874: "windows-874", 932: "shift_jis", 936: "gb18030", 949: "euc-kr", 950: "big5", 10000: "macintosh", 10007: "x-mac-cyrillic", 65001: "utf-8" };
const SIGN = { emdash: "—", endash: "–", lquote: "‘", rquote: "’", ldblquote: "“", rdblquote: "”", bullet: "•", "~": "\u00a0", _: "\u2011", emspace: "\u2003", enspace: "\u2002", qmspace: "\u2005", tab: " ", cell: "", zwj: "", zwnj: "" };
const SKIP = new Set("colortbl header headerl headerr headerf footer footerl footerr footerf nonshppict filetbl revtbl rsidtbl listtable listoverridetable generator themedata colorschememapping datastore latentstyles xmlnstbl mmathPr wgrffmtfilter pgptbl private operator company category keywords comment doccomm subject manager hlinkbase objdata objclass template fontemb fontfile ftnsep ftnsepc ftncn aftnsep aftnsepc aftncn xe tc rxe bkmkend atnid atnauthor atntime atnref annotation atndate atnicn sp shpinst".split(" "));
const FLAGS = { b: "b", i: "i", strike: "s", striked: "s", v: "v" };
export function read(raw, name) {
  const s = latin(raw), n = s.length, dec = new Map(), fonts = {}, styles = {}, meta = { title: "", author: "" }, pics = [], notes = []; let base = "windows-1252", p = 0;
  const decoder = e => { if (!dec.has(e)) dec.set(e, new TextDecoder(e)); return dec.get(e); };
  let st = { dest: "body", b: 0, i: 0, u: 0, s: 0, v: 0, up: 0, uc: 1, f: null, ff: null }; const stack = []; let deff = null, skip = 0, buf = [], charset = null, star = false;
  const flow = () => ({ out: [], par: "", cells: null, rows: null, pp: { al: "", s: null, lvl: null, tbl: 0 } }); let F = flow(); const flows = []; let field = null, fields = [], pict = null, note = null;
  const code = () => { const f = fonts[st.f ?? deff]; return f?.cs && SETS[f.cs] ? SETS[f.cs] : base; };
  const text = t => { if (!t || st.v) return; switch (st.dest) { case "body": case "result": { let h = esc(t); if (st.up) h = st.up > 0 ? `<sup>${h}</sup>` : `<sub>${h}</sub>`; if (st.s) h = `<s>${h}</s>`; if (st.u) h = `<u>${h}</u>`; if (st.i) h = `<em>${h}</em>`; if (st.b) h = `<strong>${h}</strong>`; F.par += h; break; } case "title": case "author": meta[st.dest] += t; break; case "font": if (fonts[st.ff]) fonts[st.ff].name += t; break; case "style": st.style.name += t; break; case "inst": if (field) field.inst += t; break; case "mark": st.mark.name += t; break; } };
  const flush = () => { if (!buf.length) return; const t = decoder(charset || base).decode(Uint8Array.from(buf)); buf = []; text(t); };
  const byte = b => { if (skip) { skip--; return; } if (st.dest === "pict" || st.dest === "skip") return; const c = code(); if (c !== charset) { flush(); charset = c; } buf.push(b); };
  const put = t => { flush(); text(t); };
  const para = () => { // конец абзаца
    flush(); const q = F.pp, style = styles[q.s], lvl = q.lvl != null && q.lvl < 9 ? q.lvl : style?.lvl, body = F.par.replace(/<\/(strong|em|u|s|sup|sub)><\1>/g, "").trim(); F.par = ""; if (q.tbl) { F.cell = (F.cell || "") + (F.cell && body ? "<br>" : "") + body; return; } rows(); if (!body.replace(/<[^>]+>/g, "").trim() && !/<img|<a id/.test(body)) { F.out.push(""); return; }
    if (lvl != null && lvl < 6 && body.replace(/<[^>]+>/g, "").length < 250) F.out.push(`<h${lvl + 1}>${body.replace(/<\/?strong>/g, "")}</h${lvl + 1}>`); else F.out.push(`<p${q.al ? ` class="${q.al}"` : ""}>${body}</p>`); };
  const rows = () => { if (F.rows?.length) F.out.push(`<table>${F.rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table>`); F.rows = null; };
  const close = () => { if (st.dest === "pict" && pict && pict !== stack.at(-1)?.pict) { const h = pict.hex.replace(/[^\da-f]/gi, ""), b = pict.bin || new Uint8Array(h.length >> 1); if (!pict.bin) for (let i = 0; i < b.length; i++) b[i] = parseInt(h.substr(i * 2, 2), 16); if (pict.kind && b.length > 60) { pics.push(b); const d = st.dest; st.dest = "body"; F.par += `<img src="pic:${pics.length - 1}" alt="">`; st.dest = d; } pict = null; } };
  const word = (w, a) => {
    if (w in SIGN) return put(SIGN[w]); if (w in FLAGS) { flush(); st[FLAGS[w]] = a === 0 ? 0 : 1; return; }
    if (/^ul(d|dash|dashd|dashdd|db|th|w|wave)?$/.test(w)) { flush(); st.u = a === 0 ? 0 : 1; return; }
    switch (w) {
      case "rtf": case "ansi": break; case "ansicpg": { const e = PAGES[a] || (a >= 1250 && a <= 1258 ? "windows-" + a : null); if (e) base = e; break; } case "mac": base = "macintosh"; break; case "pc": case "pca": base = "ibm866"; break; case "deff": deff = a; break;
      case "fonttbl": st.dest = "font"; break; case "f": flush(); if (st.dest === "font") { st.ff = a; fonts[a] = { cs: 0, name: "" }; } else if (st.dest === "style") { /* шрифт стиля не нужен */ } else st.f = a; break; case "fcharset": if (fonts[st.ff]) fonts[st.ff].cs = a; break; case "cpg": break;
      case "stylesheet": st.dest = "styles"; break; case "info": st.dest = "info"; break; case "title": case "author": if (st.dest === "info") { st.dest = w; meta[w] = ""; } break; // то же имя буквами Юникода идёт следом: побеждает оно
      case "s": if (st.dest === "styles" || st.dest === "style") { st.dest = "style"; st.style = styles[a] = { name: "", lvl: null }; } else F.pp.s = a; break; case "outlinelevel": if (st.dest === "style") st.style.lvl = a; else F.pp.lvl = a; break; case "cs": case "ds": if (st.dest === "styles") st.dest = "skip"; break;
      case "pard": flush(); F.pp = { al: "", s: null, lvl: null, tbl: 0 }; break; case "plain": flush(); Object.assign(st, { b: 0, i: 0, u: 0, s: 0, v: 0, up: 0, f: deff }); break; case "ulnone": flush(); st.u = 0; break; case "super": flush(); st.up = 1; break; case "sub": flush(); st.up = -1; break; case "nosupersub": flush(); st.up = 0; break; case "up": case "dn": flush(); st.up = a === 0 ? 0 : w === "up" ? 1 : -1; break;
      case "qc": F.pp.al = "ac"; break; case "qr": F.pp.al = "ar"; break; case "ql": case "qj": F.pp.al = ""; break; case "intbl": F.pp.tbl = 1; break;
      case "par": case "sect": if (st.dest === "body" || st.dest === "result") para(); break; case "line": case "softline": flush(); if (st.dest === "body" || st.dest === "result") F.par += "<br>"; break; case "page": case "column": break;
      case "nestcell": put(" "); break; case "row": flush(); (F.rows ||= []).push(F.cells || []); F.cells = null; F.cell = ""; break;
      case "uc": st.uc = a; break; case "u": flush(); skip = 0; text(String.fromCharCode(a < 0 ? a + 65536 : a)); skip = st.uc; break;
      case "footnote": { flush(); const id = "fn" + (notes.length + 1); note = { id, back: F, mark: "" }; notes.push([id, ""]); F.par += `<a href="#${id}"><sup>${notes.length}</sup></a>`; flows.push(F); st.flow = note; st.note = notes.length - 1; F = flow(); Object.assign(st, { dest: "body", up: 0 }); break; } case "chftn": break;
      case "field": st.field = field = { inst: "", up: field, at: F.par.length }; fields.push(field); break; case "fldinst": st.dest = "inst"; break; case "fldrslt": { flush(); st.dest = "body"; const m = field?.inst.match(/HYPERLINK\s+(\\l\s+)?"?([^"\s]+)"?/i); if (m) { st.link = 1; F.par += `<a href="${m[1] ? "#bm-" : ""}${esc(m[2])}">`; } break; }
      case "bkmkstart": st.dest = "mark"; st.mark = { name: "" }; break; case "shppict": case "object": case "result": case "shptxt": case "listtext": case "pntext": break; case "shprslt": st.dest = "skip"; break;
      case "pict": st.dest = "pict"; st.pict = pict = { hex: "", kind: "", bin: null }; break; case "pngblip": case "jpegblip": if (pict) pict.kind = w; break; case "bin": if (pict && a > 0) pict.bin = raw.slice(p, p + a); p += Math.max(0, a || 0); break;
      default: if (SKIP.has(w)) st.dest = "skip";
    } };
  while (p < n) { const c = s[p];
    if (c === "{") { flush(); stack.push(st); st = { ...st, flow: null, link: 0, field: null }; star = false; p++; skip = 0; }
    else if (c === "}") { flush(); if (st.dest === "mark" && st.mark) { const id = st.mark.name.trim(); if (id && !id.startsWith("_")) F.par += `<a id="bm-${esc(id)}"></a>`; } close(); if (st.style && st.dest === "style") { const m = st.style.name.match(/^\s*(?:heading|заголовок|überschrift|titre|título)\s*(\d)/i); if (m && st.style.lvl == null) st.style.lvl = m[1] - 1; } if (st.link) F.par += "</a>"; if (st.field) field = st.field.up; if (st.flow) { if (F.par.trim()) para(); notes[st.note][1] = F.out.filter(Boolean).join(""); F = flows.pop(); } st = stack.pop() || st; p++; skip = 0; if (!stack.length && F.out.length) break; }
    else if (c === "\\") { const d = s[p + 1]; if (/[a-z]/i.test(d || "")) { let q = p + 1; while (q < n && /[a-z]/i.test(s[q])) q++; const w = s.slice(p + 1, q); let e = q; if (s[e] === "-") e++; const ds = e; while (e < n && s[e] >= "0" && s[e] <= "9") e++; const a = e > ds ? parseInt(s.slice(q, e)) : null; p = a === null ? q : e; if (s[p] === " ") p++; if (star && st.dest !== "skip" && !/^(shppict|bkmkstart|fldinst|footnote|cs|pn|ud)$/.test(w)) { st.dest = "skip"; star = false; continue; } star = false; if (skip && w !== "u" && !(w in FLAGS)) { skip--; continue; }
          if (w === "cell") { flush(); if (F.par) { F.pp.tbl = 1; para(); } (F.cells ||= []).push(F.cell || ""); F.cell = ""; } else if (st.dest === "skip" && w !== "bin") continue; else word(w, a); }
      else if (d === "'") { const h = parseInt(s.substr(p + 2, 2), 16); p += 4; if (!isNaN(h)) byte(h); } else if (d === "*") { star = true; p += 2; } else if (d === "\n" || d === "\r") { p += 2; if (st.dest === "body") para(); } else { p += 2; if (skip) { skip--; continue; } if (d === "-" || d === "|" || d === ":") continue; if (d in SIGN) put(SIGN[d]); else if (d) byte(d.charCodeAt(0)); } }
    else if (c === "\r" || c === "\n") p++;
    else if (st.dest === "pict") { let q = p; while (q < n && s[q] !== "\\" && s[q] !== "{" && s[q] !== "}") q++; if (pict) pict.hex += s.slice(p, q); p = q; }
    else if (st.dest === "font" && c === ";") p++; else { byte(raw[p]); p++; }
  }
  if (F.par.trim()) para(); rows(); if (!F.out.join("").replace(/<[^>]+>/g, "").trim()) throw new Sorry("notext"); const clean = s => s.replace(/\s+/g, " ").trim();
  return chapters(F.out.filter(Boolean).join("\n"), { meta: { title: clean(meta.title), author: clean(meta.author) }, css: [{ text: LOOK, base: "" }], notes, asset: src => src.startsWith("pic:") ? new Blob([pics[+src.slice(4)]]) : null });
}
