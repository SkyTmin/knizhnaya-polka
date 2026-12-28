// Разбор XML, который не сдаётся на ошибках: в самодельных книгах их полно.
const VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr|image)$/i;
const NAMED = { nbsp: "\u00a0", mdash: "—", ndash: "–", laquo: "«", raquo: "»", hellip: "…", ldquo: "“", rdquo: "”", bdquo: "„", lsquo: "‘", rsquo: "’", copy: "©", shy: "\u00ad", thinsp: "\u2009", ensp: "\u2002", emsp: "\u2003", bull: "•", middot: "·", sect: "§", para: "¶", deg: "°", times: "×", eacute: "é", egrave: "è", ecirc: "ê", agrave: "à", acirc: "â", ccedil: "ç", ouml: "ö", auml: "ä", uuml: "ü", szlig: "ß", trade: "™", numero: "№" };
const parser = new DOMParser(), broken = d => d.getElementsByTagName("parsererror").length > 0;
export function xml(str) {
  str = str.replace(/^\ufeff?\s+/, "").replace(/<!DOCTYPE[^>[]*(\[[^]*?\])?[^>]*>/i, "").replace(/&([a-zA-Z]+);/g, (m, n) => /^(amp|lt|gt|quot|apos)$/.test(n) ? m : NAMED[n] || "");
  let d = parser.parseFromString(str, "application/xml"); if (!broken(d)) return d;
  const fixed = str.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-f]+);)/gi, "&amp;").replace(/<(?![\/?!a-zA-Z])/g, "&lt;");
  d = parser.parseFromString(fixed, "application/xml"); return broken(d) ? loose(fixed) : d;
}
function loose(s) { // собираем дерево сами: лишние закрывающие теги пропускаем, забытые дописываем
  const root = document.implementation.createDocument(null, "loose"), stack = [root.documentElement], ns = { xlink: "http://www.w3.org/1999/xlink", l: "http://www.w3.org/1999/xlink", xml: "http://www.w3.org/XML/1998/namespace" };
  const un = t => t.replace(/&(#x?[\da-f]+|amp|lt|gt|quot|apos);/gi, (m, e) => { if (e[0] !== "#") return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[e.toLowerCase()]; try { return String.fromCodePoint(e[1] === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)); } catch { return ""; } });
  const re = /<!--[^]*?-->|<!\[CDATA\[([^]*?)\]\]>|<\?[^]*?\?>|<![^>]*>|<(\/?)([a-zA-Z][\w:.-]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>|([^<]+|<)/g; let m;
  while ((m = re.exec(s))) {
    const top = stack.at(-1); if (m[1] != null) { top.append(m[1]); continue; } if (m[5] != null) { top.append(un(m[5])); continue; } if (!m[3]) continue;
    if (m[2]) { const i = stack.findLastIndex(e => e.nodeName === m[3]); if (i > 0) stack.length = i; continue; }
    let el; try { el = root.createElement(m[3]); } catch { continue; }
    for (const a of m[4].matchAll(/([\w:.-]+)\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+)/g)) { const v = un(a[2].replace(/^["']|["']$/g, "")), p = a[1].split(":"); try { p.length > 1 && ns[p[0]] ? el.setAttributeNS(ns[p[0]], a[1], v) : a[1].startsWith("xmlns") ? 0 : el.setAttribute(a[1], v); } catch { /* кривое имя свойства */ } }
    top.append(el); if (!/\/\s*$/.test(m[4])) stack.push(el); if (stack.length > 400) stack.length = 400;
  }
  return root;
}
export function html(str) { // страницы книг читаем как обычный HTML: он прощает ошибки. Самозакрытые теги раскрываем, иначе <a/> проглотит полкниги
  return parser.parseFromString(str.replace(/^\ufeff?\s*<\?xml[^>]*\?>/, "").replace(/<([a-zA-Z][\w:.-]*)((?:\s(?:"[^"]*"|'[^']*'|[^<>"'])*?)?)\/>/g, (m, n, a) => VOID.test(n) || /^(path|rect|circle|line|polygon|polyline|ellipse|use|stop)$/i.test(n) ? m : `<${n}${a}></${n}>`), "text/html");
}
export const local = (el, name) => [...el.getElementsByTagName("*")].filter(e => (e.localName || e.nodeName).replace(/^.*:/, "") === name);
export const words = el => (el?.textContent || "").replace(/\s+/g, " ").trim();
export function join(base, href) { // адрес внутри архива
  let [p, hash] = [href.replace(/#.*$/, ""), href.includes("#") ? href.replace(/^[^#]*#/, "") : ""]; try { p = decodeURIComponent(p); } catch { /* оставим как есть */ } try { hash = decodeURIComponent(hash); } catch { /* и это */ }
  const out = !p ? base.split("/") : p.startsWith("/") ? [] : base.split("/").slice(0, -1); if (p) for (const s of p.split("/")) s === ".." ? out.pop() : s && s !== "." && out.push(s);
  return { path: out.join("/"), hash };
}
