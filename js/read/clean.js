// Книга это чужой файл. Отсюда выходит только то, что мы разрешили: без программ, внешних адресов и цветов, которые спорят с темой.
const KEEP = new Set("p div section article header footer aside main h1 h2 h3 h4 h5 h6 blockquote pre code kbd samp ul ol li dl dt dd table caption colgroup col thead tbody tfoot tr td th figure figcaption hr br wbr span a b i em strong u s del ins sub sup small cite q abbr dfn var mark ruby rt rp bdi bdo time address math mi mn mo ms mtext mrow mfrac msqrt mroot msub msup msubsup munder mover munderover mtable mtr mtd mspace mfenced mstyle".split(" "));
const TURN = { nav: "div", body: "div", html: "div", center: "div", font: "span", big: "span", tt: "code", strike: "s", listing: "pre", xmp: "pre", acronym: "abbr", hgroup: "div", details: "div", summary: "div", marquee: "div" };
const DROP = new Set("script style link meta title head iframe frame frameset object embed applet form input button select option textarea video audio source track canvas template noscript param dialog base map area annotation annotation-xml".split(" "));
export const BLOCK = new Set("p div section article header footer aside main h1 h2 h3 h4 h5 h6 blockquote pre ul ol li dl dt dd table caption thead tbody tfoot tr td th figure figcaption hr address".split(" "));

/* ---------- Стили книги ---------- */
const PROPS = new Set("text-align text-indent text-transform text-decoration text-decoration-line font-style font-weight font-variant font-variant-caps font-size letter-spacing word-spacing vertical-align margin-top margin-right margin-bottom margin-left padding-top padding-right padding-bottom padding-left border-top-style border-right-style border-bottom-style border-left-style border-top-width border-right-width border-bottom-width border-left-width border-collapse list-style-type list-style-position display float clear white-space break-before break-after break-inside page-break-before page-break-after width max-width direction unicode-bidi writing-mode hyphens text-combine-upright quotes content".split(" "));
const EM = { px: 1 / 16, pt: 1 / 12, pc: 1, cm: 2.36, mm: .236, in: 6 };
const size = v => v.replace(/(-?[\d.]+)(px|pt|pc|cm|mm|in)\b/g, (m, n, u) => { const x = +n * EM[u]; return Math.abs(x) < .09 && u === "px" ? m : `${+x.toFixed(3)}em`; }).replace(/([\d.]+)rem/g, "$1em");
const side = v => { const m = v.match(/^(-?[\d.]+)(em|%)$/); return m ? Math.max(m[2] === "em" ? -2 : -10, Math.min(+m[1], m[2] === "em" ? 4 : 25)) + m[2] : v; }; // широкие поля съели бы экран телефона
function decl(style, out = []) {
  for (const p of style) {
    if (!PROPS.has(p)) continue;
    let v = style.getPropertyValue(p).trim(); if (!v || /url\(|expression|var\(|javascript|image|attr\(/i.test(v) || v.length > 200) continue;
    if (p === "display" && !/^(block|inline|inline-block|none|list-item|table|table-row|table-cell|table-row-group|table-caption)$/.test(v)) continue;
    if (p === "writing-mode" || p === "direction" && v === "ltr") continue;
    if (/^(width|max-width)$/.test(p) && !/%$/.test(v)) continue;
    if (/^(margin|padding)/.test(p) || p === "text-indent") { v = size(v); if (/left|right/.test(p)) v = side(v); if (/top|bottom/.test(p)) v = v.replace(/^([\d.]+)em$/, (m, n) => Math.min(+n, 6) + "em"); if (/vh|vw|calc/.test(v)) continue; }
    else if (p === "font-size") { v = size(v).replace(/^([\d.]+)em$/, (m, n) => Math.min(Math.max(+n, .6), 2.4) + "em"); if (/v[hw]|calc/.test(v)) continue; }
    else if (/spacing|width/.test(p)) v = size(v);
    if (p === "text-align" && /justify|left|start/.test(v)) { out.push(`${p}:var(--al,${v})`); continue; } // выключку выбирает читатель
    out.push(`${p}:${v}`);
  }
  return out;
}
const probe = document.createElement("i");
export const inline = text => { probe.style.cssText = ""; probe.style.cssText = text; return decl(probe.style).join(";"); };
const rename = sel => sel.replace(/\.(-?[_a-zA-Z\u0080-\uffff][\w\u0080-\uffff-]*)/g, ".b-$1").replace(/#(-?[_a-zA-Z][\w-]*)/g, ".i-$1").replace(/(^|[\s>+~,(])(?:html|body|:root)(?![\w-])/gi, "$1.bk");
export function css(text, scope, fonts) { // scope: селектор, внутри которого живёт книга. fonts: сюда складываем @font-face
  const sheet = new CSSStyleSheet(); try { sheet.replaceSync(text.replace(/@import[^;]+;/gi, "").replace(/@charset[^;]+;/gi, "")); } catch { return ""; }
  let out = ""; const walk = rules => { for (const r of rules) {
    if (r instanceof CSSStyleRule) {
      if (/[{}<]|\\|epub\||:has|::(?!before|after|first-l)/.test(r.selectorText)) continue;
      const d = decl(r.style), ff = r.style.getPropertyValue("font-family"), sels = rename(r.selectorText).split(",").map(s => s.trim()).filter(Boolean);
      const put = (list, pre) => sels.map(s => s === ".bk" ? pre : s.startsWith(".bk ") || s.startsWith(".bk>") ? pre + s.slice(3) : `${pre} ${s}`).join(",") + `{${list}}`;
      const vis = d.filter(x => !x.startsWith("content") || /::?(before|after)/.test(r.selectorText)); if (vis.length) out += put(vis.join(";"), scope);
      if (ff && fonts && !/[;{}<]|url/.test(ff)) out += put(`font-family:${ff.replace(/(["']?)([^,"']+)\1/g, (m, q, n) => `"${fonts.key}${n.trim()}","${n.trim()}"`)}`, scope + ".own");
    } else if (r instanceof CSSMediaRule) { if (/screen|all|^\(/.test(r.conditionText) && !/print|amzn-mobi|dark/.test(r.conditionText)) walk(r.cssRules); }
    else if (r instanceof CSSFontFaceRule && fonts) { const g = p => r.style.getPropertyValue(p), src = g("src").match(/url\(["']?([^"')]+)/)?.[1]; if (src) fonts.list.push({ name: g("font-family").replace(/["']/g, "").trim(), src, weight: g("font-weight") || "400", style: g("font-style") || "normal" }); }
  } }; walk(sheet.cssRules); return out;
}

/* ---------- Разметка ---------- */
const num = v => /^\d{1,4}$/.test(v || "") ? v : null;
/* hook: img(el, адрес) → {key, w, h} или null; link(адрес) → {to} или {out} или null; id(имя) отмечает место, на которое есть ссылки */
export async function clean(root, hook) {
  const doc = document.implementation.createHTMLDocument(""), body = doc.createElement("div");
  async function image(src, from, to) {
    const got = src && await hook.img(src); if (!got) return;
    const im = doc.createElement("img"); im.setAttribute("data-a", got.key); im.setAttribute("style", `--w:${got.w};--h:${got.h}`); const alt = from?.getAttribute?.("alt"); im.setAttribute("alt", alt || ""); names(from, im); to.append(im);
  }
  const names = (from, to) => { const c = from?.getAttribute?.("class"), own = [...(c ? c.split(/\s+/).filter(x => /^[\w\u0080-\uffff-]{1,60}$/.test(x)).slice(0, 8).map(x => "b-" + x) : []), ...(from?.id && /^[\w-]{1,60}$/.test(from.id) && hook.styled?.has(from.id) ? ["i-" + from.id] : [])]; if (own.length) to.className = own.join(" "); };
  async function walk(node, out, pre) {
    for (let k = node.firstChild; k; k = k.nextSibling) {
      if (k.nodeType === 3 || k.nodeType === 4) { let s = k.nodeValue.replace(/[\u00ad\ufeff\u200b\u0000-\u0008\u000b\u000e-\u001f]/g, ""); if (!pre) s = s.replace(/[ \t\r\n\f]+/g, " "); else s = s.replace(/\r\n?/g, "\n"); if (s) out.append(s); continue; }
      if (k.nodeType !== 1) continue;
      const tag = k.localName.toLowerCase().replace(/^.*:/, "");
      const id = k.getAttribute("id") || (tag === "a" ? k.getAttribute("name") : null); if (id && hook.id(id)) { const m = doc.createElement("span"); m.setAttribute("data-i", hook.id(id)); out.append(m); }
      if (tag === "img" || tag === "image") { await image(k.getAttribute("src") || k.getAttribute("href") || k.getAttribute("xlink:href") || k.getAttributeNS("http://www.w3.org/1999/xlink", "href"), k, out); continue; }
      if (tag === "svg") { const im = [...k.getElementsByTagName("*")].filter(e => e.localName === "image"); if (im.length) for (const i of im) await image(i.getAttribute("href") || i.getAttribute("xlink:href") || i.getAttributeNS("http://www.w3.org/1999/xlink", "href"), i, out); else if (hook.svg) { const got = await hook.svg(k); if (got) { const e = doc.createElement("img"); e.setAttribute("data-a", got.key); e.setAttribute("style", `--w:${got.w};--h:${got.h}`); e.setAttribute("alt", ""); out.append(e); } } continue; }
      if (DROP.has(tag)) continue;
      const name = KEEP.has(tag) ? tag : TURN[tag]; if (!name) { await walk(k, out, pre); continue; } // незнакомый тег: сам не нужен, а слова внутри нужны
      const el = doc.createElement(name); names(k, el); let st = k.getAttribute("style") ? inline(k.getAttribute("style")) : "";
      const al = k.getAttribute("align"); if (al && /^(left|right|center|justify)$/i.test(al)) st += `;text-align:${/left|justify/i.test(al) ? `var(--al,${al.toLowerCase()})` : al.toLowerCase()}`; if (tag === "center") st += ";text-align:center";
      if (/^(p|div|blockquote)$/.test(tag)) { // отступы старых файлов Kindle записаны в ширине и высоте
        const w = k.getAttribute("width"), h = k.getAttribute("height"); const len = v => v == null || !/^-?[\d.]+(em|pt|px|%)?$/.test(v) ? null : /[a-z%]$/.test(v) ? v : v + "px";
        if (len(h)) st += ";" + inline(`margin-top:${len(h)}`); if (len(w)) st += ";" + inline(`text-indent:${len(w)}`);
      }
      if (tag === "font") { const z = k.getAttribute("size"), S = { 1: .7, 2: .85, 4: 1.15, 5: 1.4, 6: 1.7, 7: 2, "+1": 1.15, "+2": 1.4, "+3": 1.7, "-1": .85, "-2": .7 }[z]; if (S) st += `;font-size:${S}em`; } if (tag === "big") st += ";font-size:1.2em";
      st = st.replace(/^;+/, ""); if (st) el.setAttribute("style", st);
      for (const a of ["colspan", "rowspan", "start", "value"]) if (num(k.getAttribute(a))) el.setAttribute(a, k.getAttribute(a));
      for (const a of ["lang", "dir"]) { const v = k.getAttribute(a) || (a === "lang" && k.getAttribute("xml:lang")); if (v && /^[\w-]{2,20}$/.test(v)) el.setAttribute(a, v); }
      if (tag === "ol" && /^[1aAiI]$/.test(k.getAttribute("type") || "")) el.setAttribute("type", k.getAttribute("type"));
      if (tag === "a") { const href = k.getAttribute("href") || k.getAttribute("xlink:href") || k.getAttributeNS("http://www.w3.org/1999/xlink", "href"), l = href && hook.link(href); if (l?.to) { el.setAttribute("data-l", l.to); if (/noteref/.test(`${k.getAttribute("epub:type")} ${k.getAttribute("role")} ${k.getAttributeNS("http://www.idpf.org/2007/ops", "type")} ${k.getAttribute("type")}`) || k.getAttribute("type") === "note") el.setAttribute("data-n", ""); } else if (l?.out) { el.setAttribute("href", l.out); el.setAttribute("target", "_blank"); el.setAttribute("rel", "noopener noreferrer"); } }
      out.append(el); await walk(k, el, pre || name === "pre" || /white-space:\s*pre/.test(st));
    }
  }
  names(root, body); if (root.getAttribute?.("id") && hook.id(root.getAttribute("id"))) { const m = doc.createElement("span"); m.setAttribute("data-i", hook.id(root.getAttribute("id"))); body.append(m); }
  await walk(root, body, false); tidy(body, doc); return body;
}
const blockish = n => n?.nodeType === 1 && (BLOCK.has(n.localName) || n.localName === "br");
function tidy(body, doc) { // пробелы между абзацами не текст: без них место в книге считается одинаково всегда
  const w = doc.createTreeWalker(body, 4), gone = []; while (w.nextNode()) { const n = w.currentNode, p = n.parentNode; if (n.data !== " " || p.closest("pre")) { if (blockish(n.previousSibling) || (!n.previousSibling && blockish(p))) n.data = p.closest("pre") ? n.data : n.data.replace(/^ /, ""); continue; } if (!n.previousSibling || !n.nextSibling || blockish(n.previousSibling) || blockish(n.nextSibling)) gone.push(n); }
  gone.forEach(n => { if (!(n.previousSibling || n.nextSibling) && !blockish(n.parentNode)) return; n.remove(); });
  for (const t of [...body.querySelectorAll("table")]) { const d = doc.createElement("div"); d.className = "tbl"; t.replaceWith(d); d.append(t); }
}
