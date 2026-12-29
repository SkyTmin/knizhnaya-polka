// «Униженные и оскорблённые»: роман с продолжением. Рассказчик ходит по городу и собирает чужие тайны, поэтому здесь дом из глав, карта, тайны и письма.
// Рисунки: burin.js (лица) и plates.js (сцены). Цвет у портрета есть, только если Ваня видел человека сам.
import { tools, portrait, shadow, INK, PAPER, GAS, WAX } from "./burin.js";
import { parts } from "./plates.js";
import * as CITY from "./petersburg.js";
import { weave } from "./weave.js";
import { kit } from "./scenes.js";
import { t as $t } from "./say.js";
const { R, C, P, L, many } = kit, { hatch, ink, box, cut, shape, rnd } = tools, { S, win, rays } = parts;
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const last = (l, pos) => l?.filter(x => x.at <= pos).at(-1), novel = (x, all, isNew) => isNew(x) && all.some(y => !isNew(y)), fresh1 = `<span class="tag">${$t("Новое.")}</span> `;

/* ---------- Лица ---------- */
const stageOf = (p, pos) => last(p.stages, pos)?.text;
export const face = (p, pos) => `<g>${portrait(p.id, stageOf(p, pos), p.seen <= pos)}</g>`;
const person = (book, id) => book.people.find(p => p.id === id), nameAt = (p, pos) => last(p.names, pos), pic = (p, pos) => `<svg viewBox="0 0 200 240" aria-hidden="true">${face(p, pos)}</svg>`;

/* ---------- Кто кому кто, линиями ---------- */
// Место каждого на листе: столбец и ряд. Пустые ряды и столбцы складываются, поэтому в начале книги схема маленькая.
const SPOT = {}; `ivank:-4 semen:-3 grafn:-2 nain:-1 kprincess:0 mimi:1 lady:2 bride15:3
lakey:-3 father:-2 wife:-1 knyaz:0 countess:1 katyafather:2 diplomat:3
alexandrina:-4 shegrafinya:-3 jozefina:-2 minna:-1 alyosha:0 katya:1 frenchold:2 levbor:3 bezm:4
marya:-5 agasha:-4 matrena:-3 anna:-2 ihm:-1 nat:0 mavra:1 critic:2 antre:3 perepis:4
krieger:-4 schulz:-3 yanitor:-2 beggar:-1 vanya:0 masl:1 alex:2 mitr:3 kuma:4
millerdoch:-4 miller:-3 azorka:-2 smith:-1 nelly:0 doctor:1 oldglasses:2 arh:3 siz:4
kapitansha:-5 student:-4 drunk:-3 cousin:-2 mamafriend:-1 mother:0 bubnova:1 coffinwife:2 coffin:3 oficerka:4`.split("\n").forEach((r, y) => r.split(" ").forEach(v => { const [id, x] = v.split(":"); SPOT[id] = [+x, y]; }));
// Главная линия каждого: к кому он привязан на листе. Остальные его связи видны, когда на него нажмёшь
const VIA = { ivank: "knyaz", semen: "knyaz", grafn: "knyaz", nain: "knyaz", kprincess: "knyaz", mimi: "kprincess", lady: "knyaz", bride15: "knyaz", lakey: "knyaz", father: "wife", wife: "knyaz", knyaz: "alyosha", countess: "knyaz", katyafather: "countess", diplomat: "countess", alexandrina: "alyosha", shegrafinya: "alyosha", jozefina: "alyosha", minna: "alyosha", alyosha: "nat", katya: "alyosha", frenchold: "katya", levbor: "katya", bezm: "levbor",
  marya: "agasha", agasha: "matrena", matrena: "anna", anna: "ihm", ihm: "nat", nat: "vanya", mavra: "nat", critic: "vanya", antre: "vanya", perepis: "vanya", krieger: "miller", schulz: "miller", yanitor: "vanya", beggar: "vanya", masl: "vanya", alex: "masl", mitr: "masl", kuma: "mitr", millerdoch: "miller", miller: "smith", azorka: "smith", smith: "nelly", nelly: "vanya", doctor: "nelly", oldglasses: "nelly", arh: "bubnova", siz: "arh",
  kapitansha: "mother", student: "mother", drunk: "mother", cousin: "mamafriend", mamafriend: "mother", mother: "nelly", bubnova: "nelly", coffinwife: "bubnova", coffin: "coffinwife", oficerka: "siz", vanya: "nat" };
const MORE = ["alyosha knyaz", "katya countess", "anna nat", "smith vanya", "mother smith", "ihm vanya", "masl arh", "bubnova mother", "masl mitr", "nat beggar", "siz bubnova", "coffin mother", "oficerka bubnova", "ihm beggar", "father knyaz", "kuma bubnova", "azorka vanya", "krieger smith", "schulz smith", "siz masl", "countess katyafather", "knyaz katya"].map(v => v.split(" "));
const KIND = { kin: $t("родня"), love: $t("любовь"), care: $t("заботится"), friend: $t("рядом"), power: $t("служит или живёт у него"), plan: $t("дело, уговор"), foe: $t("вражда, обида") };
export const NAMES = { tree: $t("Кто кому кто"), empty: $t("Пока известно слишком мало людей. Загляни через страницу.") };
export const grove = (ids, ties, o) => weave({ SPOT, VIA, MORE, KIND }, ids, ties, o);

/* ---------- Вкладки ---------- */
export const TABS = [["now", $t("Сейчас")], ["people", $t("Герои")], ["tree", $t("Связи")], ["past", $t("Дом")], ["secrets", $t("Тайны")], ["words", $t("Слова")]];
let town = false, post = false, lit = null, stop = null; // открыта карта, открыты письма, какое окно раскрыто, какой адрес выбран
export const fresh = () => { town = post = false; lit = stop = null; };
export const click = e => { const b = e.target.closest("[data-etch]"); if (!b) return false; const [k, v] = b.dataset.etch.split(":");
  if (k === "town") town = v === "1"; if (k === "post") post = v === "1"; if (k === "win") lit = lit === +v ? -1 : +v; if (k === "stop") stop = v; return true; };
const MOOD = { un_street: "rain", un_lane: "rain", un_quay: "rain", un_yard: "rain", un_hospital: "rain", un_village: "land", un_manor: "land", un_garden: "land", un_nelroom: "land", un_salon: "hall", un_rest: "wine", un_bubroom: "wine", un_tavern: "wine" };
export const mood = ({ book, pos }) => MOOD[last(book.scenes, pos)?.bg] || "lamp";
const seg = (k, on, a, b) => `<div class="seg two"><button data-etch="${k}:0" aria-pressed="${!on}">${a}</button><button data-etch="${k}:1" aria-pressed="${on}">${b}</button></div>`;

/* Дом: глава это окно. Прочитал, и в нём загорается свет, а на занавеске видна тень того, кого в этой главе больше всех */
const FLOORS = [[5, 5, 5], [6, 5], [5, 5], [5, 4]], rom = c => (/[IVXL]+/.exec(c.name) || [c.name])[0];
const pane = (state, id, stage, i) => { const on = state !== "dark", w = 60, h = 74;
  return `<svg viewBox="0 0 60 82" aria-hidden="true">${R(4, 2, 52, 68, on ? (state === "now" ? "#ffd75e" : GAS) : "#3b4a55") + (on && id ? `<svg x="4" y="2" width="52" height="68" viewBox="30 ${stage === "kid" ? 40 : 14} 140 183" fill="${INK}" opacity=".78">${shadow(id, stage)}</svg>` : "") + (on ? (i % 3 ? P("M4 2H24Q22 20 9 30L4 32Z", PAPER, 'opacity=".8"') + P("M56 2H36Q38 20 51 30L56 32Z", PAPER, 'opacity=".8"') : P("M4 2H56V13H4Z", PAPER, 'opacity=".8"')) : ink(hatch(box(4, 2, 52, 68), { a: 60, g: 6, w: 1, seed: i }), 'opacity=".7"'))}
    ${L("M4 2H56V70H4Z", INK, 3) + L("M30 2V70M4 26H56", on ? INK : PAPER, on ? 2.4 : 1.6, on ? "" : 'opacity=".55"') + S([[0, 71], [60, 71], [57, 79], [3, 79]], "#d9d3bd", null, 1.8)}</svg>`; };
const starOf = (book, a, b, pos) => { const n = new Map(); book.scenes.forEach((s, i) => { const S0 = Math.max(a, s.at), S1 = Math.min(b, book.scenes[i + 1]?.at ?? 1, pos); if (S1 <= S0) return; for (const w of s.who) { const l = Math.min(S1, w.to ?? 1) - Math.max(S0, w.at ?? 0); if (l > 0 && w.id !== "vanya" && person(book, w.id).names[0].at <= pos) n.set(w.id, (n.get(w.id) || 0) + l); } }); return [...n].sort((x, y) => y[1] - x[1]).map(x => x[0]); };
const chapters = (book, pos) => book.chapters.map((c, i) => ({ ...c, i, end: i === book.chapters.length - 1, to: book.chapters[i + 1]?.at ?? 2 })).map(c => ({ ...c, on: c.at <= pos, now: c.at <= pos && c.to > pos }));
function indoors({ book, pos, isNew }) {
  const all = chapters(book, pos), open = lit === null ? all.findLast(c => c.on)?.i : lit, ev = c => book.events.filter(e => e.at <= pos && e.at > c.at && e.at <= c.to), before = book.events.filter(e => e.at <= pos);
  const sheet = c => { const who = starOf(book, c.at, c.to, pos).slice(0, 8).map(id => person(book, id)), l = ev(c), sc = book.scenes.filter(s => s.at <= pos && s.at >= c.at - 1e-6 && s.at < c.to), at = [...new Set((sc.length ? sc : [last(book.scenes, Math.min(pos, c.at + 1e-4))]).filter(Boolean).map(s => s.place))];
    return `<article class="sheet"><h3>${esc(c.end ? `${$t("Эпилог.")} ` + c.name : c.name)}</h3><p class="dim">${esc(at.slice(0, 4).join(" · "))}</p>${l.length ? `<ol>${l.map(e => `<li>${novel(e, before, isNew) ? fresh1 : ""}${esc(e.text)}${e.said ? ` <small>${esc(e.said)}</small>` : ""}</li>`).join("")}</ol>` : `<p>${c.now ? $t("Глава только началась.") : $t("Больших событий в этой главе нет.")}</p>`}
      ${who.length ? `<div class="folk">${who.map(p => `<button data-who="${p.id}">${pic(p, pos)}<span>${esc(nameAt(p, pos).short)}</span></button>`).join("")}</div>` : ""}</article>`; };
  const cell = c => { const id = c.on ? starOf(book, c.at, c.to, pos)[0] : null; return c.on ? `<button class="wnd${c.now ? " now" : ""}${c.i === open ? " open" : ""}" data-etch="win:${c.i}" aria-expanded="${c.i === open}" aria-label="${esc(c.part + ", " + c.name)}${ev(c).some(e => novel(e, before, isNew)) ? $t(", есть новое") : ""}">${pane(c.now ? "now" : "lit", id, id && stageOf(person(book, id), pos), c.i)}<b>${c.end ? "" : esc(rom(c))}</b>${ev(c).some(e => novel(e, before, isNew)) ? "<i></i>" : ""}</button>` : `<span class="wnd">${pane("dark", null, null, c.i)}</span>`; };
  const attic = all.at(-1), names = [...new Set(all.map(c => c.part))].slice(0, 4), floors = names.map((n, k) => { let l = all.filter(c => c.part === n); return { n, on: l[0].on, rows: FLOORS[k].map(m => l.splice(0, m)) }; });
  const rowOf = r => { const o = r.find(c => c.i === open && c.on); return `${o ? sheet(o) : ""}<div class="tier" style="--n:${r.length}">${r.map(cell).join("")}</div>`; }, read = all.filter(c => c.on).length;
  return `<section><h2>${$t("Дом")}</h2>${seg("town", town, $t("Дом"), $t("Город"))}<p class="dim" style="margin-top:12px">${$t("Роман печатали в журнале по главам. Здесь каждая глава это окно: дошёл до неё, и в окне загорается свет. На занавеске тень того, кто в этой главе главный. Читать дом снизу вверх.")}</p>
    <div class="facade"><svg class="roof" viewBox="0 0 400 96" preserveAspectRatio="none" aria-hidden="true">${S([[8, 96], [44, 34], [356, 34], [392, 96]], "#4a5a63", { a: 88, g: 8, w: 1.4 }) + [[78, 8], [300, 2]].map(([x, y]) => S([[x, y], [x + 24, y], [x + 24, 52], [x, 52]], WAX, { a: 0, g: 6, w: 1 })).join("")}</svg>
      ${attic.on ? `<div class="attic">${cell(attic)}</div>${open === attic.i ? sheet(attic) : ""}` : `<div class="attic">${cell(attic)}</div>`}
      ${floors.toReversed().map(f => `<div class="floor"><p class="tablet">${esc(f.n)}</p>${f.rows.toReversed().map(rowOf).join("")}</div>`).join("")}
      <svg class="street" viewBox="0 0 400 92" aria-hidden="true">${R(0, 0, 400, 66, "#8a7a5c") + ink(hatch(box(0, 0, 400, 66), { a: 0, g: 9, w: 1.2, trim: .3 })) + S([[172, 66], [172, 20], [186, 8], [214, 8], [228, 20], [228, 66]], "#5d4c3c", { a: 88, g: 6, w: 1 }) + S([[40, 16], [140, 16], [140, 66], [40, 66]], "#3b4a55") + R(46, 34, 88, 32, GAS) + S([[34, 8], [146, 8], [146, 26], [34, 26]], PAPER) + `<text x="90" y="21.500" text-anchor="middle" font-size="12" font-weight="800" fill="${INK}" font-family="Gazette,serif">${$t("Кондитерская")}</text>` + L("M68 34V66M112 34V66", INK, 2) + S([[262, 16], [362, 16], [362, 66], [262, 66]], "#3b4a55") + many(3, i => win(270 + i * 31, 24, 24, 42, i === 1)) + R(0, 66, 400, 26, "#7f8a8c") + ink(many(30, i => cut(rnd(i) * 390, 70 + rnd(i + 4) * 20, rnd(i) * 390 + 18, 70 + rnd(i + 4) * 20, 1.1))) + L("M0 66H400", INK, 2.4)}</svg></div>
    <p class="dim" style="margin-top:10px">${$t("Горит окон: {a} из {b}.", { a: read, b: all.length })}</p></section>`;
}

/* Город: настоящая карта, дома отмечены по тому, что сказано в тексте */
const PIN = { miller: [275, 196], garret: [273, 221], sixth: [120, 62], bub: [130, 80], isak: [262, 172], liteiny: [498, 90], nath: [379, 249], masl: [536, 110], prince: [288, 141], countess: [205, 255], rest: [316, 128], mesh: [322, 186], goroh: [352, 216], line13: [66, 78] };
const RIVER = [[$t("Нева"), 184, 138, -33, 1], [$t("Фонтанка"), 478, 176, -56, 1], [$t("Невский"), 440, 145, 14], [$t("Вознесенский"), 280, 288, -89], [$t("Гороховая"), 397, 270, 53], [$t("Литейный"), 492, 136, -88], [$t("Васильевский остров"), 62, 126, -30]];
function outdoors({ book, pos, isNew }) {
  const m = new Map(); for (const s of book.spots) if (s.at <= pos) { const old = m.get(s.id); m.set(s.id, { ...s, n: old?.n ?? m.size + 1, first: old?.first ?? s }); } if (m.has("bub")) m.delete("sixth");
  const l = [...m.values()].map((s, i) => ({ ...s, n: i + 1 })), here = l.filter(s => PIN[s.id]), off = l.filter(s => !PIN[s.id]), cur = here.find(s => s.id === stop) || here.at(-1), z = 2.1;
  if (cur && typeof requestAnimationFrame === "function") requestAnimationFrame(() => { const b = document.querySelector(".city"); if (b) { b.scrollLeft = PIN[cur.id][0] * z - b.clientWidth / 2; b.scrollTop = PIN[cur.id][1] * z - b.clientHeight / 2; } });
  const item = s => `<li class="${s === cur ? "on" : ""}">${PIN[s.id] ? `<button data-etch="stop:${s.id}"><i>${s.n}</i>` : "<div><i></i>"}<span><b>${novel(s.first, l.map(x => x.first), isNew) ? fresh1 : ""}${esc(s.name)}</b>${esc(s.text)}</span>${PIN[s.id] ? "</button>" : "</div>"}</li>`;
  return `<section><h2>${$t("Город")}</h2>${seg("town", town, $t("Дом"), $t("Город"))}<p class="dim" style="margin-top:12px">${$t("Настоящая карта: реки и улицы на своих местах. Точки стоят примерно, потому что в романе названа улица, а номера дома нет. Карту можно двигать пальцем.")}</p>
    ${cur ? `<div class="city" tabindex="0" role="group" aria-label="${$t("Карта Петербурга")}"><svg viewBox="0 0 ${CITY.W} ${CITY.H}" width="${CITY.W * z}" height="${CITY.H * z}">${R(0, 0, CITY.W, CITY.H, "#e2e0d2")}<path d="${CITY.STREETS}" fill="none" stroke="#fbfaf5" stroke-width="4.600" stroke-linecap="round"/><path d="${CITY.STREETS}" fill="none" stroke="#a49d86" stroke-width=".8" stroke-dasharray="3 3"/><path d="${CITY.WATER}" fill="#8fa8ae" fill-rule="evenodd" stroke="${INK}" stroke-width=".9"/>
      ${C(263, 149, 5.5, "#c9a13c", `stroke="${INK}" stroke-width="1"`) + L("M263 143.500V138M261 140H265", INK, 1)}${RIVER.map(([t, x, y, a, wet]) => `<text x="${x}" y="${y}" transform="rotate(${a} ${x} ${y})" text-anchor="middle" class="${wet ? "water" : ""}">${t}</text>`).join("")}
      <g transform="translate(20 ${CITY.H - 14})"><path d="M0 0H50M0 -3V3M50 -3V3" stroke="${INK}" stroke-width="1.200" fill="none"/><text x="25" y="-5" text-anchor="middle">${$t("500 метров")}</text></g><g transform="translate(${CITY.W - 20} 28)"><path d="M0 -16L5 4L0 0L-5 4Z" fill="${INK}"/><text y="14" text-anchor="middle">${$t("север")}</text></g>
      ${here.filter(s => s !== cur).concat(cur).map(s => { const [x, y] = PIN[s.id], on = s === cur; return `<g class="flag${on ? " on" : ""}" data-etch="stop:${s.id}" role="button" tabindex="0" aria-label="${esc(s.name)}" transform="translate(${x} ${y})"><circle r="11" fill="transparent"/><circle r="${on ? 9.5 : 7.5}"/><text y="${on ? 3.6 : 3}" text-anchor="middle" font-size="${on ? 10 : 8.5}">${s.n}</text></g>`; }).join("")}</svg></div>
      <p class="dim credit">${$t("© участники")} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a></p><ol class="spots">${[cur, ...here.filter(s => s !== cur).toReversed()].map(item).join("")}</ol>` : `<p class="empty">${$t("Пока ни одного адреса.")}</p>`}
    ${off.length ? `<h3 style="margin-top:22px">${$t("Точного места в романе нет")}</h3><ol class="spots">${off.toReversed().map(item).join("")}</ol>` : ""}</section>`;
}

/* Тайны: кто что знает на этой странице и от кого скрывают */
const faces = (l, book, pos, cls) => `<div class="folk ${cls}">${l.map(k => { const p = person(book, k.id); return `<button data-who="${p.id}">${pic(p, pos)}<span>${esc(nameAt(p, pos).short)}</span>${k.text ? `<small>${esc(k.text)}</small>` : ""}</button>`; }).join("")}</div>`;
const riddle = (s, { book, pos, isNew }, all) => { const know = s.knows.filter(k => k.at <= pos), hid = s.hide.filter(k => k.at <= pos && !(k.to <= pos)), out = s.over?.at <= pos;
  return `<article class="riddle${out ? " out" : ""}"><h3>${novel(s, all, isNew) ? fresh1 : ""}${esc(s.text)}</h3>${out ? `<p class="how">${esc(s.over.text)}</p>` : ""}<h4>${out ? $t("Кто знал") : $t("Кто знает")}</h4>${faces(know, book, pos, "")}${hid.length && !out ? `<h4>${$t("От кого скрывают")}</h4>${faces(hid, book, pos, "dark")}` : ""}</article>`; };
export function extra(x) { // под сценой: тайна, которая сейчас ближе всего
  const l = x.book.secrets.filter(s => s.at <= x.pos && !(s.over?.at <= x.pos)), s = l.at(-1); if (!s) return "";
  return `<section><h2>${$t("Тайна")}</h2><p class="dim">${$t("Последняя, о которой ты узнал. Все остальные во вкладке «Тайны».")}</p>${riddle(s, x, l)}</section>`;
}
const envelope = (l, { book, pos, isNew }, all) => { const who = id => id ? nameAt(person(book, id), pos).short : $t("Без подписи"), mini = id => id ? `<button data-who="${id}">${pic(person(book, id), pos)}</button>` : '<span class="nobody">?</span>';
  return `<article class="letter"><div class="stamp">${mini(l.a)}<svg viewBox="0 0 40 20" aria-hidden="true"><path d="M2 10H34M26 3L35 10L26 17" fill="none" stroke="${INK}" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>${mini(l.b)}</div><p class="addr">${novel(l, all, isNew) ? fresh1 : ""}<b>${esc(who(l.a))}</b><b>${esc(who(l.b))}</b></p><p>${esc(l.text)}</p></article>`; };
export const views = {
  past: x => town ? outdoors(x) : indoors(x),
  secrets(x) {
    const { book, pos } = x, l = book.secrets.filter(s => s.at <= pos), live = l.filter(s => !(s.over?.at <= pos)).toReversed(), out = l.filter(s => s.over?.at <= pos).toReversed(), m = book.letters.filter(s => s.at <= pos).toReversed(), bar = seg("post", post, $t("Тайны"), $t("Письма"));
    if (post) return `<section><h2>${$t("Письма")}</h2>${bar}<p class="dim" style="margin-top:12px">${$t("Кто, кому и о чём писал. Суть пересказана коротко. Сверху последние.")}</p>${m.length ? `<div class="mail">${m.map(v => envelope(v, x, m)).join("")}</div>` : `<p class="empty">${$t("Пока ни одного письма.")}</p>`}</section>`;
    return `<section><h2>${$t("Тайны")}</h2>${bar}<p class="dim" style="margin-top:12px">${$t("Здесь все что-то недоговаривают. Видно, кто уже знает и от кого скрывают, по твою страницу.")}</p>${live.length ? live.map(s => riddle(s, x, l)).join("") : `<p class="empty">${$t("Пока никто ничего не скрывает.")}</p>`}</section>${out.length ? `<section><h2>${$t("Уже раскрылось")}</h2>${out.map(s => riddle(s, x, l)).join("")}</section>` : ""}`;
  },
};

/* ---------- Воздух: дождь на улице, мотыльки у лампы, пух над садом. Под пальцем круги на луже или загорается огонёк ---------- */
const WET = /street|lane|yard/, GREEN = /village|manor|garden/;
export function air(box) {
  const k = box.dataset.air, r = Math.random, n = WET.test(k) ? 26 : GREEN.test(k) ? 9 : /hospital/.test(k) ? 0 : 5, c = WET.test(k) ? "wet" : GREEN.test(k) ? "seed" : "moth";
  box.innerHTML = many(n, () => `<i class="${c}" style="left:${(r() * 104).toFixed(0)}%;top:${c === "wet" ? -8 : (14 + r() * 40).toFixed(0)}%;animation-duration:${(c === "wet" ? .7 + r() * .5 : 6 + r() * 6).toFixed(1)}s;animation-delay:${(-r() * 9).toFixed(1)}s"></i>`);
}
export function blot(stage, e) {
  const b = stage.getBoundingClientRect(), k = stage.querySelector(".air")?.dataset.air || "", s = document.createElement("i"), wet = WET.test(k) || /quay/.test(k); s.className = wet ? "ring3" : "spark3"; s.style.cssText = `left:${e.clientX - b.left}px;top:${e.clientY - b.top}px`;
  s.innerHTML = wet ? "<b></b><b></b><b></b>" : `<svg viewBox="-60 -60 120 120">${rays(0, 0, 26)}</svg>`; (stage.querySelector(".air") || stage).append(s); setTimeout(() => s.remove(), 1600);
}
