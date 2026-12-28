// Карта-метро: схемы «кто кому кто» всех книг на одной карте. Древо каждой книги стоит целиком, таким же, как в самой книге. Карта только для просмотра.
// Прочитанная книга открыта целиком, начатая до страницы читателя, не начатая закрыта. Всё о героях берётся из книги на странице читателя (city в app.js).
// Книги одного писателя стоят на одной линии по годам, похожих героев из разных книг соединяют пары из sources/metro/source.py.
import { mount } from "./map.js";
import { t as $t, folds, bits, glue, tongue } from "./say.js";

const calm = matchMedia("(prefers-reduced-motion:reduce)"), n1 = v => +v.toFixed(1), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), key2 = (a, b) => [a, b].sort().join();
const wrap = (t, n = 13) => folds(t, n);
const flat = matchMedia("(max-height:500px) and (min-width:600px)"); // телефон лёжа: панель сбоку
const HUB = 46, GAP = 90, ROW = 190, LINE = 98, PAD = 56; // станция книги, расстояния между листами, высота строки названия, поля листа

/* ---------- Линии: чертёж в точки и обратно ---------- */
function trace(d) { // путь из M L H V Q C в точки
  const out = []; let x = 0, y = 0;
  for (const [, c, s] of d.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
    const v = (s.match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).map(Number), step = { M: 2, L: 2, H: 1, V: 1, Q: 4, C: 6 }[c]; if (!step) continue;
    for (let i = 0; i + step <= v.length; i += step) {
      const p = v.slice(i, i + step);
      if (c === "H") x = p[0]; else if (c === "V") y = p[0]; else if (step === 2) [x, y] = p;
      else { const [a, b] = [x, y]; for (let k = 1; k <= 14; k++) { const t = k / 14, u = 1 - t; out.push(c === "Q" ? [u * u * a + 2 * u * t * p[0] + t * t * p[2], u * u * b + 2 * u * t * p[1] + t * t * p[3]] : [u ** 3 * a + 3 * u * u * t * p[0] + 3 * u * t * t * p[2] + t ** 3 * p[4], u ** 3 * b + 3 * u * u * t * p[1] + 3 * u * t * t * p[3] + t ** 3 * p[5]]); } [x, y] = p.slice(-2); continue; }
      out.push([x, y]);
    }
  }
  return out;
}
const round = (pts, r) => pts.map(([x, y], i) => { if (!i) return `M${n1(x)} ${n1(y)}`; const b = pts[i + 1]; if (!b) return `L${n1(x)} ${n1(y)}`; const a = pts[i - 1], la = Math.hypot(x - a[0], y - a[1]) || 1, lb = Math.hypot(b[0] - x, b[1] - y) || 1, q = Math.min(r, la / 2, lb / 2); return `L${n1(x + (a[0] - x) / la * q)} ${n1(y + (a[1] - y) / la * q)}Q${n1(x)} ${n1(y)} ${n1(x + (b[0] - x) / lb * q)} ${n1(y + (b[1] - y) / lb * q)}`; }).join("");
const bow = (a, b, k) => `M${n1(a[0])} ${n1(a[1])}Q${n1((a[0] + b[0]) / 2 + (b[1] - a[1]) * k)} ${n1((a[1] + b[1]) / 2 - (b[0] - a[0]) * k)} ${n1(b[0])} ${n1(b[1])}`;
const arc = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], k = Math.abs(dy) < 20 ? .24 : Math.abs(dx) < 20 ? .3 : .14; return bow(a, b, dx * dy > 0 ? k : -k); };

/* Дорога в обход портретов: клетки, восемь сторон, за поворот и за чужую линию берётся плата */
function pathfinder(box, solid, used) {
  const g = 20, W = Math.ceil(box.w / g) + 1, H = Math.ceil(box.h / g) + 1, wall = new Uint8Array(W * H), busy = new Uint8Array(W * H), cell = (x, y) => [clamp(Math.round((x - box.x) / g), 0, W - 1), clamp(Math.round((y - box.y) / g), 0, H - 1)];
  const each = (x0, y0, x1, y1, f) => { const [a, b] = cell(x0, y0), [c, d] = cell(x1, y1); for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) f(y * W + x, box.x + x * g, box.y + y * g); };
  for (const s of solid) { each(s.x - 60, s.y - 60, s.x + 60, s.y + 60, (i, x, y) => { if (Math.hypot(x - s.x, y - s.y) < 60) wall[i] = 1; }); if (s.h) each(s.lx - s.lw - 6, s.y + 50, s.lx + s.lw + 6, s.y + 50 + s.h, i => { wall[i] = 1; }); }
  const lay = pts => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 9); for (let k = 0; k <= n; k++) { const [x, y] = cell(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); busy[y * W + x] = 1; } } };
  used.forEach(lay);
  const D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  return { lay, go(a, b) { // от станции a к станции b; своими кругами обе не мешают
    const near = (x, y, s) => Math.hypot(box.x + x * g - s.x, box.y + y * g - s.y) < 62, [ax, ay] = cell(a.x, a.y), [bx, by] = cell(b.x, b.y), best = new Float32Array(W * H * 9).fill(1e9), from = new Int32Array(W * H * 9).fill(-1), heap = [];
    const push = (c, s) => { let i = heap.push([c, s]) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= c) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
    const pop = () => { const top = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (heap[c + 1]?.[0] < heap[c][0]) c++; if (heap[c][0] >= heap[i][0]) break; [heap[c], heap[i]] = [heap[i], heap[c]]; i = c; } } return top; };
    const s0 = (ay * W + ax) * 9 + 8; best[s0] = 0; push(0, s0); let end = -1;
    while (heap.length) {
      const [c, s] = pop(), dir = s % 9, i = (s - dir) / 9, x = i % W, y = (i - x) / W; if (c > best[s] + 6 + Math.hypot(bx - x, by - y)) continue; if (x === bx && y === by) { end = s; break; }
      for (let d = 0; d < 8; d++) {
        const X = x + D[d][0], Y = y + D[d][1]; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const j = Y * W + X; if (wall[j] && !near(X, Y, a) && !near(X, Y, b)) continue;
        const turn = dir === 8 ? 0 : Math.min((d - dir + 8) % 8, (dir - d + 8) % 8); if (turn > 2) continue;
        const n = best[s] + (d % 2 ? 1.414 : 1) + [0, 1.2, 3][turn] + (busy[j] ? 1.6 : 0) + (d % 2 ? .12 : 0), q = j * 9 + d; if (n < best[q]) { best[q] = n; from[q] = s; push(n + Math.hypot(bx - X, by - Y), q); }
      }
    }
    if (end < 0) return [[a.x, a.y], [b.x, b.y]];
    const pts = []; for (let s = end; s >= 0; s = from[s]) { const i = Math.floor(s / 9), x = i % W; pts.unshift([box.x + x * g, box.y + (i - x) / W * g]); }
    pts[0] = [a.x, a.y]; pts[pts.length - 1] = [b.x, b.y]; // клетка чуть мимо центра: первый и последний прямой кусок сдвигаем на него
    return pts.filter((p, i) => { const q = pts[i - 1], r = pts[i + 1]; return !q || !r || Math.abs((p[0] - q[0]) * (r[1] - p[1]) - (p[1] - q[1]) * (r[0] - p[0])) > .5; });
  } };
}

export function setup({ $, esc, plural, store, shelf, load, open, city, pic, visit }) {
  const HASH = "#metro", root = $("metro");
  let data = null, world = null, map = null, sel = null, view = null, card = null, low = false, bare = false; // low: спрятан низ, bare: спрятано всё, кроме карты
  const memo = () => ({ open: store.get("metro")?.open || null, low: !!store.get("metro")?.low }), keep = o => store.set("metro", { ...memo(), ...o });

  /* ---------- Древо: схема книги, а под ней те, кто в семейное древо не вошёл ---------- */
  function town(b, C) {
    const id = b.id, by = new Map([...C.by].map(([k, n]) => [k, { x: n.x, y: n.y, wed: n.wed || 0 }])), out = [...C.who.keys()].filter(k => !by.has(k)), lines = [], edge = new Map();
    const tie = (x, y) => C.ties.find(t => key2(t.a, t.b) === key2(x, y)), word = (x, hub) => { const t = tie(x, hub); return t ? { type: t.type, text: t.say.length === 1 && t.to ? C.kinds[t.type] : t.a === x ? t.say[0] : t.say.at(-1) } : null; };
    let html = C.html.replaceAll(' data-id="', ` data-id="${id}/`).replaceAll('id="disc"', `id="md-${id}"`).replaceAll("url(#disc)", `url(#md-${id})`).replace(/<g transform="(translate\([^"]*\) scale\([\d.]+\))"><\/g>/g, '<g class="fc" transform="$1"></g>');
    const cut = html.search(/<g class="mn/); let wires = cut < 0 ? html : html.slice(0, cut), nodes = cut < 0 ? "" : html.slice(cut);
    for (const m of wires.matchAll(/<path class="([^"]*)" data-edge="([^"]*)" d="([^"]*)"/g)) { const k = m[2]; edge.set(k, m[3]); }
    const bounds = C.bounds ? { ...C.bounds } : { x: -66, y: -56, w: 132, h: 20 }, says = k => { const w = via.get(k), t = w && word(k, w); return [wrap(C.who.get(k).short), t && !C.who.get(k).short.toLowerCase().includes(t.text) ? wrap(t.text, 15) : [], t?.type]; }, via = new Map();
    if (out.length) {
      // к кому вести линию: к тому, с кем книга связала его раньше всех
      const wait = new Set(out); for (let more = true; more;) { more = false; for (const k of [...wait]) { const t = C.ties.filter(t => t.a === k || t.b === k).map(t => t.a === k ? t.b : t.a).filter(o => by.has(o) || via.has(o)).sort((p, q) => C.early(k, p) - C.early(k, q))[0]; if (t) { via.set(k, t); wait.delete(k); more = true; } } }
      const col = 138, wide = Math.max(bounds.w, Math.min(out.length, 5) * col), n = Math.max(1, Math.floor(wide / col)), rows = Math.ceil(out.length / n), y0 = by.size ? bounds.y + bounds.h + 110 : 0, x0 = by.size ? bounds.x + bounds.w / 2 : 0;
      const root_ = k => { let q = k, i = 0; while (via.has(q) && i++ < 9) q = via.get(q); return by.get(q)?.x ?? 0; }, l = [...out].sort((p, q) => root_(p) - root_(q)), per = Math.ceil(l.length / rows); let y = y0;
      for (let r = 0; r < rows; r++) { const row = l.filter((_, i) => i % rows === r), high = Math.max(...row.map(k => { const [a, b_] = says(k); return a.length + b_.length; })); row.forEach((k, i) => by.set(k, { x: x0 + (i - (row.length - 1) / 2) * col + (rows > 1 ? (r % 2 ? 30 : -30) : 0), y, wed: 0, out: true })); y += 46 + 20 * high + 116; }
      const xs = out.map(k => by.get(k).x), x1 = Math.min(bounds.x, ...xs.map(x => x - 70)), x2 = Math.max(bounds.x + bounds.w, ...xs.map(x => x + 70)); Object.assign(bounds, { x: x1, w: x2 - x1, h: y - 90 - bounds.y });
      const solid = [...by].map(([k, m]) => { const w = m.out ? says(k).slice(0, 2).flat() : (wires.match(/class="band"/) ? (glue() ? C.who.get(k).short.split(" ") : folds(C.who.get(k).short, 11)).slice(0, 3) : wrap(C.who.get(k).short)); return { ...m, h: w.length * 20 + 6, lx: m.x - m.wed * -16, lw: Math.max(...w.map(t => t.length)) * 5.2 }; });
      const road = pathfinder({ x: bounds.x - 20, y: bounds.y - 10, w: bounds.w + 40, h: bounds.h + 20 }, solid, [...edge.values()].map(trace));
      for (const [k, t] of via) { const pts = road.go(by.get(k), by.get(t)); road.lay(pts); const d = round(pts, 16), type = tie(k, t).type; edge.set(key2(k, t), d); lines.push(`<path class="under" d="${d}"/><path class="bond ${type}" data-edge="${key2(k, t)}" d="${d}"/>`); }
      nodes += out.map(k => { const m = by.get(k), p = C.who.get(k), [a, b_, type] = says(k); return `<g class="mn out" tabindex="0" role="button" data-id="${id}/${k}" aria-label="${esc(p.name)}" transform="translate(${n1(m.x)} ${n1(m.y)})"><circle class="hit" r="50"/><circle class="disc" r="38" fill="${p.tint}"/><g clip-path="url(#md-${id})"><g class="fc" transform="translate(-43.5 -48) scale(.435)"></g></g><circle class="ring" r="46"/><g class="hang"><text class="sign" y="50">${a.map(t => `<tspan class="nm" x="0" dy="20">${esc(t)}</tspan>`).join("")}${b_.map(t => `<tspan x="0" dy="20" style="fill:var(--${type})">${esc(t)}</tspan>`).join("")}</text></g></g>`; }).join("");
      if (!wires.includes("<clipPath")) wires = `<clipPath id="md-${id}"><circle r="38"/></clipPath>${wires}`;
      wires = wires.includes('<g class="threads">') ? wires.replace('<g class="threads">', `${lines.join("")}<g class="threads">`) : wires + lines.join("");
    }
    if (!wires.includes('class="threads"')) wires += '<g class="threads"></g>';
    const BAND = /<rect class="band"[^>]*>|<g class="specks">.*?<\/g>/gs; wires = wires.replace(BAND, ""); // полосы и крапинки остаются в книге: на карте у всех древ общий фон
    // линии между ними в древе нет: при выборе героя её рисуют дугой
    const thin = (x, y) => !edge.has(key2(x, y)) && !edge.has("b:" + key2(x, y)) && ![[x, y], [y, x]].some(([p, c]) => C.blood?.some(l => l.id === c && (l.a === p || l.b === p)) && edge.has("f:" + c));
    const deg = k => C.ties.filter(t => t.a === k || t.b === k).length, core = [...by.keys()].sort((p, q) => deg(q) - deg(p))[0];
    const twos = [...C.ties.reduce((m, t) => m.has(key2(t.a, t.b)) ? m : m.set(key2(t.a, t.b), t), new Map()).values()]; // для счёта: каждая пара героев один раз, даже если они и родня, и друзья
    return { ...C, twos, id, by, wires, nodes, bounds, tie, word, thin, core, tie2: (x, y) => tie(x, y), mates: k => C.ties.filter(t => (t.a === k || t.b === k) && by.has(t.a) && by.has(t.b)).map(t => t.a === k ? t.b : t.a), tagOf: (k, hub) => C.tag && !by.get(k).out && !by.get(hub)?.out ? C.tag(k, hub || null) : null, base: says };
  }

  /* ---------- Мир: листы по порядку лет, ряды змейкой, ширина подбирается под экран ---------- */
  const titled = s => { const w = bits(s), g = glue(); if (w.length < 2 || s.length < (g ? 9 : 6)) return [s]; let best = [s], m = 1e9; for (let i = 1; i < w.length; i++) { const l = [w.slice(0, i).join(g), w.slice(i).join(g)], v = Math.max(...l.map(t => t.length)); if (v < m) { m = v; best = l; } } return best; };
  async function gather() {
    if (!data) { data = await load("books/metro.json"); if (tongue !== "ru") { data.lines = Object.fromEntries(Object.entries(data.lines).map(([k, v]) => [$t(k), { ...v, name: $t(v.name) }])); for (const l of data.links) { l.name = $t(l.name); l.text = $t(l.text); } } } const list = shelf(), order = [...new Set(list.map(b => b.author))];
    const cities = await Promise.all(list.map(async b => {
      const s = store.get(b.id), C = s ? city(await open(b.id)) : null, t = C && town(b, C), year = data.years[b.id] || b.year || 0, name = titled(t?.short || b.title), wide = Math.max(...name.map(x => x.length)) * 47 + 150, lines = name.length;
      const base = { id: b.id, book: b, author: b.author, year, name, state: !s ? "shut" : s.done ? "done" : "part", page: s, head: HUB + 24 + lines * LINE + (t?.by.size ? 164 : 84) };
      if (!t?.by.size) return { ...base, t: null, w: Math.max(480, wide + 110), h: base.head + 90 };
      const w = Math.max(wide, t.bounds.w) + PAD * 2, h = base.head + t.bounds.h + PAD; return { ...base, t, w, h, dx: (w - t.bounds.w) / 2 - t.bounds.x, dy: base.head - t.bounds.y };
    }));
    return cities.sort((a, b) => order.indexOf(a.author) - order.indexOf(b.author) || a.year - b.year);
  }
  function arrange(cities, vw, vh) {
    const groups = Object.values(Object.groupBy ? Object.groupBy(cities, c => c.author) : cities.reduce((m, c) => ((m[c.author] ||= []).push(c), m), {}));
    const plan = max => { // разложить по рядам не шире max
      const rows = []; for (const g of groups) { let row = null; for (const c of g) { if (row && row.w + GAP + c.w <= max) { row.l.push(c); row.w += GAP + c.w; } else rows.push(row = { l: [c], w: c.w }); } }
      const w = Math.max(...rows.map(r => r.w)); let y = 0; const spots = [];
      rows.forEach((r, i) => { const l = i % 2 ? [...r.l].reverse() : r.l, spare = w - r.w, gap = l.length > 1 ? GAP + Math.min(spare / (l.length - 1), 260) : 0, used = r.w - GAP * (l.length - 1) + gap * (l.length - 1); let x = (w - used) / 2 + (l.length === 1 && rows.length > 1 ? spare * (i % 2 ? .22 : -.22) : 0), low = 0; l.forEach((c, k) => { const s = l.length > 1 && k % 2 ? 64 : 0; spots.push([c, x, y + s, i]); x += c.w + gap; low = Math.max(low, s + c.h); }); y += low + ROW + (rows[i + 1] && rows[i + 1].l[0].author !== r.l[0].author ? 90 : 0); });
      return { spots, rows, w, h: y - ROW };
    };
    const sums = new Set(); for (let i = 0; i < cities.length; i++) { let s = 0; for (let k = i; k < cities.length; k++) { s += cities[k].w + (k > i ? GAP : 0); sums.add(s); } }
    const best = [...sums].filter(s => s >= Math.max(...cities.map(c => c.w))).map(plan).sort((a, b) => Math.min(vw / (b.w + 180), vh / (b.h + 180)) - Math.min(vw / (a.w + 180), vh / (a.h + 180)))[0];
    for (const [c, x, y, r] of best.spots) Object.assign(c, { x, y, row: r, hub: [x + c.w / 2, y] });
    const x0 = -90, y0 = -90; return { cities, rows: best.rows, bounds: { x: x0, y: y0, w: best.w + 180, h: best.h + 180 }, wide: best.w };
  }
  function tracks(W) { // линия писателя от книги к книге, между писателями пунктир
    const legs = [];
    W.cities.forEach((c, i) => {
      const n = W.cities[i + 1]; if (!n) return; const [ax, ay] = c.hub, [bx, by] = n.hub, ferry = c.author !== n.author, s = Math.sign(bx - ax) || 1; let pts;
      if (c.row === n.row) { const m = s > 0 ? (c.x + c.w + n.x) / 2 : (c.x + n.x + n.w) / 2, h = Math.abs(by - ay) / 2 * s; pts = [[ax, ay], [m - h, ay], [m + h, by], [bx, by]]; }
      else { const right = c.row % 2 === 0, l = W.cities.filter(q => q.row === c.row || q.row === n.row), x = right ? Math.max(...l.map(q => q.x + q.w)) + 48 : Math.min(...l.map(q => q.x)) - 48; pts = [[ax, ay], [x, ay], [x, by], [bx, by]]; }
      legs.push({ a: c, b: n, ferry, pts, d: round(pts, 70), line: data.lines[c.author] });
    });
    return legs;
  }

  function network(W) { // похожие герои из разных книг: пара видна, когда читатель знает обоих
    W.spot = k => { const [b, i] = k.split("/"), c = W.cities.find(c => c.id === b), n = c?.t?.by.get(i); return n && [n.x + c.dx + c.x, n.y + c.dy + c.y]; };
    W.links = data.links.filter(l => [[l.a, l.ga], [l.b, l.gb]].every(([k, at]) => { const c = W.cities.find(c => c.id === k.split("/")[0]); return c?.t && at <= c.t.pos && c.t.by.has(k.split("/")[1]); }));
  }

  /* ---------- Рисунок ---------- */
  const cityG = (c, inner, cls = "") => `<g data-book="${c.id}" class="${cls}"><g class="map" transform="translate(${n1(c.x + c.dx)} ${n1(c.y + c.dy)})">${inner}</g></g>`;
  const BOOKS = ["книга", "книги", "книг"], PAGES = ["страница", "страницы", "страниц"], HEROES = ["герой", "героя", "героев"], TIES = ["связь", "связи", "связей"], EVENTS = ["событие", "события", "событий"], count = (n, w) => `${n.toLocaleString("ru")} ${plural(n, ...w)}`;
  const known = () => world.cities.filter(c => c.t), sum = f => known().reduce((n, c) => n + f(c), 0), leaves = c => Math.max(0, c.state === "done" ? c.page.total - c.t.lead - c.t.tail : c.page.page - c.t.lead); // страницы самой книги, без обложки и примечаний
  function paint() {
    const W = world;
    const swap = new Set(W.links.flatMap(l => [l.a, l.b]));
    const hub = c => { const col = data.lines[c.author]?.color || "#d3202c", [x, y] = c.hub, shut = c.state === "shut"; return `<g class="hub${shut ? " shut" : ""}" data-id="@${c.id}" tabindex="0" role="button" aria-label="${$t("Книга «{a}»", { a: esc(c.name.join(" ")) })}" transform="translate(${n1(x)} ${n1(y)})"><circle r="${HUB}" class="dot" style="stroke:${shut ? "#8a9299" : col}"/><circle r="100" fill="transparent"/><text class="yr" x="${HUB + 24}" y="-22">${c.year || ""}</text></g>`; };
    root.querySelector(".cam").innerHTML = `<g class="rails">${W.legs.map(l => l.ferry ? `<path class="boat" d="${l.d}"/>` : `<path class="bed" d="${l.d}"/><path class="rail" d="${l.d}" style="stroke:${l.line?.color || "#d3202c"}"/>`).join("")}</g>
      ${W.cities.map(c => c.t ? cityG(c, c.t.wires, "wiring") : "").join("")}
      ${W.cities.map(c => `<g data-book="${c.id}" class="cap ${c.state}"><text class="name" transform="translate(${n1(c.x + c.w / 2)} ${n1(c.y + HUB + 24)})">${c.name.map((t, i) => `<tspan x="0" dy="${i ? .98 : .86}em">${esc(t)}</tspan>`).join("")}</text><text class="soon" x="${n1(c.x + c.w / 2)}" y="${n1(c.y + c.head + (c.t ? -34 : 34))}">${c.t ? `${count(c.t.by.size, HEROES)} · ${count(c.t.twos.length, TIES)}${c.book.upto ? " · " + $t("карта до {n}%", { n: Math.floor(c.book.upto * 100) }) : ""}` : c.page ? $t("Героев пока нет") : $t("Ещё не начата")}</text></g>`).join("")}
      ${W.cities.map(c => c.t ? cityG(c, c.t.nodes, "stops") : "").join("")}${W.cities.map(hub).join("")}`;
    for (const k of swap) { const n = nodeOf(k); n?.classList.add("swap"); n?.insertAdjacentHTML("beforeend", '<g class="chg" transform="translate(33 -33)"><circle r="15"/><path d="M-6.500 -3H5M1.500 -6.800L5.500 -3L1.500 .8M6.500 4H-5M-1.500 .2L-5.500 4L-1.500 7.800"/></g>'); }
    for (const n of root.querySelectorAll(".stops .hang")) { const [b_, i] = n.parentNode.dataset.id.split("/"), c = cityBy(b_), h = c.t.tagOf(i); if (h) n.innerHTML = h; }
    for (const n of root.querySelectorAll(".stops .mn")) if (!n.querySelector(".hang")) n.dataset.name = n.querySelector(":scope>text").innerHTML;
  }
  const nodeOf = k => root.querySelector(`.stops [data-id="${CSS.escape(k)}"]`), cityBy = id => world.cities.find(c => c.id === id), hero = k => cityBy(k.split("/")[0])?.t?.who.get(k.split("/")[1]);
  const nameOf = k => k[0] === "@" ? `«${cityBy(k.slice(1)).name.join(" ")}»` : hero(k).short, townOf = k => cityBy(k[0] === "@" ? k.slice(1) : k.split("/")[0]);

  /* ---------- Вид: рисунок одинаковый на любом расстоянии, ничего не прячем и не утолщаем ---------- */
  function onView(v) {
    view = v; const W = innerWidth, H = innerHeight; for (const c of world.cities) { // книги за краем экрана не рисуем совсем: телефону легче
      const off = (c.x + c.w + 260) * v.k + v.x < 0 || (c.x - 260) * v.k + v.x > W || (c.y + c.h + 260) * v.k + v.y < 0 || (c.y - 260) * v.k + v.y > H; if (off !== c.off) { c.off = off; c.els ||= root.querySelectorAll(`.cam>[data-book="${c.id}"]`); for (const e of c.els) e.style.display = off ? "none" : ""; } }
  }
  function fill() { // портреты рисуем один раз, порциями, сначала тем, кто на экране, и больше не стираем
    const mine = world, r = root.querySelector(".board").getBoundingClientRect(), seen = k => { const [x, y] = mine.spot(k), X = x * view.k + view.x, Y = y * view.k + view.y; return X > -60 && Y > -60 && X < r.width + 60 && Y < r.height + 60; };
    const todo = mine.cities.flatMap(c => c.t ? [...c.t.by.keys()].map(i => `${c.id}/${i}`) : []).map(k => [k, seen(k)]).sort((a, b) => b[1] - a[1]).map(a => a[0]);
    (function next() { if (world !== mine || root.hidden || !map) return; const t0 = performance.now(); while (todo.length && performance.now() - t0 < 9) { const k = todo.shift(), g = nodeOf(k)?.querySelector(".fc"); if (g) g.innerHTML = cityBy(k.split("/")[0]).t.face(k.split("/")[1]); } if (todo.length) setTimeout(next, 0); })();
  }

  /* ---------- Выбранный герой: кто ему кто и на кого похож в других книгах ---------- */
  function light(k) {
    for (const e of root.querySelectorAll(".cam .off,.cam .hot,.cam .sel")) e.classList.remove("off", "hot", "sel"); for (const g of root.querySelectorAll(".threads")) g.innerHTML = "";
    for (const c of world.cities) if (c.t && c.lit) { relabel(c, null); c.lit = false; }
    if (!k || k[0] === "@") return; const [b, i] = k.split("/"), c = cityBy(b), t = c.t, near = new Set([i, ...t.mates(i)]); c.lit = true;
    const has = e => { const [p, id] = e.split(/:(.*)/s); if (id === undefined) return e.split(",").includes(i); return p === "b" ? id.split(",").includes(i) : t.blood.some(l => l.id === id && [l.id, l.a, l.b].includes(i)); };
    for (const n of root.querySelectorAll(`.stops[data-book="${b}"] .mn`)) { const x = n.dataset.id.split("/")[1]; n.classList.toggle("off", !near.has(x)); n.classList.toggle("sel", x === i); }
    for (const e of root.querySelectorAll(`[data-book="${b}"] [data-edge]`)) { const on = has(e.dataset.edge); e.classList.toggle("off", !on); e.classList.toggle("hot", on); }
    root.querySelector(`.wiring[data-book="${b}"] .threads`).innerHTML = t.mates(i).filter(m => t.thin(i, m)).map(m => { const A = t.by.get(i), B = t.by.get(m); return `<path class="bond ${t.tie(i, m).type} hot" d="${Math.abs(A.y - B.y) < 2 && Math.abs(A.x - B.x) < 100 ? `M${A.x} ${A.y}L${B.x} ${B.y}` : arc([A.x, A.y], [B.x, B.y])}"/>`; }).join("");
    relabel(c, i);
  }
  function relabel(c, hub) {
    for (const n of root.querySelectorAll(`.stops[data-book="${c.id}"] .mn`)) {
      const i = n.dataset.id.split("/")[1], own = c.t.tagOf(i, hub), g = n.querySelector(".hang"), w = hub && hub !== i && c.t.word(i, hub);
      if (own !== null) { g.innerHTML = own; continue; }
      const [a, b, type] = hub ? [wrap(c.t.who.get(i).short), w ? wrap(w.text, 15) : [], w?.type] : c.t.base(i), row = (l, cls, y) => l.map(t => `<tspan ${cls} dy="20"${y}>${esc(t)}</tspan>`).join("");
      if (g) g.innerHTML = `<text class="sign" y="50">${row(a, 'class="nm" x="0"', "")}${row(b, 'x="0"', ` style="fill:var(--${type})"`)}</text>`;
      else { const t = n.querySelector(":scope>text"), x = t.getAttribute("x") || 0; t.innerHTML = n.dataset.name + (w ? row(wrap(w.text, 15), `x="${x}"`, ` style="fill:var(--${w.type})"`) : ""); }
    }
  }

  /* ---------- Нижняя панель ---------- */
  const ICO = { swap: "M4 9H19M15 5L19 9L15 13M20 15H5M9 11L5 15L9 19", book: "M12 6.5C9.5 4.7 6.5 4.3 3 4.5V18.5C6.5 18.3 9.5 18.7 12 20.5C14.5 18.7 17.5 18.3 21 18.5V4.5C17.5 4.3 14.5 4.7 12 6.5ZM12 6.5V20.5" };
  const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg>`, act = (k, name, icon, main, extra = "") => `<button class="act${main ? " main" : ""}" data-m="${k}" ${extra}>${icon ? ico(icon) : ""}${name}</button>`, ava = k => `<span class="ava" style="background:${hero(k).tint}">${pic(k, cityBy(k.split("/")[0]).t)}</span>`, shutBtn = `<button class="x" data-m="close" aria-label="${$t("Закрыть")}">×</button>`;
  const panel = html => { root.querySelector("#mpanel").innerHTML = html; };
  const figure = (n, w) => `<span class="tot"><b>${n.toLocaleString("ru")}</b>${plural(n, ...w)}</span>`;
  function idle() {
    const done = known().filter(c => c.state === "done").length, on = known().length;
    panel(`${on ? `<button class="tots" data-m="sum" aria-haspopup="dialog">${figure(done || on, done ? BOOKS : ["книга начата", "книги начаты", "книг начато"])}${figure(sum(leaves), PAGES)}${figure(sum(c => c.t.by.size), HEROES)}${figure(sum(c => c.t.twos.length), TIES)}<span class="more">${$t("Подробнее")}</span></button>` : ""}<div class="purse" role="group" aria-label="${$t("Книги")}">${world.cities.map((c, i) => `<button data-city="${c.id}" class="${c.state}" style="--c:${data.lines[c.author]?.color || "#d3202c"}${world.cities[i + 1] && world.cities[i + 1].author !== c.author ? ";--n:none" : ""}"><i class="stop" style="--p:${c.state === "part" ? Math.round(c.t ? c.t.pos * 100 : 0) : 100}%"></i><span>${esc((c.t?.short || c.book.title).split(" ").slice(0, 3).join(" ").replace(/ .{1,2}$/, ""))}</span></button>`).join("")}</div>${on ? "" : `<p class="note">${$t("Открой книгу и впиши страницу: здесь начнёт расти её древо.")}</p>`}`);
  }
  function cityCard(c) {
    const t = c.t, used = t ? [...new Set(t.ties.map(t => t.type))] : [];
    panel(`<div class="mcard"><div><b>${esc(t?.short || c.book.title)}</b><p>${c.state === "shut" ? $t("Книга ещё не начата. Впиши страницу, и здесь начнёт расти её древо.") : c.state === "done" ? $t("Прочитана, древо открыто целиком.") : $t("Прочитано {a}%, древо растёт вместе со страницами.", { a: Math.round((t?.pos || 0) * 100) })}</p></div>${shutBtn}</div>${t?.by.size ? `<div class="tots">${figure(leaves(c), PAGES)}${figure(t.by.size, HEROES)}${figure(t.twos.length, TIES)}${figure(t.events, EVENTS)}</div>` : ""}${used.length ? `<div class="keys" data-book="${c.id}">${used.map(k => `<span><i style="background:var(--${k})"></i>${esc(t.kinds[k] || k)}</span>`).join("")}</div>` : ""}<div class="acts2">${act("book", c.state === "shut" ? $t("Начать книгу") : $t("Открыть книгу"), "book", 1, `data-v="${c.id}"`)}</div>`);
  }
  const degree = k => { const [b, i] = k.split("/"); return cityBy(b).t.twos.filter(t => t.a === i || t.b === i).length; };
  function summary() { // вся коллекция одним листом: только то, что читатель уже знает
    const c = $("card"), on = known(), all = on.flatMap(q => [...q.t.by.keys()].map(i => `${q.id}/${i}`)).sort((a, b) => degree(b) - degree(a)), sorts = new Map(), done = on.filter(q => q.state === "done");
    for (const q of on) for (const t of q.t.twos) { const w = q.t.kinds[t.type] || t.type, o = sorts.get(w) || { n: 0, css: t.type, book: q.id }; o.n++; sorts.set(w, o); }
    const kinds = [...sorts].sort((a, b) => b[1].n - a[1].n), most = kinds[0]?.[1].n || 1, years = done.map(q => q.year).filter(Boolean), span = Math.max(...years) - Math.min(...years);
    delete c.dataset.book; c.innerHTML = `<div class="in sums"><button class="x" aria-label="${$t("Закрыть")}">×</button><h2>${$t("Сколько я уже знаю")}</h2>
      <div class="big">${figure(done.length, ["книга прочитана", "книги прочитаны", "книг прочитано"])}${figure(sum(leaves), PAGES)}${figure(all.length, HEROES)}${figure(sum(q => q.t.twos.length), TIES)}${figure(sum(q => q.t.events), EVENTS)}${years.length > 1 && span ? figure(span, ["год между книгами", "года между книгами", "лет между книгами"]) : ""}</div>
      <h3>${$t("По книгам")}</h3><ul class="per">${on.map(q => { const l = all.filter(k => k.startsWith(q.id + "/")).slice(0, 3); return `<li><button data-goto="@${q.id}"><span class="trio">${l.map(ava).join("")}</span><span><b>${esc(q.t.short)}</b>${count(q.t.by.size, HEROES)}, ${count(q.t.twos.length, TIES)}, ${count(q.t.events, EVENTS)}${q.state === "done" ? "" : `<em style="--p:${Math.round(q.t.pos * 100)}%"></em>`}</span></button></li>`; }).join("")}</ul>
      ${all.length > 4 ? `<h3>${$t("У кого больше всего связей")}</h3><ol class="leaders">${all.slice(0, 5).map(k => `<li><button data-goto="${k}">${ava(k)}<span><b>${esc(hero(k).short)}</b>${esc(cityBy(k.split("/")[0]).t.short)}</span><i>${degree(k)}</i></button></li>`).join("")}</ol>` : ""}
      ${kinds.length ? `<h3>${$t("Какие это связи")}</h3><ul class="sorts">${kinds.map(([w, o]) => `<li data-book="${o.book}"><span>${esc(w)}</span><i style="width:${n1(o.n / most * 100)}%;background:var(--${o.css})"></i><b>${o.n}</b></li>`).join("")}</ul>` : ""}</div>`;
    if (!c.open) c.showModal(); c.scrollTop = 0;
  }
  $("card").addEventListener("click", e => { const b = e.target.closest("[data-goto]"); if (!b || root.hidden) return; e.stopPropagation(); $("card").close(); const k = b.dataset.goto; light(null); if (k[0] === "@") { const c = cityBy(k.slice(1)); sel = null; cityCard(c); flyTo(c); } else pick(k); });
  function heroCard(k) {
    const p = hero(k), c = cityBy(k.split("/")[0]), l = world.links.filter(l => l.a === k || l.b === k);
    panel(`<div class="mcard"><button data-m="card" aria-label="${$t("Карточка: {a}", { a: esc(p.name) })}">${ava(k)}</button><div><b>${esc(p.name)}</b><p>${esc(p.role)}</p><small>${esc(c.t.short)}, ${count(degree(k), TIES)}</small></div>${shutBtn}</div>
      ${l.length ? `<div class="jumps">${l.map(x => { const o = x.a === k ? x.b : x.a; return `<button data-m="hop" data-v="${o}"><b>${ico("swap")}${esc(x.name)}</b><span>${esc(hero(o).short)}, «${esc(cityBy(o.split("/")[0]).t.short)}». ${esc(x.text)}</span></button>`; }).join("")}</div>` : ""}
      <div class="acts2">${act("card", $t("Карточка героя"), "book", 1)}</div>`);
  }
  function pick(k) { sel = k; light(k); if (!k) return idle(); if (k[0] === "@") return cityCard(cityBy(k.slice(1))); heroCard(k); const [x, y] = world.spot(k); if (view.k < .5) map.look(x, y, .66, 520); else map.reveal(x, y, 110); }
  const flyTo = c => { map.box({ x: c.x - 30, y: c.y - HUB - 40, w: c.w + 60, h: c.h + HUB + 60 }); };

  /* ---------- Дочитанная книга: древо раскрывается сверху ---------- */
  function birth(c) {
    const g = [...root.querySelectorAll(`.wiring[data-book="${c.id}"],.stops[data-book="${c.id}"],.cap[data-book="${c.id}"]`)], n = c.t.by.size;
    hide(false, false, false); flyTo(c); panel(`<div class="mcard"><div><b>${$t("Открыто древо «{a}»", { a: esc(c.t.short) })}</b><p>${$t("{a} и {b}. Древо видно целиком.", { a: count(n, HEROES), b: count(c.t.twos.length, TIES) })}</p></div>${shutBtn}</div><div class="acts2">${act("close", $t("Посмотреть"), "", 1)}</div>`);
    if (calm.matches) return; const far = Math.hypot(c.w / 2 + 200, c.h + 200), t0 = performance.now(), svg = root.querySelector(".board"); let clip = svg.querySelector("#birth"); if (!clip) { svg.insertAdjacentHTML("afterbegin", '<clipPath id="birth" clipPathUnits="userSpaceOnUse"><circle/></clipPath>'); clip = svg.querySelector("#birth"); }
    const o = clip.firstChild; o.setAttribute("cx", c.hub[0]); o.setAttribute("cy", c.hub[1]); o.setAttribute("r", 0); g.forEach(e => e.setAttribute("clip-path", "url(#birth)"));
    const go = t => { const p = clamp((t - t0 - 350) / 1700, 0, 1); o.setAttribute("r", n1(far * (1 - (1 - p) ** 2))); if (p < 1 && !root.hidden) requestAnimationFrame(go); else g.forEach(e => e.removeAttribute("clip-path")); }; requestAnimationFrame(go);
  }

  /* ---------- Спрятать низ или вообще всё: остаётся одна карта ---------- */
  function dress() {
    root.classList.toggle("low", low || bare); root.classList.toggle("bare", bare);
    const f = root.querySelector("[data-m=fold]"), b = root.querySelector("[data-m=bare]"); f.setAttribute("aria-label", low ? $t("Показать низ") : $t("Спрятать низ")); b.setAttribute("aria-label", bare ? $t("Показать всё") : $t("Спрятать всё"));
  }
  const insets = () => { const top = root.querySelector(".enamel"); return { top: bare ? 14 : top.offsetTop + top.offsetHeight + 4, bottom: bare ? 14 : (flat.matches || low ? 10 : root.querySelector("#mpanel").offsetHeight) + 62 }; }; // 62: ряд кнопок, карту он не закрывает
  function hide(l, b, save = true) {
    if (l === low && b === bare) return; const btn = root.querySelector(".mbtn"), was = btn.getBoundingClientRect(), r = root.querySelector(".board").getBoundingClientRect(), i = insets(), w = world.bounds, at = (x, y) => [x * view.k + view.x, y * view.k + view.y], [x0, y0] = at(w.x, w.y), [x1, y1] = at(w.x + w.w, w.y + w.h);
    const full = map && x0 > -12 && x1 < r.width + 12 && y0 > i.top - 12 && y1 < r.height - i.bottom + 12; // карта была видна целиком: пусть займёт освободившееся место
    if (l !== low && save) keep({ low: l }); low = l; bare = b; dress(); const now = btn.getBoundingClientRect();
    if (!calm.matches) btn.animate([{ transform: `translate(${was.right - now.right}px,${was.bottom - now.bottom}px)` }, { transform: "none" }], { duration: 300, easing: "cubic-bezier(.3,.8,.4,1)" });
    if (full) map.whole();
  }
  let pull = null, pulled = 0; // низ можно смахнуть пальцем
  root.addEventListener("pointerdown", e => { const p = e.target.closest?.("#mpanel"); pull = p && e.isPrimary && !e.button && !flat.matches ? { p, id: e.pointerId, x: e.clientX, y: e.clientY, on: false } : null; });
  root.addEventListener("pointermove", e => {
    if (!pull || e.pointerId !== pull.id) return; const dx = e.clientX - pull.x, dy = e.clientY - pull.y;
    if (!pull.on) { if (Math.abs(dx) > 10 && Math.abs(dx) > dy) return void (pull = null); if (dy < 10) return; pull.on = true; pull.p.setPointerCapture(pull.id); pull.p.style.transition = "none"; }
    pull.p.style.transform = `translateY(${Math.max(0, dy)}px)`;
  });
  for (const t of ["pointerup", "pointercancel"]) root.addEventListener(t, e => { const q = pull; if (!q || e.pointerId !== q.id) return; pull = null; if (!q.on) return; pulled = performance.now(); q.p.getBoundingClientRect(); q.p.style.transition = q.p.style.transform = ""; if (t === "pointerup" && e.clientY - q.y > 50) hide(true, false); });
  root.addEventListener("click", e => { if (performance.now() - pulled < 120) { e.stopPropagation(); e.preventDefault(); } else if (e.target.id === "mpanel" && e.clientY < e.target.getBoundingClientRect().top + 22) hide(true, false); }, true);
  addEventListener("keydown", e => { if (e.key === "Escape" && bare && !root.hidden && !$("card").open) hide(low, false); });

  /* ---------- Экран ---------- */
  const tally = () => { $("mcount").textContent = known().length ? $t("Все мои книги и герои") : $t("Ни одна книга пока не начата"); };
  async function show(id) {
    if (!root.querySelector(".board")) root.innerHTML = `<div class="sea"><svg class="board" role="group" aria-label="${$t("Карта всех книг")}"><g class="cam"></g></svg></div><header class="enamel"><a href="#" class="back" aria-label="${$t("Полка")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>${$t("Полка")}</span></a><div><h1>${$t("Метро")}</h1><p id="mcount" role="status"></p></div></header><div class="mfoot"><div class="mbtn"><button data-m="plus" aria-label="${$t("Крупнее")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><button data-m="minus" aria-label="${$t("Мельче")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button><button data-m="fit" aria-label="${$t("Вся карта")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M9 9h6v6H9z"/></svg></button><button data-m="fold"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></button><button data-m="bare"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.500 12C5 7.800 8.200 5.700 12 5.700S19 7.800 21.500 12C19 16.200 15.800 18.300 12 18.300S5 16.200 2.500 12ZM12 9.200A2.800 2.800 0 1 0 12 14.800A2.800 2.800 0 1 0 12 9.200"/><path class="slash" d="M4.500 4L19.500 20"/></svg></button></div><div id="mpanel"></div></div>`;
    document.body.classList.add("locked"); const mine = card = {}; let cities; try { cities = await gather(); } catch (e) { console.error(e); $("mcount").textContent = $t("Карта не загрузилась. Проверь интернет и открой её ещё раз."); return; } if (card !== mine || root.hidden) return;
    if (!cities.length) { map?.destroy(); map = null; world = null; show.key = ""; root.querySelector(".cam").replaceChildren(); root.querySelector(".purse")?.replaceChildren(); $("mcount").textContent = $t("На полке пока нет ни одной карты"); return; } // читатель убрал все
    const box = root.querySelector(".board").getBoundingClientRect(), key = JSON.stringify([innerWidth > innerHeight, cities.map(c => [c.id, c.state, c.page?.page, c.page?.total, c.page?.done])]), same = key === show.key && view; show.key = key;
    world = arrange(cities, box.width, box.height - (flat.matches ? 130 : 300)); world.legs = tracks(world); network(world); sel = null; map?.destroy(); low = memo().low; dress(); paint(); idle(); tally();
    map = mount(root.querySelector(".board"), { bounds: () => world.bounds, inset: insets, view: same ? view : null, onTap, onView }); fill();
    const m = memo(), done = cities.filter(c => c.state === "done" && c.t), news = done.filter(c => !(m.open || []).includes(c.id)), want = cities.find(c => c.id === id); if (news.length) keep({ open: [...new Set([...(m.open || []), ...done.map(c => c.id)])] });
    if (want && news.includes(want)) return birth(want); if (want) { cityCard(want); return flyTo(want); } if (m.open && news.length) return setTimeout(() => !root.hidden && card === mine && birth(news.at(-1)), 700);
  }
  function leave() { card = null; bare = false; if (root.hidden || !map) return; map.destroy(); map = null; document.body.classList.remove("locked"); }
  let last = [0, 0]; root.addEventListener("pointerdown", e => { if (e.target.closest?.(".board")) { last = [e.clientX, e.clientY]; } }, true);
  function onTap(id, key) {
    if (id?.[0] === "@") { const c = cityBy(id.slice(1)); light(null); sel = null; cityCard(c); return flyTo(c); }
    const r = root.querySelector(".board").getBoundingClientRect(), x = (last[0] - r.left - view.x) / view.k, y = (last[1] - r.top - view.y) / view.k;
    if (view.k < .25 && !key) { const c = world.cities.find(c => x > c.x - 40 && x < c.x + c.w + 40 && y > c.y - HUB && y < c.y + c.h + 40); if (c) { light(null); sel = null; cityCard(c); return flyTo(c); } return pick(null); }
    if (!id) { let m = 40 / view.k; for (const c of world.cities) if (c.t) for (const [i, n] of c.t.by) { const d = Math.hypot(n.x + c.dx + c.x - x, n.y + c.dy + c.y - y); if (d < m) { m = d; id = `${c.id}/${i}`; } } }
    pick(id === sel ? null : id);
  }
  root.addEventListener("click", e => {
    const t = e.target.closest("[data-m],.purse [data-city]"); if (!t) return; const v = t.dataset.v, c = t.dataset.city && cityBy(t.dataset.city); if (c) { cityCard(c); return flyTo(c); }
    ({ plus: () => map.zoom(1.45), minus: () => map.zoom(1 / 1.45), fit: () => map.whole(), fold: () => hide(!low, false), bare: () => hide(low, !bare),
      close: () => pick(null), sum: () => summary(), book: () => { location.hash = v; }, card: () => { const [b, i] = sel.split("/"); visit(b, i); }, hop: () => pick(v) })[t.dataset.m]?.();
  });
  let turned = innerWidth > innerHeight; addEventListener("resize", () => { if (turned !== innerWidth > innerHeight) { turned = !turned; if (!root.hidden) show(); } });
  return root.metro = { HASH, show, leave, pick, get world() { return world; }, get view() { return view; } }; // на root: чтобы проверки видели карту изнутри
}
