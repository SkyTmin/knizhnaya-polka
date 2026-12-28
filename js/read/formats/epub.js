import { xml, html, local, words, join } from "./xml.js";
import { guess } from "../letters.js";
import { Sorry } from "../sorry.js";

const FONTS = /idpf\.org\/2008\/embedding|ns\.adobe\.com\/pdf\/enc#RC/; // так «запутывают» шрифты, это не защита книги
export async function read(zip) {
  const raw = async p => { const b = await zip.bytes(p); return b && new TextDecoder(guess(b, String.fromCharCode(...b.subarray(0, 200)).match(/encoding=["']([\w-]+)/)?.[1])).decode(b); };
  const box = await raw("META-INF/container.xml"), opfPath = (box && local(xml(box), "rootfile")[0]?.getAttribute("full-path")) || zip.names.find(n => /\.opf$/i.test(n)); if (!opfPath || !zip.has(opfPath)) throw new Sorry("nobook");
  const enc = await raw("META-INF/encryption.xml"), hidden = new Map();
  if (enc) for (const d of local(xml(enc), "EncryptedData")) { const way = local(d, "EncryptionMethod")[0]?.getAttribute("Algorithm") || "", uri = local(d, "CipherReference")[0]?.getAttribute("URI") || ""; if (FONTS.test(way)) hidden.set(decodeURIComponent(uri), way); else throw new Sorry("locked"); }
  const opf = xml(await raw(opfPath)), one = n => local(opf, n)[0], id = one("package")?.getAttribute("unique-identifier"), uid = words(local(opf, "identifier").find(e => e.getAttribute("id") === id) || one("identifier"));
  const items = new Map(local(opf, "item").map(e => [e.getAttribute("id"), { path: join(opfPath, e.getAttribute("href") || "").path, type: e.getAttribute("media-type") || "", props: (e.getAttribute("properties") || "").split(/\s+/) }])), spine = one("spine");
  const metas = local(opf, "meta"), ref = metas.filter(m => m.getAttribute("property") && m.getAttribute("refines")), prop = (el, p) => words(ref.find(m => m.getAttribute("refines") === "#" + el.getAttribute("id") && m.getAttribute("property") === p));
  const people = local(opf, "creator"), role = e => e.getAttribute("opf:role") || prop(e, "role"), authors = people.filter(e => !role(e) || role(e) === "aut"), col = metas.find(m => m.getAttribute("property") === "belongs-to-collection"), mc = n => metas.find(m => m.getAttribute("name") === n)?.getAttribute("content");
  const meta = { title: words(one("title")), author: (authors.length ? authors : people).map(words).filter(Boolean).join(", "), lang: words(one("language")), about: words(html(words(one("description"))).body), year: words(one("date")).match(/\d{4}/)?.[0] || "", series: words(col) || mc("calibre:series") || "", num: (col && prop(col, "group-position")) || mc("calibre:series_index") || "", rtl: spine?.getAttribute("page-progression-direction") === "rtl" };
  const css = [], seen = new Set(), sections = [], byPath = new Map();
  const addCss = async (path) => { if (seen.has(path)) return; seen.add(path); const s = await raw(path); if (s == null) return; for (const m of s.matchAll(/@import\s+(?:url\()?["']?([^"');]+)/gi)) await addCss(join(path, m[1]).path); css.push({ text: s, base: path }); };
  let spineRefs = local(opf, "itemref").map(e => ({ it: items.get(e.getAttribute("idref")), aside: e.getAttribute("linear") === "no" })).filter(x => x.it); if (!spineRefs.length) spineRefs = [...items.values()].filter(i => /html/.test(i.type)).map(it => ({ it }));
  const inline = [];
  for (const { it, aside } of spineRefs) {
    if (byPath.has(it.path)) continue; byPath.set(it.path, sections.length);
    if (/^image\//.test(it.type)) { const d = html(`<body><img src="${it.path.split("/").pop().replace(/[^\w.%-]/g, encodeURIComponent)}"></body>`); sections.push({ root: d.body, base: it.path, key: it.path }); continue; }
    const s = await raw(it.path); if (s == null) continue; const d = html(s);
    for (const l of d.querySelectorAll("link[href]")) if (/css|stylesheet/i.test(l.getAttribute("type") + l.getAttribute("rel"))) await addCss(join(it.path, l.getAttribute("href")).path);
    for (const l of d.querySelectorAll("style")) if (!inline.includes(l.textContent)) { inline.push(l.textContent); css.push({ text: l.textContent, base: it.path }); }
    const nav = it.props.includes("nav") && !d.body.querySelector("p,img"); sections.push({ root: d.body, base: it.path, key: it.path, name: words(d.querySelector("h1,h2,h3")).slice(0, 120), note: aside || nav }); if (nav) sections.pop(), byPath.delete(it.path); // служебное оглавление у нас своё
  }
  if (!sections.length) throw new Sorry("nobook");
  const toc = [], add = (label, base, href, level) => { const h = href && join(base, href), t = words(label); if (t) toc.push({ t, to: h ? `${h.path}#${h.hash}` : toc.at(-1)?.to || "", level }); };
  const navItem = [...items.values()].find(i => i.props.includes("nav")), ncx = items.get(spine?.getAttribute("toc")) || [...items.values()].find(i => i.type === "application/x-dtbncx+xml");
  if (navItem) { const s = await raw(navItem.path), d = s && html(s), n = d && ([...d.querySelectorAll("nav")].find(x => /toc/.test(x.getAttribute("epub:type") || x.getAttribute("role") || "")) || d.querySelector("nav")); const walk = (ol, l) => { for (const li of ol.children) { if (li.localName !== "li") continue; const a = [...li.children].find(c => /^(a|span)$/.test(c.localName)) || li.querySelector("a"); if (a) add(a, navItem.path, a.getAttribute("href"), l); for (const c of li.children) if (c.localName === "ol") walk(c, l + 1); } }; const ol = n?.querySelector("ol"); if (ol) walk(ol, 0); }
  if (!toc.length && ncx) { const s = await raw(ncx.path); if (s) { const kids = (e, n) => [...e.children].filter(c => (c.localName || c.nodeName).replace(/^.*:/, "") === n), walk = (e, l) => { for (const p of kids(e, "navPoint")) { add(kids(p, "navLabel")[0], ncx.path, kids(p, "content")[0]?.getAttribute("src"), l); walk(p, l + 1); } }; const m = local(xml(s), "navMap")[0]; if (m) walk(m, 0); } }
  const plain = async (path, type) => { let b = await zip.bytes(path); if (!b) return null; const way = hidden.get(path); if (way) b = await unveil(b, way, uid); return new Blob([b], { type }); };
  const cov = [...items.values()].find(i => i.props.includes("cover-image")) || items.get(mc("cover")) || [...items.values()].find(i => /^image\//.test(i.type) && /cover/i.test(i.path)), guide = local(opf, "reference").find(r => /cover/.test(r.getAttribute("type") || ""));
  let cover = cov && /^image\//.test(cov.type) ? await plain(cov.path, cov.type) : null;
  if (!cover) { const p = guide ? join(opfPath, guide.getAttribute("href") || "").path : spineRefs[0].it.path, s = /html?$/i.test(p) && await raw(p), im = s && html(s).querySelector("img,image"), src = im && (im.getAttribute("src") || im.getAttribute("xlink:href") || im.getAttribute("href")); if (src) cover = await plain(join(p, src).path, ""); }
  return { meta, cover, css, sections, toc, fixed: metas.some(m => m.getAttribute("property") === "rendition:layout" && /pre-paginated/.test(words(m))),
    asset: (src, base) => /^(data|blob):/i.test(src) ? fetch(src).then(r => r.blob()) : /^\w+:/.test(src) ? null : plain(join(base, src).path, ""),
    link: (href, base) => { if (/^(https?|mailto|tel):/i.test(href)) return { out: href }; if (/^\w+:/.test(href)) return null; const h = join(base, href); return byPath.has(h.path) ? { to: `${h.path}#${h.hash}` } : null; } };
}
async function unveil(b, way, uid) {
  const adobe = /adobe/.test(way), n = Math.min(b.length, adobe ? 1024 : 1040); let key;
  if (adobe) { const h = uid.replace(/^urn:uuid:/, "").replaceAll("-", ""); key = Uint8Array.from({ length: 16 }, (_, i) => parseInt(h.slice(i * 2, i * 2 + 2), 16)); } else key = new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(uid.replace(/\s/g, ""))));
  const out = b.slice(); for (let i = 0; i < n; i++) out[i] ^= key[i % key.length]; return out;
}
