// Комната «Любимые герои»: стена с портретами из всех книг. Кто на стене, записано у каждой книги (fav), а порядок и заметки отдельно, в записи wall.
// Имя, лицо и роль всегда берутся на странице читателя в той книге, откуда герой, поэтому лишнего стена не показывает.
import { flying } from "./macondo.js";
import { t as $t, quoted } from "./say.js";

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
  // брошь: витой золотой ободок, внутри цветной камень
  cameo: (art, c) => string(26, 62) + '<ellipse cx="139" cy="211" rx="104" ry="136" fill="#000" fill-opacity=".28"/><ellipse cx="130" cy="200" rx="104" ry="136" fill="#8a5d14"/><ellipse cx="128" cy="198" rx="102" ry="134" fill="#e8a93a"/><ellipse cx="130" cy="200" rx="95" ry="127" fill="none" stroke="#fff0c4" stroke-width="7" stroke-dasharray="0 11.2" stroke-linecap="round"/><ellipse cx="130" cy="200" rx="95" ry="127" fill="none" stroke="#8a5d14" stroke-width="3" stroke-dasharray="0 11.2" stroke-dashoffset="5.600" stroke-linecap="round"/><ellipse cx="130" cy="200" rx="87" ry="119" fill="#5d3f0c"/><clipPath id="brooch"><ellipse cx="130" cy="200" rx="83" ry="115"/></clipPath>'
    + `<g clip-path="url(#brooch)">${hole(38, 85, 184, 230, art, c)}${S("M47 200A83 115 0 0 1 130 85", "#000", 12, 'opacity=".18"')}</g>` + S("M36 170Q48 92 112 68", "#fff6da", 4) + P("M130 46L143 60L130 74L117 60Z", "#e8a93a", 'stroke="#8a5d14" stroke-width="2"') + '<circle cx="130" cy="60" r="4.500" fill="#fff0c4"/>',
  // круглая рама с делениями, как у подзорной трубы, наверху зелёная звезда
  round: (art, c) => string(34, 72) + '<circle cx="138" cy="209" r="121" fill="#000" fill-opacity=".28"/><circle cx="130" cy="200" r="121" fill="#0b1e23"/><circle cx="130" cy="200" r="117" fill="none" stroke="#33646b" stroke-width="3"/>' + '<circle cx="130" cy="200" r="107" fill="none" stroke="#f6b63a" stroke-width="9" stroke-dasharray="1.8 7.538"/><circle cx="130" cy="200" r="107" fill="none" stroke="#ffe6a8" stroke-width="14" stroke-dasharray="2.6 53.425"/>'
    + '<circle cx="130" cy="200" r="97" fill="#b98022"/><circle cx="130" cy="200" r="94" fill="#050f12"/><clipPath id="round"><circle cx="130" cy="200" r="90"/></clipPath>' + `<g clip-path="url(#round)">${hole(38, 90, 184, 221, art, c)}${S("M40 200A90 90 0 0 1 130 110", "#000", 12, 'opacity=".16"')}</g>`
    + P("M130 48Q133 77 160 80Q133 83 130 112Q127 83 100 80Q127 77 130 48Z", "#4be3ac", 'stroke="#050f12" stroke-width="2.4"') + '<circle cx="130" cy="80" r="4" fill="#fff"/>',
  // гравюра из журнала: чёрный лаковый багет, широкое бумажное поле, двойная линейка, внизу сургучная печать
  print: (art, c) => string(74, 56) + P("M20 62H262V360H20Z", "#000", 'opacity=".28"') + P("M10 50H250V350H10Z", "#12181d") + P("M10 50H250L240 60H20V340L10 350Z", "#46545e") + S("M16 56H244V344H16Z", "#7b8b94", 1.2) + P("M26 66H234V334H26Z", "#e3b528") + P("M29 69H231V331H29Z", "#f4f3ea")
    + S("M40 80H220V304H40Z", "#1b2530", 3.2) + S("M45 85H215V299H45Z", "#1b2530", 1) + hole(47, 87, 166, 210, art, "#d5d3c5") + P("M29 69H231L224 76H36V324L29 331Z", "#1b2530", 'opacity=".14"')
    + S("M52 317H108M152 317H208", "#1b2530", 1.4) + P("M130 303C138 301 145 306 147 312C151 317 147 326 141 328C136 333 124 333 119 328C112 326 110 318 113 312C115 305 122 301 130 303Z", "#a8402e", 'stroke="#5e1f15" stroke-width="1.4"') + '<circle cx="130" cy="317" r="8.500" fill="none" stroke="#d98a76" stroke-width="1.600"/>' + P("M130 311L132 315.400L136.800 315.800L133.200 319L134.300 323.600L130 321.200L125.700 323.600L126.800 319L123.200 315.800L128 315.400Z", "#d98a76"),
  plain: (art, c, spine = "#8a4b2c") => string(70, 58) + P("M20 64H260V358H20Z", "#000", 'opacity=".28"') + P("M10 52H250V348H10Z", "#a45c34") + P("M10 52H250L236 66H24V334L10 348Z", "#cf8652") + P("M250 52V348H10L24 334H236V66Z", "#6d371c") + P("M26 68H234V332H26Z", spine) + P("M36 78H224V322H36Z", "#fff") + hole(43, 85, 174, 230, art, c),
};
const LAMP = '<radialGradient id="beam" cx=".5" cy="0" r=".5"><stop stop-color="#fff3c4" stop-opacity=".5"/><stop offset=".45" stop-color="#fff3c4" stop-opacity=".16"/><stop offset="1" stop-color="#fff3c4" stop-opacity="0"/></radialGradient><rect x="-10" y="31" width="280" height="290" fill="url(#beam)"/>';
const TUBE = S("M130 60C130 44 130 36 130 22", "#8d5a0e", 7) + S("M128 58C128 44 128 36 128 24", "#ffdc7c", 2.4) + P("M70 12Q70 4 78 4H182Q190 4 190 12V24H70Z", "#d8981c") + P("M76 8Q76 6 80 6H176Q180 6 180 8V11H76Z", "#fff0bd") + P("M70 20H190V26H70Z", "#8d5a0e") + P("M78 26H182V31H78Z", "#fffbe0");
let nth = 0; // у каждой рамы свои номера масок: общие ломаются, когда первая из них на скрытом экране
const own = s => { const n = ++nth; return s.replace(/(id="|url\(#)(arch|oval|round|beam|brooch)/g, `$1$2${n}-`); };
const framed = (m, main) => { const f = (FRAMES[m.frame] || FRAMES.plain)(m.art, m.tint, m.spine); return own(`<svg class="fr" viewBox="0 0 260 362" aria-hidden="true">${main ? f.replace(/^<path[^>]*>/, "") + `<g class="lamp">${LAMP}</g>` + TUBE : f + nail}</svg>`); };
const vacant = main => framed({ frame: "gilt", art: BLANK, tint: "#7a1636" }, main);

const PLUS = '<svg class="fr" viewBox="0 0 260 362" aria-hidden="true"><circle cx="130" cy="9" r="5" fill="#ffe08a"/><path d="M130 10L60 58M130 10L200 58" stroke="#f3d9a4" stroke-width="2.2" opacity=".6"/><rect x="16" y="58" width="228" height="284" rx="4" fill="#0002" stroke="#f3d9a4" stroke-width="3" stroke-dasharray="10 9"/><path d="M130 168v64M98 200h64" stroke="#f3d9a4" stroke-width="7" stroke-linecap="round"/></svg>';

export function setup({ $, esc, plural, store, shelf, open, as, known, tint, face, nameOf, shortOf, role, groups, pic, dossier, visit }) {
  const HASH = "#lyubimye", calm = matchMedia("(prefers-reduced-motion:reduce)");
  let swap = null, timer = 0, list = [];
  const wall = () => ({ order: [], why: {}, notes: {}, ...store.get("wall") });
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
      return as(B, pos => { const p = known(pos).find(p => p.id === id), s = store.get(b); return p && { key, b, id, frame: c.frame, spine: c.spine, book: B[0].short, page: s.done ? $t("книга прочитана") : s.pos != null ? $t("прочитано {a}%", { a: Math.floor(s.pos * 100) }) : $t("страница {a} из {b}", { a: s.page, b: s.total }), name: nameOf(p, pos), short: shortOf(p, pos), role: role(p, pos), tint: tint(p), art: face(p, pos), pic: pic(p, pos), bio: dossier(p, pos) }; }); }).filter(Boolean) };
  }

  /* ---------- Заметки: сколько угодно, каждая помнит страницу и день. why: единственная подпись из первой версии, она становится заметкой ---------- */
  const listOf = key => { const w = wall(); return w.notes[key] || (w.why[key] ? [{ t: w.why[key] }] : []); };
  const write = (key, l) => { const w = wall(), why = { ...w.why }; delete why[key]; store.set("wall", { ...w, why, notes: { ...w.notes, [key]: l } }); };
  const hung = key => { const l = listOf(key); return l.find(n => n.pin) || l.at(-1); }; // какая висит под портретом: выбранная, а если не выбирал, последняя
  const draft = { get() { try { return JSON.parse(localStorage.getItem("note-draft") || "{}"); } catch { return {}; } }, set(key, t) { try { t ? localStorage.setItem("note-draft", JSON.stringify({ key, t })) : localStorage.removeItem("note-draft"); } catch { /* останется в поле */ } } };
  const stamp = n => [n.end ? $t("Книга прочитана") : n.p ? $t("Страница {a}", { a: n.p }) : n.q != null ? $t("Прочитано {a}%", { a: n.q }) : "", n.d ? new Date(n.d).toLocaleDateString(document.documentElement.lang, { day: "numeric", month: "long", ...(new Date(n.d).getFullYear() !== new Date().getFullYear() && { year: "numeric" }) }) : ""].filter(Boolean).join(", ");
  let edit = -1, gone = null;
  function notes(key) {
    const l = listOf(key), d = draft.get(), top = hung(key), act = (k, i, name, word = name) => `<button data-act="${k}" data-i="${i}" aria-label="${name}">${word}</button>`;
    const item = (n, i) => i === edit ? `<li class="editing"><textarea id="edit" rows="3" maxlength="600" aria-label="${$t("Текст заметки")}">${esc(n.t)}</textarea><button class="go" data-act="save" data-i="${i}">${$t("Сохранить")}</button></li>`
      : `<li${n === top ? ' class="onwall"' : ""}><p>${esc(n.t)}</p><small>${esc(stamp(n))}${n === top ? `${stamp(n) ? ". " : ""}${$t("Висит под портретом")}` : ""}</small><span>${n === top ? "" : act("pin", i, $t("Повесить под портрет"), $t("Под портрет"))}${act("edit", i, $t("Править"))}${act("del", i, $t("Удалить"))}</span></li>`;
    const rows = l.map(item); if (gone?.key === key) rows.splice(gone.i, 0, `<li class="gone2"><p>${$t("Заметка удалена")}</p><button data-act="back">${$t("Вернуть")}</button></li>`);
    return `<div class="notes" data-notes="${esc(key)}"><label for="note">${$t("Новая заметка")}</label><textarea id="note" rows="2" maxlength="600" placeholder="${$t("Что думаешь о герое сейчас?")}">${d.key === key ? esc(d.t) : ""}</textarea><button class="go" data-act="add">${$t("Прикрепить")}</button>${rows.length ? `<ul>${rows.reverse().join("")}</ul>` : `<p class="dim">${$t("Пока пусто. Заметок может быть сколько угодно, и каждая запомнит твою страницу.")}</p>`}</div>`;
  }
  const tidy = s => s.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  function commit() { // дописанное не теряется, даже если карточку просто смахнули
    const box = $("card").querySelector("[data-notes]"); if (!box) return false; const key = box.dataset.notes, neu = box.querySelector("#note"), old = box.querySelector("#edit"), l = [...listOf(key)]; let did = false;
    if (old && l[edit] && tidy(old.value) && tidy(old.value) !== l[edit].t) { l[edit] = { ...l[edit], t: tidy(old.value) }; did = true; } edit = -1;
    if (tidy(neu.value)) { const s = store.get(key.split("/")[0]); l.push({ t: tidy(neu.value), d: Date.now(), ...(s?.done ? { end: true } : s && (s.pos != null ? { q: Math.floor(s.pos * 100) } : { p: s.page })) }); neu.value = ""; draft.set(); did = true; }
    if (did) write(key, l); return did;
  }
  const redo = key => { $("card").querySelector("[data-notes]").outerHTML = notes(key); const n = $("card").querySelector("[data-n]"); if (n) n.textContent = listOf(key).length || ""; };
  function act(b) {
    const key = b.closest("[data-notes]").dataset.notes, i = +b.dataset.i, k = b.dataset.act;
    if (k === "add" && !tidy($("note").value)) return $("note").focus();
    const was = listOf(key).length; if (k !== "back") { commit(); if (k !== "add" || listOf(key).length > was) gone = null; }
    const l = [...listOf(key)];
    if (k === "edit") edit = i; if (k === "pin") write(key, l.map((n, j) => { const { pin, ...m } = n; return j === i ? { ...m, pin: true } : m; }));
    if (k === "del") { gone = { key, i, n: l[i] }; l.splice(i, 1); write(key, l); }
    if (k === "back" && gone) { commit(); const now = [...listOf(key)]; now.splice(gone.i, 0, gone.n); write(key, now); gone = null; }
    redo(key); if (k === "edit") { const e = $("edit"); e.focus(); e.setSelectionRange(e.value.length, e.value.length); }
  }

  /* ---------- Сама комната ---------- */
  const slip = key => { const n = listOf(key).length; return n ? `<span class="slip${n > 1 ? " many" : ""}"><q>${esc(hung(key).t)}</q></span>${n > 1 ? `<span class="morenotes">${$t("и ещё {a} {b}", { a: n - 1, b: plural(n - 1, "заметка", "заметки", "заметок") })}</span>` : ""}` : ""; };
  const card = (m, i, fresh) => `<button class="por${i ? "" : " main"}${swap === m.key ? " held" : ""}${fresh ? " fresh" : ""}" data-por="${esc(m.key)}" aria-label="${esc(m.name)}, ${quoted(esc(m.book))}">${framed(m, !i)}<span class="plate"><b>${esc(m.short)}</b><span>${esc(m.book)}</span></span>${slip(m.key)}</button>`;
  const seen = { get() { try { return JSON.parse(localStorage.getItem("wall-seen") || "[]"); } catch { return []; } }, set(l) { try { localStorage.setItem("wall-seen", JSON.stringify(l)); } catch { /* качнётся ещё раз */ } } };
  async function draw(glide) {
    const room = $("room"), rects = glide && !calm.matches ? new Map([...room.querySelectorAll("[data-por]")].map(e => [e.dataset.por, e.getBoundingClientRect()])) : new Map();
    try { ({ items: list } = await gather()); } catch { $("count").textContent = $t("Портреты не загрузились. Проверь интернет и открой комнату ещё раз."); room.innerHTML = ""; return; }
    if (swap && !list.some(m => m.key === swap)) swap = null;
    const books = new Set(list.map(m => m.b)).size, old = seen.get(), started = shelf().some(b => store.get(b.id));
    $("count").textContent = list.length ? $t("{a} {b} из {c} {d}", { a: list.length, b: plural(list.length, "герой", "героя", "героев"), c: books, d: plural(books, "книги", "книг", "книг") }) : "";
    room.className = list.length ? `wall${swap ? " choosing" : ""}` : "wall none";
    room.innerHTML = list.length ? list.map((m, i) => card(m, i, !old.includes(m.key))).join("") + `<button class="por more" data-more>${PLUS}<span class="plate"><b>${$t("Повесить ещё")}</b></span></button>`
      : `<div class="por main">${vacant(true)}</div><div class="hint"><h2>${$t("Стена пока пустая")}</h2><p>${started ? $t("Выбери героя, и здесь появится его портрет. Ещё это можно сделать сердечком в карточке героя.") : $t("Сначала открой книгу и впиши страницу. Кого там встретишь, того и сможешь повесить.")}</p>${started ? `<button class="go" data-more>${$t("Выбрать героя")}</button>` : `<a class="go" href="#">${$t("К книгам")}</a>`}</div>`;
    $("swapbar").hidden = !swap; $("tiphall").hidden = !list.length;
    seen.set(list.map(m => m.key));
    for (const e of room.querySelectorAll("[data-por]")) { // перевесили: портреты переезжают, а не прыгают
      const a = rects.get(e.dataset.por), b = a && e.getBoundingClientRect(); if (!a || (Math.abs(a.left - b.left) < 1 && Math.abs(a.top - b.top) < 1 && Math.abs(a.width - b.width) < 1)) continue;
      e.animate([{ transformOrigin: "0 0", transform: `translate(${a.left - b.left}px,${a.top - b.top}px) scale(${a.width / b.width})` }, { transformOrigin: "0 0", transform: "none" }], { duration: 420, easing: "cubic-bezier(.3,.8,.3,1)" });
    }
  }
  function show() { swap = null; bye(); return draw(); }

  /* ---------- Карточка портрета: сверху действия, ниже «О герое» и «Заметки» ---------- */
  const ICON = { visit: "M12 6.5C9.5 4.7 6.5 4.3 3 4.5V18.5C6.5 18.3 9.5 18.7 12 20.5C14.5 18.7 17.5 18.3 21 18.5V4.5C17.5 4.3 14.5 4.7 12 6.5ZM12 6.5V20.5", top: "M3.5 8L7.5 12L12 5L16.5 12L20.5 8L18.5 18.5H5.5Z", swap: "M4 9H19M15 5L19 9L15 13M20 15H5M9 11L5 15L9 19", off: "M12 20C5 15 3 12 3 8.6A4.6 4.6 0 0 1 12 7A4.6 4.6 0 0 1 21 8.6C21 12 19 15 12 20ZM4 3.5L20.5 21" };
  function about(key, part = "bio") {
    const m = list.find(x => x.key === key), i = list.indexOf(m), c = $("card"); if (!m) return;
    commit(); edit = -1; gone = null; c.dataset.book = m.b;
    const n = listOf(key).length, acts = [["visit", $t("Открыть в книге")], i && ["top", $t("Сделать главным")], list.length > 1 && ["swap", $t("Поменять местами")], ["off", $t("Убрать из любимых")]].filter(Boolean), seg = (k, name) => `<button data-part="${k}" data-key="${esc(key)}" aria-pressed="${k === part}">${name}</button>`;
    c.innerHTML = `<div class="hero" style="--c:${m.tint}">${m.pic}<div><h2>${esc(m.name)}</h2><p>${esc(m.role)}</p></div><button class="x" aria-label="${$t("Закрыть")}">×</button></div><div class="in porcard">
      <p class="dim">${quoted(esc(m.book))}, ${esc(m.page)}</p>
      <div class="acts">${acts.map(([k, name]) => `<button data-${k}="${esc(key)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>${name}</button>`).join("")}</div>
      <div class="seg">${seg("bio", $t("О герое"))}${seg("notes", `${$t("Заметки")} <i data-n>${n || ""}</i>`)}</div>
      <div class="part">${part === "notes" ? notes(key) : m.bio}</div></div>`;
    if (!c.open) { c.showModal(); c.scrollTop = 0; }
  }

  /* ---------- Кого повесить ---------- */
  async function choose() {
    const c = $("card"), ids = shelf().filter(b => store.get(b.id)).map(b => b.id); let got; try { ({ got } = await gather(ids)); } catch { $("count").textContent = $t("Герои не загрузились. Проверь интернет и попробуй ещё раз."); return; }
    delete c.dataset.book;
    const part = id => as(got.get(id), pos => { const all = known(pos), rows = groups().flatMap(g => all.filter(p => g.has(p))); return rows.length ? `<h3>${esc(got.get(id)[0].short)}</h3><div class="faces4">${rows.map(p => `<button data-pick="${id}/${p.id}" aria-pressed="${has(`${id}/${p.id}`)}" style="--k:${tint(p)}"><span class="ava">${pic(p, pos)}</span><i class="hh" aria-hidden="true">♥</i>${esc(shortOf(p, pos))}</button>`).join("")}</div>` : ""; });
    const html = ids.map(part).join("");
    c.innerHTML = `<div class="in pickers"><button class="x" aria-label="${$t("Закрыть")}">×</button><h2>${$t("Кого повесить?")}</h2><p class="dim">${$t("Здесь все, кого уже видно к твоей странице.")}</p>${html || `<p class="empty">${$t("Героев ещё нет. Загляни сюда через пару страниц.")}</p>`}<div class="done"><button class="go" data-shut>${$t("Готово")}</button></div></div>`;
    c.showModal(); c.scrollTop = 0;
  }

  /* ---------- Снял: можно вернуть ---------- */
  const bye = () => { clearTimeout(timer); $("undo").hidden = true; };
  function off(key) {
    const m = list.find(x => x.key === key), order = keys(); toggle(key); $("card").close(); draw(true);
    $("undo").innerHTML = `<span>${$t("Портрет снят: {a}", { a: esc(m.short) })}${listOf(key).length ? `<br><small>${$t("Заметки останутся")}</small>` : ""}</span><button>${$t("Вернуть")}</button>`; $("undo").hidden = false;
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
  c.addEventListener("input", e => { if (e.target.id === "note") draft.set(e.target.closest("[data-notes]").dataset.notes, tidy(e.target.value)); });
  c.addEventListener("close", () => { commit(); if (room() && !c.open && c.querySelector(".porcard,[data-pick]")) draw(true); });
  c.addEventListener("click", e => { const b = e.target.closest("[data-act]"); if (b) act(b); });
  c.addEventListener("click", e => {
    if (!room()) return; const on = k => e.target.closest(`[data-${k}]`)?.dataset[k];
    if (on("pick")) { const b = e.target.closest("[data-pick]"); return b.setAttribute("aria-pressed", toggle(on("pick"))); }
    if (on("part")) return about(on("key"), on("part"));
    if (on("visit")) return visit(...on("visit").split("/"));
    if (on("top")) { const k = on("top"); keepOrder([k, ...keys().filter(x => x !== k)]); c.close(); scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" }); return; }
    if (on("swap")) { swap = on("swap"); return c.close(); }
    if (on("off")) return off(on("off"));
  });
  return { HASH, show, toggle, has, notes, commit, leave: bye };
}
