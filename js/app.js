import { portrait, shadow, svg } from "./portrait.js";
import { backdrop, THINGS } from "./scenes.js";

const $ = id => document.getElementById(id);
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const load = async path => { const r = await fetch(path); if (!r.ok) throw new Error(path + " " + r.status); return r.json(); };
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c;
const TABS = [["now", "Сейчас"], ["people", "Герои"], ["ties", "Связи"], ["past", "История"], ["words", "Слова"]];
const TIES = { kin: "родня", love: "любовь", friend: "дружба, забота", foe: "вражда", power: "кто кем командует", plan: "расчёт" };
const TINT = { family: "#ffd97a", house: "#f7b3c6", guests: "#a9d8f2", servants: "#b9e08a", past: "#d5cbe6" };

let catalog = [], book = null, looks = {}, text = null, tab = "now", center = null, pending = null;

/* ---------- Сохранение: сразу в браузер, потом в личную базу, чтобы страница была одна на всех устройствах ---------- */
const store = {
  all: {}, db: null, uid: null, ready: false, busy: false, dirty: new Set(),
  boot() {
    try { this.all = JSON.parse(localStorage.getItem("shelf") || "{}") || {}; } catch { this.all = {}; }
    this.remote();
  },
  get(id) { return this.all[id] || null; },
  set(id, s) {
    this.all[id] = { ...s, saved: Date.now() };
    try { localStorage.setItem("shelf", JSON.stringify(this.all)); } catch { /* память браузера закрыта, останется база */ }
    this.dirty.add(id); this.flush();
  },
  async remote() {
    try {
      const [db, user] = await Promise.all([window.claude?.use("db"), window.claude?.use("user")]);
      if (!db || !user) return;
      this.uid = await user.id(); this.db = db;
      if (!this.uid) return;
      for (const b of catalog) {
        const snap = await db.doc(`data/users/${this.uid}/${b.id}`).get();
        if (snap.metadata?.fromCache && !snap.exists) return;
        const far = snap.exists ? snap.data() : null, near = this.all[b.id];
        if (far && (!near || far.saved > near.saved)) {
          this.all[b.id] = { ...far }; this.dirty.delete(b.id);
          try { localStorage.setItem("shelf", JSON.stringify(this.all)); } catch { /* не страшно */ }
          if (!$("page").matches(":focus") && !$("total").matches(":focus")) route();
        } else if (near && (!far || near.saved > far.saved)) this.dirty.add(b.id);
      }
      this.ready = true; this.flush();
    } catch { /* без базы всё работает, просто не переносится между устройствами */ }
  },
  async flush() {
    if (!this.ready || this.busy) return;
    this.busy = true;
    while (this.dirty.size) {
      const id = this.dirty.values().next().value; this.dirty.delete(id);
      try { await this.db.doc(`data/users/${this.uid}/${id}`).set(this.all[id]); } catch { this.dirty.add(id); break; }
    }
    this.busy = false;
  },
};

/* ---------- Страница → место в книге ---------- */
// Точки привязки: первая страница = начало, за последней = конец, между ними места, найденные по словам.
const knots = s => [[1, 0], ...(s.marks || []), [s.total + 1, 1]];
const interp = (k, x, a, b) => { let i = 1; while (i < k.length - 1 && x > k[i][a]) i++; const p = k[i - 1], q = k[i]; return p[b] + (q[b] - p[b]) * Math.min(1, Math.max(0, (x - p[a]) / (q[a] - p[a] || 1))); };
const toPos = (s, page) => interp(knots(s), page, 0, 1);
const cur = () => store.get(book.id);
const place = () => { const s = cur(); return !s ? -1 : s.done ? 1 : toPos(s, s.page); };
const since = () => cur()?.from ?? -1;

function move(page, total, sure) {
  const s = cur(), limit = Math.max(20, total * .08);
  if (s && !sure && !s.done && page > s.page * total / s.total + limit) {
    pending = [page, total];
    $("msg").innerHTML = `Была страница ${s.page}, а теперь ${page}. Прыгаем? Там может быть то, чего ты ещё не читал. <br><button id="yes">Да, я уже тут</button><button id="no">Нет, опечатка</button>`;
    $("yes").onclick = () => { const [p, t] = pending; move(p, t, true); };
    $("no").onclick = () => { $("msg").textContent = ""; fillForm(); };
    return;
  }
  const before = s ? place() : -1;
  let marks = s?.marks || [];
  if (s && s.total !== total) marks = marks.map(([p, a]) => [1 + (p - 1) * total / s.total, a]).filter(([p]) => p > 1 && p < total + 1);
  const next = { page, total, marks };
  const now = toPos(next, page);
  next.from = !s ? -1 : now > before ? before : Math.min(s.from ?? -1, now);
  store.set(book.id, next);
  $("msg").textContent = ""; pending = null; draw(true);
}
const num = id => { const v = $(id).value.trim(); return /^\d+$/.test(v) ? +v : NaN; };
function submit() {
  const p = num("page"), t = num("total"), say = m => { $("msg").textContent = m; };
  if (!(p > 0)) return say("Напиши номер страницы цифрами.");
  if (!(t > 1)) return say("Напиши, сколько всего страниц показывает читалка.");
  if (p > t) return say(`В книге ${t} ${plural(t, "страница", "страницы", "страниц")}, а ты ввёл ${p}.`);
  move(p, t);
}
function fillForm() {
  const s = cur();
  $("page").value = s?.page ?? ""; $("total").value = s?.total ?? "";
  $("minus").hidden = $("plus").hidden = !s; $("minus").disabled = !s || s.page < 2; $("plus").disabled = !s || s.page >= s.total;
  $("show").hidden = !!s;
}

/* ---------- Что известно на этом месте ---------- */
const last = (list, pos) => list.filter(x => x.at <= pos).at(-1);
const known = pos => book.people.filter(p => p.names[0].at <= pos);
const face = (p, pos) => p.look <= pos && looks[p.id] ? portrait(looks[p.id]) : shadow(p.female || /^(nast|obnm|tat|katya)$/.test(p.id));
const nameOf = (p, pos) => last(p.names, pos).name;
const shortOf = (p, pos) => last(p.names, pos).short;
const pic = (p, pos) => svg(face(p, pos), esc(nameOf(p, pos)));
const sceneAt = pos => last(book.scenes, pos) || book.scenes[0];
const present = (sc, pos) => sc.who.filter(w => (w.at ?? sc.at) <= pos && (w.to == null || pos <= w.to)).map(w => book.people.find(p => p.id === w.id)).filter(p => p.names[0].at <= pos);
const isNew = (x, pos) => x.at > since() && x.at <= pos && since() >= 0;
const tiesOf = (id, pos) => { const m = new Map(); for (const t of book.ties) if (t.at <= pos && (t.a === id || t.b === id)) m.set(t.a === id ? t.b : t.a, t); return [...m]; };
// Пометка «Новое» нужна, только когда рядом есть и старое
const mixed = (list, pos) => list.some(e => !isNew(e, pos));
const log = (list, pos) => `<ul class="log">${list.map(e => `<li${isNew(e, pos) ? ' class="new"' : ""}>${isNew(e, pos) && mixed(list, pos) ? "<b>Новое.</b> " : ""}${esc(e.text)}</li>`).join("")}</ul>`;

/* ---------- Вкладки ---------- */
const views = {
  now(pos) {
    const sc = sceneAt(pos), who = present(sc, pos), s = cur(), ev = book.events.filter(e => e.at <= pos);
    const fresh = ev.filter(e => isNew(e, pos)), show = fresh.length > 3 ? fresh.slice(-8) : ev.slice(-3), q = book.questions.filter(x => x.at <= pos && x.to > pos);
    return `<div class="stage">${backdrop(sc.bg)}<div class="place"><b>${esc(sc.place)}</b>${esc(sc.time)}</div>
      <div class="crowd">${who.map(p => `<button class="fig${who.length < 4 ? " few" : who.length > 8 ? " many" : ""}" data-who="${p.id}">${pic(p, pos)}<span>${esc(shortOf(p, pos))}</span></button>`).join("")}</div></div>
      <section><p class="lead">${esc(sc.text)}</p>${who.length ? '<p class="dim">Нажми на героя, чтобы вспомнить, кто это.</p>' : ""}</section>
      ${show.length ? `<section><h2>${fresh.length ? "Что нового" : "Что было только что"}</h2>${log(show, pos)}</section>` : ""}
      ${q.length ? `<section><h2>Пока непонятно</h2><ul class="ask">${q.map(x => `<li>${esc(x.text)}</li>`).join("")}</ul></section>` : ""}
      ${s.page === s.total && !s.done ? '<section><button class="go" id="fin">Я дочитал до конца</button></section>' : ""}
      <section><details class="fit" id="fit"><summary>Сайт показывает не то место?</summary>
        <p>В электронной книге номер страницы зависит от размера шрифта, поэтому возможен сдвиг в пару страниц. Впиши первые 5–6 слов со своей страницы, и сайт подстроится.</p>
        <div class="find"><input id="phrase" aria-label="Первые слова со страницы" autocomplete="off" placeholder="Первые слова страницы"><button class="go" id="seek">Найти место</button></div>
        <p id="found" role="status"></p><p class="dim" id="peek"></p></details></section>`;
  },
  people(pos) {
    const all = known(pos);
    return `<section><h2>${all.length} ${plural(all.length, "герой", "героя", "героев")} к этой странице</h2><p class="dim" style="margin:6px 0 12px">Здесь только те, кто уже появился или о ком уже говорили. Тень вместо портрета значит, что внешность ещё не описана.</p>
      <input id="who" aria-label="Найти героя" placeholder="Найти по имени" autocomplete="off">
      ${book.groups.map(g => { const l = all.filter(p => p.group === g.id); return l.length ? `<div class="group"><h3>${esc(g.name)}</h3><div class="cards">${l.map(p => { const n = last(p.names, pos), nw = since() >= 0 && p.names[0].at > since();
        return `<button class="pc" data-who="${p.id}" style="--c:${TINT[g.id]}" data-find="${esc((p.names.filter(x => x.at <= pos).map(x => x.name).join(" ") + " " + p.alias).toLowerCase().replaceAll("ё", "е"))}"><span class="pic">${pic(p, pos)}</span><span class="tx"><b>${esc(n.name)}</b>${nw ? '<span class="tag">Новый герой.</span> ' : ""}${esc(n.role)}</span></button>`; }).join("")}</div></div>` : ""; }).join("")}
      <p id="nobody" class="empty" hidden>Такого имени до твоей страницы не было.</p></section>`;
  },
  ties(pos) {
    const all = known(pos).filter(p => tiesOf(p.id, pos).length);
    if (!all.length) return `<section><p class="empty">Пока рано: героев почти нет. Загляни через пару страниц.</p></section>`;
    const me = all.find(p => p.id === center) || all.toSorted((a, b) => tiesOf(b.id, pos).length - tiesOf(a.id, pos).length)[0], list = tiesOf(me.id, pos).map(([id, t]) => [book.people.find(p => p.id === id), t]);
    list.sort((a, b) => Object.keys(TIES).indexOf(a[1].type) - Object.keys(TIES).indexOf(b[1].type));
    const big = list.length > 8, W = 360, H = big ? 560 : 400, cx = W / 2, cy = H / 2;
    const node = (p, x, y, r, c, i) => `<g class="node" tabindex="0" role="button" aria-label="${esc(nameOf(p, pos))}" data-mid="${p.id}"><clipPath id="n${i}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath><circle class="rim" cx="${x}" cy="${y}" r="${r + 1}" fill="${TINT[p.group]}" stroke="${c}" stroke-width="4"/><g clip-path="url(#n${i})" color="#17261e"><g transform="translate(${x - r * 1.12} ${y - r * 1.2}) scale(${r / 89})">${face(p, pos)}</g></g>${label(shortOf(p, pos).replaceAll("\u00ad", ""), x, y + r + 14)}</g>`;
    const label = (n, x, y) => { const w = n.split(" ").slice(0, 2); return `<text class="nm" text-anchor="middle" x="${x}" y="${y}">${w.map((s, i) => `<tspan x="${x}" dy="${i ? 13 : 0}">${esc(s)}</tspan>`).join("")}</text>`; };
    const spots = ring(list.length, big, cx, cy);
    return `<section><h2>Кто кому кто</h2><p class="dim" style="margin-top:6px">В середине ${esc(nameOf(me, pos))}. Нажми на другого, и в середину встанет он.</p>
      <div class="key">${Object.entries(TIES).filter(([k]) => list.some(l => l[1].type === k)).map(([k, v]) => `<span style="--k:var(--${k})">${v}</span>`).join("")}</div>
      <div class="web"><svg class="net" viewBox="0 0 ${W} ${H}">${list.map(([, t], i) => `<path d="M${cx} ${cy}L${spots[i][0]} ${spots[i][1]}" stroke="var(--${t.type})" stroke-width="4" ${t.type === "foe" ? 'stroke-dasharray="9 7"' : ""}/>`).join("")}${list.map(([p, t], i) => node(p, ...spots[i], big ? 22 : 29, `var(--${t.type})`, i)).join("")}${node(me, cx, cy, big ? 34 : 44, "var(--ink)", "me")}</svg></div>
      <div class="rel">${rel(list, pos, "mid")}</div></section>`;
  },
  past(pos) {
    const ch = book.chapters.filter(c => c.at <= pos), end = i => book.chapters[i + 1]?.at ?? 1;
    const parts = ch.map((c, i) => ({ ...c, ev: book.events.filter(e => e.at <= pos && e.at >= c.at && (e.at < end(i) || end(i) === 1)) }));
    const spans = known(pos).map(p => ({ p, s: book.scenes.flatMap((sc, i) => sc.who.filter(w => w.id === p.id).map(w => [w.at ?? sc.at, Math.min(w.to ?? 1, book.scenes[i + 1]?.at ?? 1, pos)])).filter(([a, b]) => b > a) })).map(x => ({ ...x, sum: x.s.reduce((n, [a, b]) => n + b - a, 0) })).filter(x => x.sum > 0).sort((a, b) => b.sum - a.sum).slice(0, 14);
    const pct = Math.floor(pos * 100);
    return `<section><h2>Прочитано ${pct}%</h2><div class="track" role="img" aria-label="Прочитано ${pct}% книги">${book.chapters.map((c, i) => `<i style="flex:${end(i) - c.at}"><b style="width:${Math.min(100, Math.max(0, (pos - c.at) / (end(i) - c.at) * 100))}%"></b></i>`).join("")}</div><p class="dim">Каждый кусочек полосы это глава. Чем он длиннее, тем длиннее глава.</p></section>
      <section><h2>По главам</h2>${parts.length ? parts.map((c, i) => `${c.part !== parts[i - 1]?.part ? `<p class="dim" style="margin-top:12px">${esc(c.part)}</p>` : ""}<details class="chap"${i === parts.length - 1 || c.ev.some(e => isNew(e, pos)) ? " open" : ""}><summary>${esc(c.name)}</summary>${c.ev.length ? log(c.ev, pos) : '<p class="dim">Важных событий здесь пока не было.</p>'}</details>`).join("") : '<p class="dim">Книга только началась.</p>'}</section>
      ${spans.length ? `<section><h2>Кто когда появлялся</h2><p class="dim" style="margin-top:6px">Слева начало книги, справа твоя страница. Закрашено там, где герой участвует в сцене.</p><div class="heat">${spans.map(({ p, s }) => `<span>${esc(nameOf(p, pos))}</span><div>${s.map(([a, b]) => `<i style="left:${a / pos * 100}%;width:${(b - a) / pos * 100}%"></i>`).join("")}</div>`).join("")}</div></section>` : ""}`;
  },
  words(pos) {
    const l = book.glossary.filter(g => g.at <= pos).toReversed();
    return `<section><h2>Старые слова</h2>${l.length ? `<p class="dim" style="margin-top:6px">Сверху те, что встретились последними.</p><dl>${l.map(g => `<div><dt>${esc(g.term)}</dt><dd>${isNew(g, pos) && mixed(l, pos) ? '<span class="tag">Новое.</span> ' : ""}${esc(g.text)}</dd></div>`).join("")}</dl>` : '<p class="empty">Пока ни одного непонятного слова.</p>'}</section>`;
  },
};
// Точки вокруг центра. Если людей много, раскладываем на два кольца со сдвигом
function ring(n, big, cx, cy) {
  const inner = big ? Math.min(6, Math.floor(n * .34)) : 0, outer = n - inner, el = (k, i, rx, ry, turn) => { const a = -Math.PI / 2 + turn + i / k * 2 * Math.PI; return [cx + Math.cos(a) * rx, cy - 8 + Math.sin(a) * ry]; };
  const out = even(outer, big ? 146 : 134, big ? 234 : 146, cx, cy - 8), inn = Array.from({ length: inner }, (_, i) => el(inner, i, 84, 118, Math.PI / inner));
  return [...out, ...inn];
}
function even(n, rx, ry, cx, cy) { // равные промежутки вдоль овала
  const pts = Array.from({ length: 721 }, (_, i) => { const a = -Math.PI / 2 + i / 720 * 2 * Math.PI; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; }), len = [0];
  for (let i = 1; i < 721; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return Array.from({ length: n }, (_, k) => pts[len.findIndex(l => l >= len[720] * k / n)]);
}
const rel = (list, pos, kind) => list.map(([p, t]) => `<button data-${kind}="${p.id}" style="--k:var(--${t.type})"><span class="ava">${pic(p, pos)}</span><span><b>${esc(nameOf(p, pos))}</b><br>${esc(t.text)}</span></button>`).join("");

function openCard(id) {
  const pos = place(), p = book.people.find(x => x.id === id), n = last(p.names, pos), facts = p.facts.filter(f => f.at <= pos), want = last(p.want, pos)?.text;
  const list = tiesOf(id, pos).map(([o, t]) => [book.people.find(x => x.id === o), t]);
  $("card").innerHTML = `<div class="hero" style="--c:${TINT[p.group]}">${pic(p, pos)}<div><h2>${esc(n.name)}</h2><p>${esc(n.role)}</p></div><button class="x" aria-label="Закрыть">×</button></div><div class="in">
    ${want ? `<h3>Чего хочет</h3><p>${esc(want)}</p>` : ""}${facts.length ? `<h3>Что уже известно</h3>${log(facts, pos)}` : '<p class="dim">Пока о нём почти ничего не сказано.</p>'}
    ${list.length ? `<h3>Связи</h3><div class="rel">${rel(list, pos, "who")}</div>` : ""}</div>`;
  if (!$("card").open) $("card").showModal();
  $("card").scrollTop = 0;
}

/* ---------- Поиск места по словам ---------- */
const plain = s => s.toLowerCase().replaceAll("ё", "е").replace(/[^a-zа-я0-9]+/g, " ").trim();
async function getText() {
  if (text) return text;
  const paras = await load(`books/${book.id}/text.json`), marks = []; let flat = " ", raw = 0;
  for (const p of paras) { const c = plain(p); marks.push([flat.length, c.length, raw, p.length]); if (c) flat += c + " "; raw += p.length; }
  return text = { paras, marks, flat, raw };
}
function lookup(t, phrase) {
  const w = plain(phrase).split(" ").filter(Boolean);
  if (w.length < 3) return { few: true };
  for (let n = w.length; n >= Math.max(3, w.length - 3); n--) for (const part of n === w.length ? [w] : [w.slice(0, n), w.slice(-n)]) {
    const q = part.join(" "), i = t.flat.indexOf(" " + q);
    if (i < 0) continue;
    if (t.flat.indexOf(" " + q, i + 1) >= 0) return { few: true };
    const m = t.marks.findLast(x => x[0] <= i + 1);
    return { at: (m[2] + m[3] * Math.min(1, (i + 1 - m[0]) / (m[1] || 1))) / t.raw };
  }
  return {};
}
async function seek() {
  const out = $("found"); out.textContent = "Ищу…";
  let r; try { r = lookup(await getText(), $("phrase").value); } catch { out.textContent = "Не получилось загрузить текст. Проверь интернет и попробуй ещё раз."; return; }
  if (r.few) return void (out.textContent = "Маловато слов, такое место может быть не одно. Добавь ещё несколько подряд.");
  if (r.at == null) return void (out.textContent = "Не нашёл такого места. Проверь опечатки или возьми другое предложение с этой же страницы.");
  const s = cur(), before = place();
  // старые точки, которые спорят с новой, выбрасываем
  const marks = (s.marks || []).filter(([p, a]) => (p < s.page && a < r.at) || (p > s.page && a > r.at));
  if (s.page > 1 && r.at > 0) marks.push([s.page, r.at]);
  marks.sort((a, b) => a[0] - b[0]);
  store.set(book.id, { page: s.page, total: s.total, marks, from: Math.min(s.from ?? -1, r.at) });
  draw();
  const shift = Math.round(Math.abs(r.at - before) * s.total);
  $("fit").open = true; $("found").textContent = shift ? `Нашёл и подвинул на ${shift} ${plural(shift, "страницу", "страницы", "страниц")}. Дальше страницы будут считаться точнее.` : "Нашёл. Страница и так считалась верно.";
}
async function peek() {
  try {
    const t = await getText(), n = place() * t.raw, i = Math.max(0, t.marks.findLastIndex(m => m[2] <= n)), at = n - t.marks[i][2], from = t.paras[i].lastIndexOf(" ", at) + 1;
    $("peek").innerHTML = `Сайт думает, что твоя страница начинается примерно так: <q>${esc(t.paras[i].slice(from, from + 90))}…</q>`;
  } catch { /* подсказка необязательна */ }
}

/* ---------- Отрисовка ---------- */
function draw(top) {
  const pos = place(); fillForm();
  $("tabs").hidden = pos < 0;
  $("tabs").innerHTML = TABS.map(([k, n]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${n}</button>`).join("");
  if (pos < 0) {
    $("view").innerHTML = `<div class="stage" style="min-height:46vh">${backdrop(book.cover)}</div><section><p class="lead">Впиши наверху две цифры: на какой ты странице и сколько всего страниц показывает твоя читалка. Обычно это видно внизу экрана, например «57 из 240».</p><p style="margin-top:12px">Сайт покажет героев и события только до начала твоей страницы.</p></section>`;
    return;
  }
  $("view").innerHTML = views[tab](pos);
  if (top) window.scrollTo(0, 0);
}
function drawShelf() {
  const n = innerWidth < 640 ? 2 : 4, books = catalog.map(b => { const s = store.get(b.id), pct = s ? Math.max(1, Math.round((s.done ? 1 : (s.page - 1) / s.total) * 100)) : 0;
    return `<div class="slot"><a class="vol" href="#${esc(b.id)}" style="--spine:${esc(b.spine)}"><span class="t"><b>${esc(b.title)}</b><span>${esc(b.author)}</span></span><span class="art">${backdrop(b.cover, "bg", "YMax")}</span><span class="p"><i style="width:${pct}%"></i>${s ? s.done ? "Прочитана" : `Страница ${s.page} из ${s.total}` : "Начать"}</span></a></div>`; });
  const cells = [...books, `<div class="slot"><p class="free">Здесь встанет следующая книга</p>${THINGS[1]()}</div>`]; let k = 2;
  while (cells.length < (n === 2 ? 6 : 8) || cells.length % n) { cells.push(`<div class="slot">${THINGS[k++ % THINGS.length]()}</div>`); }
  let html = ""; for (let i = 0; i < cells.length; i += n) html += `<div class="row" style="--n:${n}">${cells.slice(i, i + n).join("")}</div><div class="plank"></div>`;
  $("rows").innerHTML = html;
}
async function route() {
  const id = location.hash.slice(1), b = catalog.find(x => x.id === id);
  if ($("card").open) $("card").close();
  if (!b) { $("wait").hidden = true; $("book").hidden = true; $("shelf").hidden = false; drawShelf(); return; }
  if (book?.id !== id) {
    $("shelf").hidden = true; $("wait").hidden = false; $("wait").textContent = "Открываю книгу…";
    try { [book, looks] = await Promise.all([load(`books/${id}/book.json`), load(`books/${id}/looks.json`)]); } catch { book = null; $("wait").textContent = "Книга не загрузилась. Проверь интернет и обнови страницу."; return; }
    text = null; tab = "now"; center = null;
  }
  $("wait").hidden = true; $("shelf").hidden = true; $("book").hidden = false; $("title").textContent = book.short; $("msg").textContent = ""; draw(true);
}

/* ---------- События ---------- */
$("pageform").addEventListener("submit", e => { e.preventDefault(); document.activeElement?.blur?.(); submit(); });
for (const id of ["page", "total"]) {
  $(id).addEventListener("focus", e => { e.target.select(); $("show").hidden = false; $("minus").hidden = $("plus").hidden = true; });
  $(id).addEventListener("blur", () => setTimeout(() => { const s = cur(); if (s && !$("page").matches(":focus") && !$("total").matches(":focus") && num("page") === s.page && num("total") === s.total) fillForm(); }, 150));
}
$("minus").onclick = () => { const s = cur(); if (s.page > 1) move(s.page - 1, s.total); };
$("plus").onclick = () => { const s = cur(); if (s.page < s.total) move(s.page + 1, s.total); };
$("tabs").addEventListener("click", e => { const t = e.target.closest("[data-tab]"); if (t) { tab = t.dataset.tab; draw(true); } });
$("view").addEventListener("click", e => {
  const w = e.target.closest("[data-who]"), m = e.target.closest("[data-mid]");
  if (w) openCard(w.dataset.who);
  else if (m) { if (m.dataset.mid === center) openCard(center); else { center = m.dataset.mid; draw(true); } }
  else if (e.target.id === "seek") seek();
  else if (e.target.id === "fin") { const s = cur(); store.set(book.id, { ...s, from: place(), done: true }); draw(true); }
});
$("view").addEventListener("keydown", e => {
  if (e.target.id === "phrase" && e.key === "Enter") seek();
  const m = e.target.closest?.("g[data-mid]"); if (m && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); center = m.dataset.mid; draw(true); }
});
$("view").addEventListener("toggle", e => { if (e.target.id === "fit" && e.target.open) peek(); }, true);
$("view").addEventListener("input", e => {
  if (e.target.id !== "who") return;
  const q = plain(e.target.value); let n = 0;
  for (const c of document.querySelectorAll(".pc")) { c.hidden = !!q && !c.dataset.find.includes(q); n += !c.hidden; }
  for (const g of document.querySelectorAll(".group")) g.hidden = !g.querySelector(".pc:not([hidden])");
  $("nobody").hidden = n > 0;
});
$("card").addEventListener("click", e => { const w = e.target.closest("[data-who]"); if (w) openCard(w.dataset.who); else if (e.target === $("card") || e.target.closest(".x")) $("card").close(); });
addEventListener("hashchange", route);
let wide = innerWidth < 640; addEventListener("resize", () => { if (wide !== innerWidth < 640) { wide = !wide; if (!$("shelf").hidden) drawShelf(); } });

try { catalog = await load("books/index.json"); store.boot(); await route(); } catch (e) { $("wait").textContent = "Полка не загрузилась. Проверь интернет и обнови страницу."; console.error(e); }
