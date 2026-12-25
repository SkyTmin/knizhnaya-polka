// Комната «Любимые герои»: стена с портретами из всех книг. Кто на стене, записано у каждой книги (fav), а порядок и подписи отдельно, в записи wall.
// Имя, лицо и роль всегда берутся на странице читателя в той книге, откуда герой, поэтому лишнего стена не показывает.
import { flying } from "./macondo.js";

/* ---------- Рамы: у каждой книги своя, поле frame в books/index.json. Свет слева сверху, как у портретов ---------- */
const P = (d, f, e = "") => `<path d="${d}" fill="${f}" ${e}/>`, S = (d, c, w, e = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
const hole = (x, y, w, h, art, c, e = "") => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 200 240" preserveAspectRatio="xMidYMax slice" ${e}><rect x="-60" y="-60" width="320" height="360" fill="${c}"/>${art}</svg>`;
const BLANK = '<path d="M100 172C62 146 48 126 48 106A27 27 0 0 1 100 95A27 27 0 0 1 152 106C152 126 138 146 100 172Z" fill="none" stroke="#fff" stroke-width="5" stroke-dasharray="1 13" stroke-linecap="round" opacity=".75"/>';
const nail = '<circle cx="130" cy="9" r="5" fill="#ffe08a"/><circle cx="131.4" cy="10.4" r="3" fill="#a86f12"/>';
const string = (a, y) => S(`M130 10L${130 - a} ${y}M130 10L${130 + a} ${y}`, "#f3d9a4", 2.2);
const leaf = "M-9 -9C6 -20 30 -20 46 -7C32 -10 22 -5 13 3C26 1 34 4 40 11C27 8 14 11 5 19Z";
const FRAMES = {
  gilt: (art, c) => string(70, 58) + P("M20 64H260V358H20Z", "#000", 'opacity=".28"')
    + P("M10 52H250V348H10Z", "#d8981c") + P("M10 52H250L236 66H24V334L10 348Z", "#ffdc7c") + P("M250 52V348H10L24 334H236V66Z", "#a56a10")
    + P("M24 66H236V334H24Z", "#e9b136") + S("M30 72H230V328H30Z", "#fff0bd", 3.4, 'stroke-dasharray="0 8.3"') + P("M36 78H224V322H36Z", "#8d5a0e")
    + hole(39, 81, 182, 238, art, c) + P("M39 81H221V88H46V319H39Z", "#000", 'opacity=".16"')
    + [[24, 66, 0], [236, 66, 90], [236, 334, 180], [24, 334, 270]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${P(leaf, "#ffd766", 'stroke="#8d5a0e" stroke-width="1.6"')}<g transform="matrix(0 1 1 0 0 0)">${P(leaf, "#f0b93c", 'stroke="#8d5a0e" stroke-width="1.6"')}</g><circle r="9.5" fill="#fff0bd" stroke="#8d5a0e" stroke-width="1.6"/><circle r="4" fill="#d8981c"/></g>`).join("")
    + P("M100 66C102 50 114 42 130 42S158 50 160 66C150 60 140 59 130 63C120 59 110 60 100 66Z", "#ffd766", 'stroke="#8d5a0e" stroke-width="1.6"') + '<circle cx="130" cy="54" r="5" fill="#cf2a63"/>',
  arch: (art, c) => string(44, 66) + P("M24 358V160C24 94 76 62 140 62S256 94 256 160V358Z", "#000", 'opacity=".28"')
    + P("M12 348V150C12 82 64 50 130 50S248 82 248 150V348Z", "#0d7a77") + P("M12 348V150C12 82 64 50 130 50S244 80 244 150V344H16Z", "#22b3a8") + S("M17 344V150C17 86 67 55 130 55", "#8ff0df", 4)
    + S("M27 336V152C27 92 74 65 130 65S233 92 233 152V336H27", "#ffd23f", 6.5, 'stroke-dasharray="0 16"') + S("M27 336V152C27 92 74 65 130 65S233 92 233 152V336H27", "#ff6f91", 4.4, 'stroke-dasharray="0 16" stroke-dashoffset="-8"')
    + P("M38 326V154C38 102 82 76 130 76S222 102 222 154V326Z", "#0a5c5b") + '<clipPath id="arch"><path d="M41 323V155C41 105 84 79 130 79S219 105 219 155V323Z"/></clipPath>' + `<g clip-path="url(#arch)">${hole(41, 79, 178, 244, art, c)}${S("M41 323V155C41 105 84 79 130 79S219 105 219 155", "#000", 12, 'opacity=".15"')}</g>`
    + `<g transform="rotate(18 214 84)">${flying.replace("<svg ", '<svg x="184" y="58" width="62" height="50" ')}</g>`,
  oval: (art, c) => S("M130 10L118 52M130 10L142 52", "#ff8aa6", 3) + '<ellipse cx="139" cy="211" rx="103" ry="145" fill="#000" fill-opacity=".28"/><ellipse cx="130" cy="200" rx="103" ry="145" fill="#111a33"/>' + S("M33 180C40 108 78 60 130 60", "#7d92c4", 3.4)
    + '<ellipse cx="130" cy="200" rx="92" ry="134" fill="#f4f7fb"/><ellipse cx="130" cy="200" rx="85" ry="127" fill="none" stroke="#111a33" stroke-width="1.6"/><clipPath id="oval"><ellipse cx="130" cy="200" rx="80" ry="122"/></clipPath>'
    + `<g clip-path="url(#oval)">${hole(38, 78, 184, 244, art, c)}</g>`
    + P("M130 58C112 34 84 34 88 54C91 72 116 70 130 58ZM130 58C148 34 176 34 172 54C169 72 144 70 130 58Z", "#c4204e") + P("M130 58L108 92L119 90L124 98L132 62ZM130 58L152 92L141 90L136 98L128 62Z", "#96143a") + '<circle cx="130" cy="58" r="8" fill="#f0567f"/>',
  plain: (art, c, spine = "#8a4b2c") => string(70, 58) + P("M20 64H260V358H20Z", "#000", 'opacity=".28"') + P("M10 52H250V348H10Z", "#a45c34") + P("M10 52H250L236 66H24V334L10 348Z", "#cf8652") + P("M250 52V348H10L24 334H236V66Z", "#6d371c") + P("M26 68H234V332H26Z", spine) + P("M36 78H224V322H36Z", "#fff") + hole(43, 85, 174, 230, art, c),
};
const LAMP = '<radialGradient id="beam" cx=".5" cy="0" r=".5"><stop stop-color="#fff3c4" stop-opacity=".5"/><stop offset=".45" stop-color="#fff3c4" stop-opacity=".16"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient><rect x="-10" y="31" width="280" height="290" fill="url(#beam)"/>';
const TUBE = S("M130 60C130 44 130 36 130 22", "#8d5a0e", 7) + S("M128 58C128 44 128 36 128 24", "#ffdc7c", 2.4) + P("M70 12Q70 4 78 4H182Q190 4 190 12V24H70Z", "#d8981c") + P("M76 8Q76 6 80 6H176Q180 6 180 8V11H76Z", "#fff0bd") + P("M70 20H190V26H70Z", "#8d5a0e") + P("M78 26H182V31H78Z", "#fffbe0");
let nth = 0; // у каждой рамы свои номера масок: общие ломаются, когда первая из них на скрытом экране
const own = s => { const n = ++nth; return s.replace(/(id="|url\(#)(arch|oval|beam)/g, `$1$2${n}-`); };
const framed = (m, main) => { const f = (FRAMES[m.frame] || FRAMES.plain)(m.art, m.tint, m.spine); return own(`<svg class="fr" viewBox="0 0 260 362" aria-hidden="true">${main ? f.replace(/^<path[^>]*>/, "") + `<g class="lamp">${LAMP}</g>` + TUBE : f + nail}</svg>`); };
const vacant = main => framed({ frame: "gilt", art: BLANK, tint: "#7a1636" }, main);

const PLUS = '<svg class="fr" viewBox="0 0 260 362" aria-hidden="true"><circle cx="130" cy="9" r="5" fill="#ffe08a"/><path d="M130 10L60 58M130 10L200 58" stroke="#f3d9a4" stroke-width="2.2" opacity=".6"/><rect x="16" y="58" width="228" height="284" rx="4" fill="#0002" stroke="#f3d9a4" stroke-width="3" stroke-dasharray="10 9"/><path d="M130 168v64M98 200h64" stroke="#f3d9a4" stroke-width="7" stroke-linecap="round"/></svg>';

export function setup({ $, esc, plural, store, shelf, open, as, known, tint, face, nameOf, shortOf, role, groups, pic, visit }) {
  const HASH = "#lyubimye", calm = matchMedia("(prefers-reduced-motion:reduce)");
  let swap = null, timer = 0, list = [];
  const wall = () => ({ order: [], why: {}, ...store.get("wall") });
  const favs = b => store.get(b)?.fav || [];
  // порядок: сначала как развесил читатель, потом те, кого отметили раньше, чем появилась стена
  const keys = () => { const all = shelf().flatMap(b => favs(b.id).map(id => `${b.id}/${id}`)), o = wall().order, n = k => { const i = o.indexOf(k); return i < 0 ? 1e6 : i; }; return all.sort((a, b) => n(a) - n(b)); };
  const has = key => { const [b, id] = key.split("/"); return favs(b).includes(id); };
  const keepOrder = order => store.set("wall", { ...wall(), order });
  function toggle(key) { // повесить или снять; true: теперь висит
    const [b, id] = key.split("/"), on = !has(key), was = keys();
    store.set(b, { ...store.get(b), fav: on ? [...favs(b), id] : favs(b).filter(x => x !== id) });
    keepOrder(on ? [...was, key] : was.filter(k => k !== key)); return on;
  }
  // портреты с этой страницы каждой книги; кого читатель ещё не встретил (листал назад), тот ждёт
  async function gather(ids = [...new Set(keys().map(k => k.split("/")[0]))]) {
    const got = new Map(await Promise.all(ids.map(async id => [id, await open(id)])));
    return { got, items: keys().map(key => { const [b, id] = key.split("/"), B = got.get(b); if (!B) return null; const c = shelf().find(x => x.id === b);
      return as(B, pos => { const p = known(pos).find(p => p.id === id), s = store.get(b); return p && { key, b, id, frame: c.frame, spine: c.spine, book: B[0].short, page: s.done ? "книга прочитана" : `страница ${s.page} из ${s.total}`, name: nameOf(p, pos), short: shortOf(p, pos), role: role(p, pos), tint: tint(p), art: face(p, pos), pic: pic(p, pos) }; }); }).filter(Boolean) };
  }

  /* ---------- На полке: маленькие рамки над книгами ---------- */
  async function strip() {
    const box = $("fame"), n = keys().length, put = (l, all) => { box.innerHTML = `<span class="say"><b>Любимые герои</b><span>${all ? `${all} на стене` : "Повесь портрет первого"}</span></span><span class="minis">${l}</span><svg class="go2" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`; };
    const few = innerWidth < 360 ? 2 : innerWidth < 640 ? 3 : innerWidth < 1000 ? 5 : 7;
    if (!n) return put(vacant(), 0);
    if (!box.querySelector(".fr")) put(`<svg class="fr" viewBox="0 0 260 362"></svg>`.repeat(Math.min(few, n)), n);
    try { const { items } = await gather(); put(items.length ? items.slice(0, few).map(m => framed(m)).join("") : vacant(), items.length); } catch { /* без портретов ссылка всё равно работает */ }
  }

  /* ---------- Сама комната ---------- */
  const card = (m, i, fresh) => `<button class="por${i ? "" : " main"}${swap === m.key ? " held" : ""}${fresh ? " fresh" : ""}" data-por="${esc(m.key)}" aria-label="${esc(m.name)}, «${esc(m.book)}»">${framed(m, !i)}<span class="plate"><b>${esc(m.short)}</b><span>${esc(m.book)}</span></span>${wall().why[m.key] ? `<span class="slip">${esc(wall().why[m.key])}</span>` : ""}</button>`;
  const seen = { get() { try { return JSON.parse(localStorage.getItem("wall-seen") || "[]"); } catch { return []; } }, set(l) { try { localStorage.setItem("wall-seen", JSON.stringify(l)); } catch { /* качнётся ещё раз */ } } };
  async function draw(glide) {
    const room = $("room"), rects = glide && !calm.matches ? new Map([...room.querySelectorAll("[data-por]")].map(e => [e.dataset.por, e.getBoundingClientRect()])) : new Map();
    try { ({ items: list } = await gather()); } catch { $("count").textContent = "Портреты не загрузились. Проверь интернет и открой комнату ещё раз."; room.innerHTML = ""; return; }
    if (swap && !list.some(m => m.key === swap)) swap = null;
    const books = new Set(list.map(m => m.b)).size, old = seen.get(), started = shelf().some(b => store.get(b.id));
    $("count").textContent = list.length ? `${list.length} ${plural(list.length, "герой", "героя", "героев")} из ${books} ${plural(books, "книги", "книг", "книг")}` : "";
    room.className = list.length ? `wall${swap ? " choosing" : ""}` : "wall none";
    room.innerHTML = list.length ? list.map((m, i) => card(m, i, !old.includes(m.key))).join("") + `<button class="por more" data-more>${PLUS}<span class="plate"><b>Повесить ещё</b></span></button>`
      : `<div class="por main">${vacant(true)}</div><div class="hint"><h2>Стена пока пустая</h2><p>${started ? "Выбери героя, и здесь появится его портрет. Ещё это можно сделать сердечком в карточке героя." : "Сначала открой книгу и впиши страницу. Кого там встретишь, того и сможешь повесить."}</p>${started ? '<button class="go" data-more>Выбрать героя</button>' : '<a class="go" href="#">К книгам</a>'}</div>`;
    $("swapbar").hidden = !swap; $("tiphall").hidden = !list.length;
    seen.set(list.map(m => m.key));
    for (const e of room.querySelectorAll("[data-por]")) { // перевесили: портреты переезжают, а не прыгают
      const a = rects.get(e.dataset.por), b = a && e.getBoundingClientRect(); if (!a || (Math.abs(a.left - b.left) < 1 && Math.abs(a.top - b.top) < 1 && Math.abs(a.width - b.width) < 1)) continue;
      e.animate([{ transformOrigin: "0 0", transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 420, easing: "cubic-bezier(.3,.8,.3,1)" });
    }
  }
  function show() { swap = null; bye(); return draw(); }

  /* ---------- Карточка портрета ---------- */
  function about(key) {
    const m = list.find(x => x.key === key), i = list.indexOf(m), c = $("card"); if (!m) return;
    c.dataset.book = m.b;
    c.innerHTML = `<div class="hero" style="--c:${m.tint}">${m.pic}<div><h2>${esc(m.name)}</h2><p>${esc(m.role)}</p></div><button class="x" aria-label="Закрыть">×</button></div><div class="in porcard">
      <p class="dim">«${esc(m.book)}», ${esc(m.page)}</p>
      <label for="why"><b>За что в любимых</b></label><textarea id="why" maxlength="70" rows="2" placeholder="Пара слов, они повиснут под портретом" data-why="${esc(key)}">${esc(wall().why[key] || "")}</textarea>
      <button class="go" data-visit="${esc(key)}">Открыть в книге</button>
      ${i ? `<button class="ghost" data-top="${esc(key)}">Сделать главным</button>` : ""}${list.length > 1 ? `<button class="ghost" data-swap="${esc(key)}">Поменять местами</button>` : ""}
      <button class="ghost" data-off="${esc(key)}">Убрать из любимых</button></div>`;
    if (!c.open) c.showModal(); c.scrollTop = 0; c.focus?.();
  }

  /* ---------- Кого повесить ---------- */
  async function choose() {
    const c = $("card"), ids = shelf().filter(b => store.get(b.id)).map(b => b.id); let got; try { ({ got } = await gather(ids)); } catch { $("count").textContent = "Герои не загрузились. Проверь интернет и попробуй ещё раз."; return; }
    delete c.dataset.book;
    const part = id => as(got.get(id), pos => { const all = known(pos), rows = groups().flatMap(g => all.filter(p => g.has(p))); return rows.length ? `<h3>${esc(got.get(id)[0].short)}</h3><div class="faces4">${rows.map(p => `<button data-pick="${id}/${p.id}" aria-pressed="${has(`${id}/${p.id}`)}" style="--k:${tint(p)}"><span class="ava">${pic(p, pos)}</span><i class="hh" aria-hidden="true">♥</i>${esc(shortOf(p, pos))}</button>`).join("")}</div>` : ""; });
    const html = ids.map(part).join("");
    c.innerHTML = `<div class="in pickers"><button class="x" aria-label="Закрыть">×</button><h2>Кого повесить?</h2><p class="dim">Здесь все, кого уже видно к твоей странице.</p>${html || '<p class="empty">Героев ещё нет. Загляни сюда через пару страниц.</p>'}<div class="done"><button class="go" data-shut>Готово</button></div></div>`;
    c.showModal(); c.scrollTop = 0;
  }

  /* ---------- Снял: можно вернуть ---------- */
  const bye = () => { clearTimeout(timer); $("undo").hidden = true; };
  function off(key) {
    const m = list.find(x => x.key === key), order = keys(); toggle(key); $("card").close(); draw(true);
    $("undo").innerHTML = `<span>Портрет снят: ${esc(m.short)}</span><button>Вернуть</button>`; $("undo").hidden = false;
    $("undo").lastChild.onclick = () => { if (!has(key)) toggle(key); keepOrder(order); bye(); draw(true); $("room").querySelector(`[data-por="${CSS.escape(key)}"]`)?.focus(); };
    clearTimeout(timer); timer = setTimeout(bye, 9000);
  }

  $("hall").addEventListener("click", e => {
    const por = e.target.closest("[data-por]")?.dataset.por;
    if (e.target.closest("#unswap")) { swap = null; return draw(); }
    if (e.target.closest("[data-more]")) { if (swap) { swap = null; draw(); } return choose(); }
    if (!por) return;
    if (!swap) return about(por);
    if (por !== swap) { const o = keys(), a = o.indexOf(swap), b = o.indexOf(por); [o[a], o[b]] = [o[b], o[a]]; keepOrder(o); }
    swap = null; draw(true);
  });
  const c = $("card"), room = () => !$("hall").hidden;
  c.addEventListener("input", e => { const k = e.target.dataset?.why; if (!k) return; const w = wall(), t = e.target.value.replace(/\s+/g, " ").trimStart(); store.set("wall", { ...w, why: { ...w.why, [k]: t } }); });
  c.addEventListener("close", () => { if (room() && c.querySelector("[data-why],[data-pick]")) draw(true); });
  c.addEventListener("click", e => {
    if (!room()) return; const on = k => e.target.closest(`[data-${k}]`)?.dataset[k];
    if (on("pick")) { const b = e.target.closest("[data-pick]"); return b.setAttribute("aria-pressed", toggle(on("pick"))); }
    if (on("visit")) return visit(...on("visit").split("/"));
    if (on("top")) { const k = on("top"); keepOrder([k, ...keys().filter(x => x !== k)]); c.close(); scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" }); return; }
    if (on("swap")) { swap = on("swap"); return c.close(); }
    if (on("off")) return off(on("off"));
  });
  return { HASH, strip, show, toggle, has, leave: bye };
}
