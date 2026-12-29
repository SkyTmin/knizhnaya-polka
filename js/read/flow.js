// Показывает текст книги: страницами или лентой. Место всегда хранится номером знака, поэтому шрифт, поворот и ширина его не сбивают.
import * as vault from "./vault.js";
import { rangeAt, offsetOf } from "./norm.js";
import { hyphenate, native } from "./hyphen.js";
import * as grab from "./grab.js";

const calm = matchMedia("(prefers-reduced-motion:reduce)"), idle = f => (globalThis.requestIdleCallback || (g => setTimeout(g, 60)))(f, { timeout: 900 });
export const partOf = (parts, at) => { let a = 0, b = parts.length - 1; while (a < b) { const m = a + b + 1 >> 1; parts[m].start <= at ? a = m : b = m - 1; } return a; };

export class Flow {
  constructor(stage, data, on) { this.stage = stage; this.d = data; this.on = on; this.sheets = new Map(); this.urls = new Map(); this.raw = new Map(); this.at = 0; this.page = 0; this.n = 0; this.turning = null; this.job = 0; this.life = 0; this.pick = true; this.bind(); }
  /* ---------- Кусок книги → элемент на экране ---------- */
  async url(key) { if (!this.urls.has(key)) this.urls.set(key, vault.get("assets", [this.d.id, key]).then(r => r ? URL.createObjectURL(vault.unpack(r)) : "").catch(() => "")); return this.urls.get(key); }
  async html(n) { if (!this.raw.has(n)) { this.raw.set(n, vault.get("parts", [this.d.pid || this.d.id, n]).then(r => r?.html || "")); if (this.raw.size > 12) this.raw.delete(this.raw.keys().next().value); } return this.raw.get(n); }
  async make(n, ghost) {
    const html = await this.html(n), t = document.createElement("template"); t.innerHTML = html; const root = t.content.firstElementChild, bk = document.createElement("div"); bk.className = `bk ${root?.className || ""}${this.look.own ? " own" : ""}`; bk.lang = this.d.lang || ""; if (root?.getAttribute("style")) bk.setAttribute("style", root.getAttribute("style")); if (this.d.rtlText) bk.dir = "rtl";
    if (root) bk.append(...root.childNodes); if (this.look.hyph && !native(this.d.lang)) hyphenate(bk, this.d.lang);
    if (!ghost) await Promise.all([...bk.querySelectorAll("img[data-a]")].map(async i => { i.src = await this.url(i.dataset.a); i.draggable = false; }));
    const s = document.createElement("div"); s.className = "bkpart"; s.dataset.n = n; s.append(bk); return { el: s, bk, n, pages: 1 };
  }
  plain(s) { // книга набрана по центру целиком: так бывает у файлов из переделочных программ. Длинные абзацы ставим так, как выбрал читатель, а короткие строки по центру не трогаем
    if (this.look.own) return s; if (!(this.mid ??= /text-align:\s*(-webkit-)?center/.test(this.d.css || "")) && !/text-align:\s*center/.test(s.bk.innerHTML)) return s;
    const l = [...s.bk.querySelectorAll("p,div,li,blockquote")].filter(e => !e.closest(".tbl,table,figure,h1,h2,h3,h4,h5,h6") && !e.querySelector("p,div,li,blockquote,h1,h2,h3,h4,h5,h6,img")), mid = new Map(l.map(e => [e, /center/.test(getComputedStyle(e).textAlign)])), long = l.filter(e => e.textContent.length > 130), odd = long.filter(e => mid.get(e)); if (!odd.length) return s;
    const all = odd.length > 2 && odd.length > long.length / 2; for (const e of all ? l.filter(e => mid.get(e) && /[\p{L}\p{N}]/u.test(e.textContent)) : odd) e.style.textAlign = "var(--al)"; return s;
  }
  count(s) { const { W, m, cw, cols } = this.box; s.pages = Math.max(1, Math.ceil(Math.round((s.bk.scrollWidth + 2 * m) / (cw + 2 * m)) / cols)); return s; }
  async sheet(n) { // готовый кусок в режиме страниц
    if (n < 0 || n >= this.d.parts.length) return null; const life = this.life; let s = this.sheets.get(n); if (s) return s.ready;
    s = {}; s.ready = (async () => { const x = await this.make(n); if (life !== this.life) return null; x.el.style.visibility = "hidden"; this.stage.append(x.el); this.plain(x); this.count(x); Object.assign(s, x); this.on.drawn?.(s); return s; })(); this.sheets.set(n, s); return s.ready;
  }
  async scale() { // издатель мог набрать всю книгу мелко или крупно: находим её обычный размер, чтобы «19» у всех книг значило одно и то же
    const p = this.d.parts, n = p.reduce((a, x, i) => x.len > p[a].len ? i : a, 0), x = await this.make(n, true), sum = {}; x.el.classList.add("bkghost"); this.stage.style.setProperty("--fs", "100px"); this.stage.append(x.el); const base = 100, w = document.createTreeWalker(x.bk, 4); for (let k = 0; w.nextNode() && k < 900; k++) { const l = w.currentNode.data.trim().length; if (l) { const z = (parseFloat(getComputedStyle(w.currentNode.parentElement).fontSize) / base).toFixed(3); sum[z] = (sum[z] || 0) + l; } } x.el.remove();
    const top = Object.entries(sum).sort((a, b) => b[1] - a[1])[0]; return top ? Math.max(.5, Math.min(2, +top[0])) : 1;
  }
  /* ---------- Размеры ---------- */
  setup(look) { // look: настройки вида; зовём при открытии, повороте и смене шрифта
    this.look = look; this.life++; this.job++; for (const s of this.sheets.values()) s.el?.remove(); this.sheets.clear(); this.stage.replaceChildren(); this.stage.scrollTop = 0;
    const r = this.stage.getBoundingClientRect(), W = Math.floor(r.width), H = Math.floor(r.height), scroll = look.flow === "scroll", wide = !scroll && look.two && W >= 760 && W > H * 1.05, m = Math.round(Math.max(10, Math.min(W * .16, (wide ? W / 2 : W) * look.margin / 100)));
    const limit = Math.round(look.size * 42), cols = wide ? 2 : 1; let mm = m; if ((W - 2 * m * cols) / cols > limit) mm = Math.floor((W - limit * cols) / 2 / cols); // длинную строку читать тяжело
    const cw = Math.floor((W - 2 * mm * cols) / cols); this.box = { W: cols * (cw + 2 * mm), H, m: mm, cw, cols, scroll, pad: Math.floor((W - cols * (cw + 2 * mm)) / 2), rw: W };
    const line = Math.round(look.size * look.line), h = scroll ? H : Math.floor(H / line) * line; const st = this.stage.style;
    st.setProperty("--cw", cw + "px"); st.setProperty("--m", mm + "px"); st.setProperty("--ph", h + "px"); st.setProperty("--lh", line + "px"); st.setProperty("--fs", +(look.size / (this.d.fs || 1)).toFixed(2) + "px"); st.setProperty("--mh", Math.floor(h * .96) + "px"); st.setProperty("--pw", this.box.W + "px"); st.setProperty("--cols", cols);
    this.stage.classList.toggle("scroll", scroll); this.counts = null;
  }
  fits() { const r = this.stage.getBoundingClientRect(), w = Math.floor(r.width), h = Math.floor(r.height); return !this.box || !w || !h || (w === this.box.rw && h === this.box.H); } // место под текст всё ещё то, на которое набрано
  total() { return this.counts?.reduce((a, b) => a + b, 0) || 0; }
  usual() { return this.counts ? this.d.chars / this.total() : 0; } // знаков на обычной странице
  before(n) { let k = 0; for (let i = 0; i < n; i++) k += this.counts[i]; return k; }
  async measure() { // сколько всего страниц: считаем потихоньку, пока человек читает
    const job = ++this.job, { parts } = this.d, out = []; if (this.box.scroll) return; await new Promise(r => setTimeout(r, 400));
    for (let n = 0; n < parts.length; n++) { if (job !== this.job) return; const had = this.sheets.get(n); if (had?.bk) { out.push(had.pages); continue; } const x = await this.make(n, true); if (job !== this.job) return; x.el.classList.add("bkghost"); this.stage.append(x.el); this.plain(x); this.count(x); out.push(x.pages); x.el.remove(); await new Promise(idle); }
    if (job !== this.job) return; this.counts = out; this.tell();
  }
  /* ---------- Где что стоит ---------- */
  colAt(s, off) { const l = s.bk.getBoundingClientRect().left, r = rangeAt(s.bk, Math.max(0, Math.min(off, this.d.parts[s.n].len - 1))).getClientRects(), q = r[0]; if (!q) return 0; return Math.floor((q.left - l + 1) / this.box.W); }
  pageStart(s, page) { // первый знак страницы: ищем делением пополам
    if (page <= 0) return 0; let a = 0, b = this.d.parts[s.n].len; while (a < b) { const m = a + b >> 1; this.colAt(s, m) >= page ? b = m : a = m + 1; } return a;
  }
  topOf(s, off) { const r = rangeAt(s.bk, Math.max(0, Math.min(off, this.d.parts[s.n].len - 1))).getClientRects()[0] || s.el.getBoundingClientRect(); return r.top - this.stage.getBoundingClientRect().top + this.stage.scrollTop; }
  offAtY(s, y) { let a = 0, b = this.d.parts[s.n].len; const t = this.stage.getBoundingClientRect().top; while (a < b) { const m = a + b >> 1, r = rangeAt(s.bk, m).getClientRects()[0]; r && r.top - t >= y ? b = m : a = m + 1; } return a; }
  /* ---------- Показать место ---------- */
  async show(at, dir) { at = Math.max(0, Math.min(at, this.d.chars - 1)); this.at = at; if (!this.fits()) this.on.fit?.(); if (this.box.scroll) return this.showScroll(at);
    const n = partOf(this.d.parts, at), life = this.life, s = await this.sheet(n); if (!s || life !== this.life) return; const page = Math.min(s.pages - 1, Math.max(0, this.colAt(s, at - this.d.parts[n].start))); this.n = n; this.page = page; this.place(); this.settle(); if (!this.counts) this.measure(); }
  x(s, page) { return this.box.pad - page * this.box.W; }
  place(dx = 0, slide = false) {
    const { W, pad } = this.box; for (const s of this.sheets.values()) { if (!s.el) continue; let x = null; if (s.n === this.n) x = this.x(s, this.page) + dx; else if (s.n === this.n + 1 && this.page === this.sheets.get(this.n).pages - 1) x = pad + W + dx; else if (s.n === this.n - 1 && this.page === 0) x = pad - W - (s.pages - 1) * W + dx;
      s.el.style.transition = slide ? "transform .26s cubic-bezier(.25,.8,.35,1)" : "none"; s.el.style.visibility = x === null || (!dx && !slide && s.n !== this.n) ? "hidden" : ""; if (x !== null) s.el.style.transform = `translate3d(${x}px,0,0)`; }
  }
  settle() { // страница встала: запоминаем место и готовим соседей
    const s = this.sheets.get(this.n), p = this.d.parts[this.n]; this.start = p.start + this.pageStart(s, this.page); this.end = this.page >= s.pages - 1 ? p.start + p.len : p.start + this.pageStart(s, this.page + 1); this.tell();
    const n = this.n; idle(async () => { if (n !== this.n) return; await this.sheet(n + 1); await this.sheet(n - 1); for (const [k, x] of this.sheets) if (Math.abs(k - this.n) > 1 && x.el) { x.el.remove(); this.sheets.delete(k); } });
  }
  tell() { if (this.box.scroll) return this.on.move({ at: this.at, end: this.end ?? this.at }); const c = this.counts, s = this.sheets.get(this.n); if (!s?.el) return; this.on.move({ at: this.at, start: this.start, end: this.end, page: c ? this.before(this.n) + this.page + 1 : 0, pages: this.total(), left: this.left() }); }
  left() { // страниц до конца главы
    const { parts } = this.d; let n = this.n, k = (this.sheets.get(n)?.pages || 1) - this.page - 1; while (this.counts && n + 1 < parts.length && !parts[n + 1].brk) k += this.counts[++n]; return k;
  }
  pageOf(at) { if (!this.counts) return 0; const n = partOf(this.d.parts, at), p = this.d.parts[n]; return this.before(n) + Math.min(this.counts[n], Math.floor((at - p.start) / (p.len || 1) * this.counts[n]) + 1); }
  atPage(no) { if (!this.counts) return null; let n = 0; no = Math.max(1, Math.min(no, this.total())); while (n < this.counts.length - 1 && no > this.counts[n]) no -= this.counts[n++]; const p = this.d.parts[n]; return p.start + Math.floor(p.len * (no - 1) / this.counts[n]); }
  async goPage(no) { if (!this.fits()) return this.show(this.atPage(no) ?? this.at); if (!this.counts || this.box.scroll) return this.show(this.atPage(no) ?? 0); let n = 0; no = Math.max(1, Math.min(no, this.total())); while (n < this.counts.length - 1 && no > this.counts[n]) no -= this.counts[n++]; const life = this.life, s = await this.sheet(n); if (!s || life !== this.life) return; this.n = n; this.page = Math.min(s.pages, no) - 1; this.at = this.d.parts[n].start + this.pageStart(s, this.page); this.place(); this.settle(); }
  async turn(d, from = 0) { // d: +1 вперёд, -1 назад; from: насколько страницу уже сдвинули пальцем
    if (!this.fits()) { if (this.turning) await this.turning; const next = d > 0 ? this.unseen() : (this.start ?? this.at) - 1; from = 0; if (!this.box.scroll && next >= 0 && next < this.d.chars) { await this.show(next); return true; } await this.show(this.box.scroll ? this.at : this.start ?? this.at); }
    if (this.box.scroll) { this.stage.scrollBy({ top: d * (this.box.H - this.look.size * 2.4), behavior: calm.matches ? "auto" : "smooth" }); return true; }
    if (this.turning) await this.turning; const s = this.sheets.get(this.n); if (!s?.el) return false; let n = this.n, page = this.page + d; if (page < 0 || page >= s.pages) { n += d; const t = await this.sheet(n); if (!t) { this.back(from); this.on.edge(d); return false; } page = d > 0 ? 0 : t.pages - 1; }
    const way = calm.matches || document.hidden ? "none" : this.look.anim; let done; this.turning = new Promise(r => done = r);
    if (way === "slide" || (from && way !== "none")) { this.place(from); this.stage.offsetWidth; this.place(-d * this.box.W, true); await new Promise(r => setTimeout(r, 265)); this.n = n; this.page = page; this.place(); }
    else if (way === "none" || !document.startViewTransition) { this.n = n; this.page = page; this.place(); }
    else { const root = document.documentElement; root.dataset.turn = `${way}-${(d > 0) !== !!this.d.rtl ? "next" : "prev"}`; const v = document.startViewTransition(() => { this.n = n; this.page = page; this.place(); }); try { await v.finished; } catch { /* перелистнули ещё раз */ } delete root.dataset.turn; }
    this.at = this.d.parts[n].start + this.pageStart(this.sheets.get(n), page); this.turning = null; done(); this.settle(); return true;
  }
  unseen() { // первый знак, которого читатель ещё не видел: срезанный нижним краем или с новой страницы
    const s = this.sheets.get(this.n), p = this.d.parts[this.n], low = this.stage.getBoundingClientRect().bottom + 1; if (!s?.bk || this.start == null) return this.end ?? this.at; for (let o = this.start; o < this.end; o += 12) { const q = rangeAt(s.bk, o - p.start).getClientRects()[0]; if (q && q.bottom > low) return Math.max(this.start, o - 12); } return this.end; }
  back(from) { if (from) { this.place(from); this.stage.offsetWidth; this.place(0, true); setTimeout(() => { if (!this.turning) this.place(); }, 270); } }
  /* ---------- Лента ---------- */
  async showScroll(at) {
    const life = this.life, n = partOf(this.d.parts, at); this.quiet = true; for (const s of this.sheets.values()) s.el?.remove(); this.sheets.clear(); const s = await this.add(n, true); if (!s || life !== this.life) return;
    while (this.stage.scrollHeight < this.stage.clientHeight * 3 && this.lo + this.sheets.size < this.d.parts.length) await this.add(this.lo + this.sheets.size, true); if (n) await this.add(n - 1, false);
    this.stage.scrollTop = Math.max(0, this.topOf(s, at - this.d.parts[n].start) - 14); this.n = n; this.quiet = false; this.at = at; this.see(true); this.rest = this.stage.scrollTop;
  }
  async add(n, down) { if (n < 0 || n >= this.d.parts.length || this.sheets.has(n)) return null; const life = this.life, x = await this.make(n); if (life !== this.life) return null; const s = { ...x }; if (down) { this.stage.append(s.el); this.plain(s); if (!this.sheets.size) this.lo = n; } else { const h = this.stage.scrollHeight, t = this.stage.scrollTop; this.stage.prepend(s.el); this.plain(s); this.lo = n; this.stage.scrollTop = t + this.stage.scrollHeight - h; } this.sheets.set(n, s); this.on.drawn?.(s); return s; }
  see(first) { // что сейчас видно в ленте
    if (this.quiet || !this.box.scroll || (!first && Math.abs(this.stage.scrollTop - this.rest) < 4)) return; this.rest = null; const top = this.stage.getBoundingClientRect().top, list = [...this.sheets.values()].sort((a, b) => a.n - b.n); let s = list[0], e = s; for (const x of list) { const r = x.el.getBoundingClientRect(); if (r.top <= top + 8) s = x; if (r.top < top + this.box.H) e = x; } if (!s) return;
    this.n = s.n; const at = this.d.parts[s.n].start + this.offAtY(s, 4); if (!first) this.at = Math.min(at, this.d.chars - 1); this.start = this.at; this.end = this.d.parts[e.n].start + this.offAtY(e, this.box.H - 10); this.tell();
  }
  async fill() { if (this.filling || this.quiet) return; this.filling = true; const hi = this.lo + this.sheets.size - 1, { scrollTop: t, scrollHeight: h, clientHeight: c } = this.stage; if (h - t - c < c * 2.5) await this.add(hi + 1, true); if (t < c * 1.5 && this.lo > 0) await this.add(this.lo - 1, false); if (this.sheets.size > 7) { const far = this.n - this.lo > hi - this.n ? this.lo : hi, x = this.sheets.get(far), up = far === this.lo, hh = x.el.offsetHeight; x.el.remove(); this.sheets.delete(far); if (up) { this.lo++; this.stage.scrollTop -= hh; } } this.filling = false; }
  /* ---------- Пальцы ---------- */
  bind() {
    let sx = 0, sy = 0, t0 = 0, way = null, dx = 0, id = null; const st = this.stage, S = { passive: false };
    const wideBox = e => { for (let x = e.target; x && x !== st; x = x.parentElement) if (x.classList?.contains("tbl") || x.localName === "pre") return x.scrollWidth > x.clientWidth + 4; return false; };
    st.addEventListener("touchstart", e => { this.had = this.picked(); if (e.touches.length > 1 || this.box?.scroll) { way = "no"; return; } const t = e.touches[0]; sx = t.clientX; sy = t.clientY; t0 = e.timeStamp; dx = 0; way = this.turning || wideBox(e) ? "no" : null; id = t.identifier; }, { passive: true });
    st.addEventListener("touchmove", e => { if (this.held) way = "no"; if (way === "no" || this.box?.scroll) return; const t = [...e.touches].find(x => x.identifier === id); if (!t) return; const x = t.clientX - sx, y = t.clientY - sy; if (!way) { if (Math.hypot(x, y) < 9) return; if (!grab.can() && this.picked()) { way = "no"; return; } if (Math.abs(y) > Math.abs(x) * 1.2) { way = "y"; } else way = "x"; }
      if (e.cancelable) e.preventDefault(); if (way === "x") { const s = this.sheets.get(this.n), end = (x < 0 && this.page >= s.pages - 1 && this.n >= this.d.parts.length - 1) || (x > 0 && !this.page && !this.n); dx = end ? x * .25 : x; if (this.look.anim !== "none") this.place(dx); } else if (way === "y") dx = y; }, S);
    const up = e => { const w = way; way = null; if (w === "x") { const fast = Math.abs(dx) / Math.max(1, e.timeStamp - t0) > .35, d = dx < 0 ? 1 : -1, go = Math.abs(dx) > this.box.W * .24 || (fast && Math.abs(dx) > 24); this.swiped = e.timeStamp; if (go && e.type === "touchend") this.turn(d, this.look.anim === "none" ? 0 : dx); else this.back(dx); } else if (w === "y") { this.swiped = e.timeStamp; if (dx > 90 && e.type === "touchend") this.on.down?.(); else if (dx < -90 && e.type === "touchend") this.on.up?.(); } };
    st.addEventListener("touchend", up); st.addEventListener("touchcancel", up);
    let raf = 0, stop = 0; st.addEventListener("scroll", () => { if (!this.box?.scroll) { st.scrollLeft = 0; st.scrollTop = 0; return; } if (this.quiet) return; if (!raf) raf = requestAnimationFrame(() => { raf = 0; this.see(); }); clearTimeout(stop); stop = setTimeout(() => this.fill(), 120); if (st.scrollHeight - st.scrollTop - st.clientHeight < st.clientHeight || st.scrollTop < 40) this.fill(); });
    st.addEventListener("click", e => { if (e.timeStamp - (this.swiped || -999) < 350 || this.held) return; if (grab.now()) return grab.clear(); if (this.picked()) return; if (this.had) { this.had = false; return; } /* первое нажатие только снимает выделение */ const a = e.target.closest("a"), im = e.target.closest("img[data-a]"); if (a?.dataset.to != null) { e.preventDefault(); return this.on.link(+a.dataset.to, a); } if (a?.href) return; if (im && +im.style.getPropertyValue("--w") > 60) return this.on.image(im); const r = st.getBoundingClientRect(); this.on.tap((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, e); });
  }
  moving() { return !!this.turning; }
  picked() { if (grab.now()) return true; const s = getSelection(); return s && !s.isCollapsed && this.stage.contains(s.anchorNode); }
  selection() { if (grab.now()) return grab.selection(); const s = getSelection(); if (!this.picked()) return null; const r = s.getRangeAt(0), a = this.offsetAt(r.startContainer, r.startOffset), b = this.offsetAt(r.endContainer, r.endOffset); return a == null || b == null || b <= a ? null : { a, b, text: s.toString().replaceAll("\u00ad", ""), range: r }; }
  offsetAt(node, off) { const el = (node.nodeType === 1 ? node : node.parentElement)?.closest(".bkpart"); if (!el) return null; const s = this.sheets.get(+el.dataset.n); return s ? this.d.parts[s.n].start + offsetOf(s.bk, node, off) : null; }
  range(a, b) { // видимый кусок текста по номерам знаков; если он не на экране, null
    const n = partOf(this.d.parts, a), s = this.sheets.get(n); if (!s?.bk) return null; const p = this.d.parts[n]; return rangeAt(s.bk, a - p.start, Math.min(b, p.start + p.len) - p.start); }
  live() { return [...this.sheets.values()].filter(s => s.bk); }
  close() { this.life++; this.job++; const old = [...this.urls.values()]; setTimeout(() => { for (const u of old) u.then(x => x && URL.revokeObjectURL(x)); }, 4000); /* соседние картинки могут ещё догружаться */ this.sheets.clear(); this.stage.replaceChildren(); }
}
