// Карта-метро: схемы «кто кому кто» всех книг на одной карте. Книга это остров-город, герой это станция, связь это линия.
// Прочитанная книга открыта целиком, начатая до страницы читателя, не начатая стоит в тумане. Всё о героях берётся из книги на странице читателя (city в app.js).
// Поезд едет только по связям из книг, а между книгами по линии писателя или по пересадкам из sources/metro/source.py.
import { mount } from "./map.js";
import { backdrop } from "./scenes.js";
import { ISLES, fog } from "./isles.js";

const calm = matchMedia("(prefers-reduced-motion:reduce)"), n1 = v => +v.toFixed(1), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), key2 = (a, b) => [a, b].sort().join();
const wrap = (t, n = 13) => { const out = []; for (const w of String(t).split(" ")) out.length && (out.at(-1) + " " + w).length < n ? out.push(out.pop() + " " + w) : out.push(w); return out; };
const flat = matchMedia("(max-height:500px) and (min-width:600px)"); // телефон лёжа: панель сбоку
const HUB = 92, GAP = 150, ROW = 230, LINE = 98; // вокзал, расстояния между островами, высота строки названия

/* ---------- Линии: чертёж в точки и обратно ---------- */
export function trace(d) { // путь из M L H V Q C в точки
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
  let data = null, world = null, map = null, trip = null, sel = null, from = null, lod = "", view = null, seenOf = "", fillAt = 0, card = null, faces = new Map();
  const memo = () => ({ been: {}, trips: 0, open: null, voice: false, ...store.get("metro") }), keep = o => store.set("metro", { ...memo(), ...o });
  const been = k => { const [b, i] = k.split("/"); return (memo().been[b] || "").split(" ").includes(i); };
  const ride_ = ks => { const m = { ...memo().been }; for (const k of ks) { const [b, i] = k.split("/"); const l = (m[b] || "").split(" ").filter(Boolean); if (!l.includes(i)) m[b] = [...l, i].join(" "); } return m; };

  /* ---------- Город: схема книги, а под ней те, кто в семейное древо не вошёл ---------- */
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
      const solid = [...by].map(([k, m]) => { const w = m.out ? says(k).slice(0, 2).flat() : (wires.match(/class="band"/) ? C.who.get(k).short.split(" ").slice(0, 3) : wrap(C.who.get(k).short)); return { ...m, h: w.length * 20 + 6, lx: m.x - m.wed * -16, lw: Math.max(...w.map(t => t.length)) * 5.2 }; });
      const road = pathfinder({ x: bounds.x - 20, y: bounds.y - 10, w: bounds.w + 40, h: bounds.h + 20 }, solid, [...edge.values()].map(trace));
      for (const [k, t] of via) { const pts = road.go(by.get(k), by.get(t)); road.lay(pts); const d = round(pts, 16), type = tie(k, t).type; edge.set(key2(k, t), d); lines.push(`<path class="under" d="${d}"/><path class="bond ${type}" data-edge="${key2(k, t)}" d="${d}"/>`); }
      nodes += out.map(k => { const m = by.get(k), p = C.who.get(k), [a, b_, type] = says(k); return `<g class="mn out" tabindex="0" role="button" data-id="${id}/${k}" aria-label="${esc(p.name)}" transform="translate(${n1(m.x)} ${n1(m.y)})"><circle class="hit" r="50"/><circle class="disc" r="38" fill="${p.tint}"/><g clip-path="url(#md-${id})"><g class="fc" transform="translate(-43.5 -48) scale(.435)"></g></g><circle class="ring" r="46"/><g class="hang"><text class="sign" y="50">${a.map(t => `<tspan class="nm" x="0" dy="20">${esc(t)}</tspan>`).join("")}${b_.map(t => `<tspan x="0" dy="20" style="fill:var(--${type})">${esc(t)}</tspan>`).join("")}</text></g></g>`; }).join("");
      if (!wires.includes("<clipPath")) wires = `<clipPath id="md-${id}"><circle r="38"/></clipPath>${wires}`;
      wires = wires.includes('<g class="threads">') ? wires.replace('<g class="threads">', `${lines.join("")}<g class="threads">`) : wires + lines.join("");
    }
    if (!wires.includes('class="threads"')) wires += '<g class="threads"></g>';
    // линия между двумя героями: нарисованная, а если её нет, дугой
    const way = (x, y) => { const A = by.get(x), B = by.get(y); let d = edge.get(key2(x, y)) || edge.get("b:" + key2(x, y)), thin = false; const kid = [[x, y], [y, x]].find(([p, c]) => C.blood?.some(l => l.id === c && (l.a === p || l.b === p))); if (!d && kid) d = edge.get("f:" + kid[1]); if (!d) { d = Math.abs(A.y - B.y) < 2 && Math.abs(A.x - B.x) < 100 ? `M${A.x} ${A.y}L${B.x} ${B.y}` : arc([A.x, A.y], [B.x, B.y]); thin = true; } let p = trace(d); if (Math.hypot(p[0][0] - A.x, p[0][1] - A.y) > Math.hypot(p.at(-1)[0] - A.x, p.at(-1)[1] - A.y)) p = p.reverse(); return { pts: [[A.x, A.y], ...p, [B.x, B.y]], thin }; };
    const deg = k => C.ties.filter(t => t.a === k || t.b === k).length, core = [...by.keys()].sort((p, q) => deg(q) - deg(p))[0];
    return { ...C, id, by, wires, nodes, bounds, tie, word, way, core, tie2: (x, y) => tie(x, y), mates: k => C.ties.filter(t => (t.a === k || t.b === k) && by.has(t.a) && by.has(t.b)).map(t => t.a === k ? t.b : t.a), tagOf: (k, hub) => C.tag && !by.get(k).out && !by.get(hub)?.out ? C.tag(k, hub || null) : null, base: says };
  }

  /* ---------- Мир: острова по порядку лет, ряды змейкой, ширина подбирается под экран ---------- */
  const titled = s => { const w = s.split(" "); if (w.length < 2 || s.length < 9) return [s]; let best = [s], m = 1e9; for (let i = 1; i < w.length; i++) { const l = [w.slice(0, i).join(" "), w.slice(i).join(" ")], v = Math.max(...l.map(t => t.length)); if (v < m) { m = v; best = l; } } return best; };
  async function gather() {
    data ||= await load("books/metro.json"); const list = shelf(), order = [...new Set(list.map(b => b.author))];
    const cities = await Promise.all(list.map(async b => {
      const s = store.get(b.id), C = s ? city(await open(b.id)) : null, t = C && town(b, C), isle = ISLES[b.isle] || ISLES.plain, year = data.years[b.id] || 0, name = titled(t?.short || b.title), wide = Math.max(...name.map(x => x.length)) * 47 + 150, lines = name.length;
      const base = { id: b.id, book: b, author: b.author, year, name, state: !s ? "shut" : s.done ? "done" : "part", page: s, head: HUB + 24 + lines * LINE + 46 };
      if (!t?.by.size) return { ...base, t: null, w: Math.max(480, wide), h: base.head + (s ? 170 : 90), pad: [0, 0, 0, 0], isle: null };
      const [, r, d, l] = isle.pad, w = Math.max(wide, t.bounds.w) + l + r, h = base.head + t.bounds.h + d; return { ...base, t, isle, w, h, dx: l + (w - l - r - t.bounds.w) / 2 - t.bounds.x, dy: base.head - t.bounds.y };
    }));
    return cities.sort((a, b) => order.indexOf(a.author) - order.indexOf(b.author) || a.year - b.year);
  }
  function arrange(cities, vw, vh) {
    const groups = Object.values(Object.groupBy ? Object.groupBy(cities, c => c.author) : cities.reduce((m, c) => ((m[c.author] ||= []).push(c), m), {}));
    const plan = max => { // разложить по рядам не шире max
      const rows = []; for (const g of groups) { let row = null; for (const c of g) { if (row && row.w + GAP + c.w <= max) { row.l.push(c); row.w += GAP + c.w; } else rows.push(row = { l: [c], w: c.w }); } }
      const w = Math.max(...rows.map(r => r.w)); let y = 0; const spots = [];
      rows.forEach((r, i) => { const l = i % 2 ? [...r.l].reverse() : r.l, spare = w - r.w, gap = l.length > 1 ? GAP + Math.min(spare / (l.length - 1), 260) : 0, used = r.w - GAP * (l.length - 1) + gap * (l.length - 1); let x = (w - used) / 2 + (l.length === 1 && rows.length > 1 ? spare * (i % 2 ? .22 : -.22) : 0), low = 0; l.forEach((c, k) => { const s = l.length > 1 && k % 2 ? 84 : 0; spots.push([c, x, y + s, i]); x += c.w + gap; low = Math.max(low, s + c.h); }); y += low + ROW + (rows[i + 1] && rows[i + 1].l[0].author !== r.l[0].author ? 90 : 0); });
      return { spots, rows, w, h: y - ROW };
    };
    const sums = new Set(); for (let i = 0; i < cities.length; i++) { let s = 0; for (let k = i; k < cities.length; k++) { s += cities[k].w + (k > i ? GAP : 0); sums.add(s); } }
    const best = [...sums].filter(s => s >= Math.max(...cities.map(c => c.w))).map(plan).sort((a, b) => Math.min(vw / (b.w + 420), vh / (b.h + 420)) - Math.min(vw / (a.w + 420), vh / (a.h + 420)))[0];
    for (const [c, x, y, r] of best.spots) Object.assign(c, { x, y, row: r, hub: [x + c.w / 2, y] });
    const x0 = -210, y0 = -210; return { cities, rows: best.rows, bounds: { x: x0, y: y0, w: best.w + 420, h: best.h + 420 }, wide: best.w };
  }
  function tracks(W) { // линия писателя от вокзала к вокзалу, между писателями паром
    const legs = [];
    W.cities.forEach((c, i) => {
      const n = W.cities[i + 1]; if (!n) return; const [ax, ay] = c.hub, [bx, by] = n.hub, ferry = c.author !== n.author, s = Math.sign(bx - ax) || 1; let pts;
      if (c.row === n.row) { const m = s > 0 ? (c.x + c.w + n.x) / 2 : (c.x + n.x + n.w) / 2, h = Math.abs(by - ay) / 2 * s; pts = [[ax, ay], [m - h, ay], [m + h, by], [bx, by]]; }
      else { const right = c.row % 2 === 0, l = W.cities.filter(q => q.row === c.row || q.row === n.row), x = right ? Math.max(...l.map(q => q.x + q.w)) + 96 : Math.min(...l.map(q => q.x)) - 96; pts = [[ax, ay], [x, ay], [x, by], [bx, by]]; }
      legs.push({ a: c, b: n, ferry, pts, d: round(pts, 70), line: data.lines[c.author] });
    });
    return legs;
  }

  /* ---------- Дороги: по чему можно ехать ---------- */
  function network(W) {
    const net = new Map(), add = (a, b, o) => { for (const [x, y] of [[a, b], [b, a]]) { if (!net.has(x)) net.set(x, []); net.get(x).push({ to: y, ...o }); } }, spot = k => { const [b, i] = k.split("/"), c = W.cities.find(c => c.id === b), n = c?.t?.by.get(i); return n && [n.x + c.dx + c.x, n.y + c.dy + c.y]; };
    W.spot = k => k[0] === "@" ? W.cities.find(c => c.id === k.slice(1)).hub : spot(k);
    for (const c of W.cities) if (c.t) { for (const t of c.t.ties) if (c.t.by.has(t.a) && c.t.by.has(t.b)) add(`${c.id}/${t.a}`, `${c.id}/${t.b}`, { kind: "tie", c, t, w: c.t.way(t.a, t.b).thin ? 1.7 : 1 }); add("@" + c.id, `${c.id}/${c.t.core}`, { kind: "hub", c, w: 1.2 }); }
    W.links = data.links.filter(l => [[l.a, l.ga], [l.b, l.gb]].every(([k, at]) => { const c = W.cities.find(c => c.id === k.split("/")[0]); return c?.t && at <= c.t.pos && c.t.by.has(k.split("/")[1]); }));
    for (const l of W.links) add(l.a, l.b, { kind: "link", l, w: 1.1 });
    for (const l of W.legs) add("@" + l.a.id, "@" + l.b.id, { kind: l.ferry ? "ferry" : "line", leg: l, w: 1 });
    W.net = net;
  }
  function route(a, b) { // кратчайшая дорога
    const best = new Map([[a, 0]]), prev = new Map(), todo = new Set([a]);
    while (todo.size) { let k = null; for (const x of todo) if (k === null || best.get(x) < best.get(k)) k = x; if (k === b) break; todo.delete(k); for (const e of world.net.get(k) || []) { const w = best.get(k) + e.w; if (w < (best.get(e.to) ?? 1e9) - 1e-9) { best.set(e.to, w); prev.set(e.to, [k, e]); todo.add(e.to); } } }
    if (!prev.has(b)) return null; const out = []; for (let k = b; k !== a;) { const [p, e] = prev.get(k); out.unshift({ from: p, ...e }); k = p; } return out;
  }

  /* ---------- Рисунок ---------- */
  const cityG = (c, inner, cls = "") => `<g data-book="${c.id}" class="${cls}"><g class="map" transform="translate(${n1(c.x + c.dx)} ${n1(c.y + c.dy)})">${inner}</g></g>`;
  const rose = (x, y) => `<g class="rose" transform="translate(${x} ${y})"><circle r="104"/><path d="M0 -128L20 -20L128 0L20 20L0 128L-20 20L-128 0L-20 -20Z"/><path class="n" d="M0 -128L20 -20L0 0L-20 -20Z"/><text y="-146">С</text></g>`;
  const coin = (b, c) => `<svg viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="38" r="33" fill="#0003"/><circle cx="36" cy="36" r="33" fill="${c.state === "done" ? "#e0a526" : c.state === "part" ? "#c9d3d8" : "#8aa3a8"}"/>${c.state === "part" ? `<circle cx="36" cy="36" r="30.500" fill="none" stroke="#e0a526" stroke-width="5" pathLength="100" stroke-dasharray="${Math.max(2, Math.round(c.t ? c.t.pos * 100 : 0))} 100" transform="rotate(-90 36 36)"/>` : `<circle cx="36" cy="36" r="30" fill="none" stroke="${c.state === "done" ? "#fff0bd" : "#b9cacd"}" stroke-width="2.500" stroke-dasharray="0 5.24" stroke-linecap="round"/>`}<svg x="10" y="10" width="52" height="52" viewBox="0 0 52 52"><clipPath id="cn-${b.id}"><circle cx="26" cy="26" r="25"/></clipPath><g clip-path="url(#cn-${b.id})">${c.state === "shut" ? '<rect width="52" height="52" fill="#6d888d"/><path d="M17 25V20a9 9 0 0 1 18 0v5M13.500 25h25v16h-25Z" fill="none" stroke="#e3eced" stroke-width="3.400" stroke-linejoin="round"/>' : backdrop(b.cover, "", b.fit || "YMax").replace("<svg ", '<svg width="52" height="52" ')}</g></svg></svg>`;
  const total = () => world.cities.reduce((n, c) => n + (c.t?.by.size || 0), 0), passed = () => world.cities.reduce((n, c) => n + (c.t ? [...c.t.by.keys()].filter(i => been(`${c.id}/${i}`)).length : 0), 0);
  const starred = c => c.state === "done" && c.t && [...c.t.by.keys()].every(i => been(`${c.id}/${i}`));
  function paint() {
    const W = world, b = W.bounds, step = 400, grid = []; for (let x = Math.floor(b.x / step - 3) * step; x < b.x + b.w + 3 * step; x += step) grid.push(`M${x} ${b.y - 1400}V${b.y + b.h + 1400}`); for (let y = Math.floor(b.y / step - 3) * step; y < b.y + b.h + 3 * step; y += step) grid.push(`M${b.x - 1400} ${y}H${b.x + b.w + 1400}`);
    const link = l => bow(W.spot(l.a), W.spot(l.b), .1), swap = new Set(W.links.flatMap(l => [l.a, l.b]));
    // роза ветров там, где в море свободно
    const free = []; for (let y = b.y + 170; y < b.y + b.h - 150; y += 60) for (let x = b.x + 170; x < b.x + b.w - 150; x += 60) if (W.cities.every(c => x < c.x - 200 || x > c.x + c.w + 200 || y < c.y - 270 || y > c.y + c.h + 200) && W.legs.every(l => { const p = trace(l.d); return p.every((q, i) => !i || Math.abs((q[0] + p[i - 1][0]) / 2 - x) > Math.abs(q[0] - p[i - 1][0]) / 2 + 170 || Math.abs((q[1] + p[i - 1][1]) / 2 - y) > Math.abs(q[1] - p[i - 1][1]) / 2 + 170); })) free.push([x, y]);
    const hub = c => { const col = data.lines[c.author]?.color || "#d3202c", [x, y] = c.hub, shut = c.state === "shut"; return `<g class="hub${shut ? " shut" : ""}" data-id="@${c.id}" tabindex="0" role="button" aria-label="Вокзал «${esc(c.name.join(" "))}»" transform="translate(${n1(x)} ${n1(y)})"><circle r="${HUB}" fill="#fff"/><circle r="${HUB - 9}" fill="none" stroke="${shut ? "#8aa3a8" : col}" stroke-width="16"/><clipPath id="hb-${c.id}"><circle r="${HUB - 18}"/></clipPath><g clip-path="url(#hb-${c.id})">${shut ? `<circle r="${HUB}" fill="#7d979b"/><path d="M-26 -4V-20a26 26 0 0 1 52 0V-4M-38 -4H38V40H-38Z" fill="none" stroke="#eef4f4" stroke-width="9" stroke-linejoin="round"/>` : backdrop(c.book.cover, "", c.book.fit || "YMax").replace("<svg ", `<svg x="-76" y="-76" width="152" height="152" `)}</g><text class="yr" x="${HUB + 20}" y="-26">${c.year}</text></g>`; };
    root.querySelector(".cam").innerHTML = `<path class="grid" d="${grid.join("")}"/>${free.length ? rose(...free[Math.floor(free.length / 2)]) : ""}
      <g class="ferry">${W.links.map(l => `<path d="${link(l)}"/>`).join("")}</g>
      ${W.cities.map(c => `<g data-book="${c.id}" class="land ${c.state}" data-city="${c.id}"><g class="map" transform="translate(${n1(c.x)} ${n1(c.y)})">${c.isle ? c.isle.draw(c.w, c.h) : fog(c.w, c.h)}</g></g>`).join("")}
      <g class="rails">${W.legs.map(l => l.ferry ? `<path class="boat" d="${l.d}"/>` : `<path class="bed" d="${l.d}"/><path class="rail" d="${l.d}" style="stroke:${l.line?.color || "#d3202c"}"/>`).join("")}</g>
      ${W.cities.map(c => c.t ? cityG(c, c.t.wires, "wiring") : "").join("")}<g class="way"></g><g class="over"></g><g class="train"></g>
      ${W.cities.map(c => `<g data-book="${c.id}" class="cap ${c.state}"><text class="name" transform="translate(${n1(c.x + c.w / 2)} ${n1(c.y + HUB + 24)})">${c.name.map((t, i) => `<tspan x="0" dy="${i ? .98 : .86}em">${esc(t)}</tspan>`).join("")}</text>${c.t ? "" : `<text class="soon" x="${n1(c.x + c.w / 2)}" y="${n1(c.y + c.head + 34)}">${c.page ? "Станций пока нет" : "Пока в тумане"}</text>`}</g>`).join("")}
      ${W.cities.map(c => c.t ? cityG(c, c.t.nodes, "stops") : "").join("")}${W.cities.map(hub).join("")}`;
    for (const k of swap) { const n = nodeOf(k); n?.classList.add("swap"); n?.insertAdjacentHTML("beforeend", '<g class="chg" transform="translate(33 -33)"><circle r="15"/><path d="M-6.500 -3H5M1.500 -6.800L5.500 -3L1.500 .8M6.500 4H-5M-1.500 .2L-5.500 4L-1.500 7.800"/></g>'); }
    for (const n of root.querySelectorAll(".stops .hang")) { const [b_, i] = n.parentNode.dataset.id.split("/"), c = cityBy(b_), h = c.t.tagOf(i); if (h) n.innerHTML = h; }
    for (const n of root.querySelectorAll(".stops .mn")) if (!n.querySelector(".hang")) n.dataset.name = n.querySelector("text").innerHTML;
    faces = new Map(); lod = ""; seenOf = "";
  }
  const nodeOf = k => root.querySelector(`.stops [data-id="${CSS.escape(k)}"]`), cityBy = id => world.cities.find(c => c.id === id), hero = k => cityBy(k.split("/")[0])?.t?.who.get(k.split("/")[1]);
  const nameOf = k => k[0] === "@" ? `Вокзал «${cityBy(k.slice(1)).name.join(" ")}»` : hero(k).short, townOf = k => cityBy(k[0] === "@" ? k.slice(1) : k.split("/")[0]);

  /* ---------- Вид: издали кружки и толстые линии, ближе портреты, вплотную имена ---------- */
  function onView(v) {
    view = v; const now = v.k < .25 ? "far" : v.k < .43 ? "mid" : "near", q = Math.round(Math.log(v.k) / Math.log(1.14)), svg = root.querySelector(".board");
    if (now !== lod) { svg.classList.remove("far", "mid", "near"); svg.classList.add(lod = now); }
    if (q !== svg.q) { svg.q = q; const k = 1.14 ** q; svg.style.setProperty("--lw", n1(clamp(2.7 / k, 3.4, 34))); svg.style.setProperty("--ts", n1(clamp(17 / k, 62, 98))); svg.style.setProperty("--fs", 16.5); }
    const W = innerWidth, H = innerHeight; for (const c of world.cities) { // города за краем экрана не рисуем совсем: телефону легче
      const off = (c.x + c.w + 260) * v.k + v.x < 0 || (c.x - 260) * v.k + v.x > W || (c.y + c.h + 260) * v.k + v.y < 0 || (c.y - 260) * v.k + v.y > H; if (off !== c.off) { c.off = off; c.els ||= root.querySelectorAll(`.cam>[data-book="${c.id}"]`); for (const e of c.els) e.style.display = off ? "none" : ""; } }
    if (performance.now() - fillAt > 130) fill(); else { clearTimeout(fill.t); fill.t = setTimeout(fill, 150); }
  }
  function fill() { // портреты рисуем только тем, кто на экране
    fillAt = performance.now(); if (!world || root.hidden || !view) return; const r = root.querySelector(".board").getBoundingClientRect(), pad = 60, show = new Set();
    if (lod !== "far") for (const c of world.cities) if (c.t) for (const [i, n] of c.t.by) { const x = (n.x + c.dx + c.x) * view.k + view.x, y = (n.y + c.dy + c.y) * view.k + view.y; if (x > -pad && y > -pad && x < r.width + pad && y < r.height + pad) show.add(`${c.id}/${i}`); }
    let n = 0; for (const k of show) if (!faces.has(k)) { if (n++ > 6) { clearTimeout(fill.t); fill.t = setTimeout(fill, 24); break; } const g = nodeOf(k)?.querySelector(".fc"); if (g) { g.innerHTML = cityBy(k.split("/")[0]).t.face(k.split("/")[1]); faces.set(k, g); } }
    if (faces.size > 90) for (const [k, g] of faces) if (!show.has(k)) { g.innerHTML = ""; faces.delete(k); }
  }

  /* ---------- Выбранная станция: кто ему кто и куда пересесть ---------- */
  function light(k) {
    for (const e of root.querySelectorAll(".cam .off,.cam .hot,.cam .sel")) e.classList.remove("off", "hot", "sel"); for (const g of root.querySelectorAll(".threads")) g.innerHTML = ""; root.querySelector(".over").innerHTML = "";
    for (const c of world.cities) if (c.t && c.lit) { relabel(c, null); c.lit = false; }
    if (!k || k[0] === "@") return; const [b, i] = k.split("/"), c = cityBy(b), t = c.t, near = new Set([i, ...t.mates(i)]); c.lit = true;
    const has = e => { const [p, id] = e.split(/:(.*)/s); if (id === undefined) return e.split(",").includes(i); return p === "b" ? id.split(",").includes(i) : t.blood.some(l => l.id === id && [l.id, l.a, l.b].includes(i)); };
    for (const n of root.querySelectorAll(`.stops[data-book="${b}"] .mn`)) { const x = n.dataset.id.split("/")[1]; n.classList.toggle("off", !near.has(x)); n.classList.toggle("sel", x === i); }
    for (const e of root.querySelectorAll(`[data-book="${b}"] [data-edge]`)) { const on = has(e.dataset.edge); e.classList.toggle("off", !on); e.classList.toggle("hot", on); }
    root.querySelector(`.wiring[data-book="${b}"] .threads`).innerHTML = t.mates(i).filter(m => t.way(i, m).thin).map(m => { const A = t.by.get(i), B = t.by.get(m); return `<path class="bond ${t.tie(i, m).type} hot" d="${Math.abs(A.y - B.y) < 2 && Math.abs(A.x - B.x) < 100 ? `M${A.x} ${A.y}L${B.x} ${B.y}` : arc([A.x, A.y], [B.x, B.y])}"/>`; }).join("");
    relabel(c, i); root.querySelector(".over").innerHTML = world.links.filter(l => l.a === k || l.b === k).map(l => `<path class="jump" d="${bow(world.spot(l.a), world.spot(l.b), .1)}"/>`).join("");
  }
  function relabel(c, hub) {
    for (const n of root.querySelectorAll(`.stops[data-book="${c.id}"] .mn`)) {
      const i = n.dataset.id.split("/")[1], own = c.t.tagOf(i, hub), g = n.querySelector(".hang"), w = hub && hub !== i && c.t.word(i, hub);
      if (own !== null) { g.innerHTML = own; continue; }
      const [a, b, type] = hub ? [wrap(c.t.who.get(i).short), w ? wrap(w.text, 15) : [], w?.type] : c.t.base(i), row = (l, cls, y) => l.map(t => `<tspan ${cls} dy="20"${y}>${esc(t)}</tspan>`).join("");
      if (g) g.innerHTML = `<text class="sign" y="50">${row(a, 'class="nm" x="0"', "")}${row(b, 'x="0"', ` style="fill:var(--${type})"`)}</text>`;
      else { const t = n.querySelector("text"), x = t.getAttribute("x") || 0; t.innerHTML = n.dataset.name + (w ? row(wrap(w.text, 15), `x="${x}"`, ` style="fill:var(--${w.type})"`) : ""); }
    }
  }

  /* ---------- Нижняя панель ---------- */
  const ICO = { go: "M5 12h13M12.500 5.500L19 12l-6.500 6.500", dice: "M5 5h14v14H5ZM9 9v.01M15 15v.01M12 12v.01M15 9v.01M9 15v.01", back: "M19 12H6M11.500 5.500L5 12l6.500 6.500", swap: "M4 9H19M15 5L19 9L15 13M20 15H5M9 11L5 15L9 19", book: "M12 6.5C9.5 4.7 6.5 4.3 3 4.5V18.5C6.5 18.3 9.5 18.7 12 20.5C14.5 18.7 17.5 18.3 21 18.5V4.5C17.5 4.3 14.5 4.7 12 6.5ZM12 6.5V20.5", skip: "M5 5.500l8 6.500l-8 6.500ZM14 5.500V18.500M18.500 5.500V18.500", off: "M6 6l12 12M18 6L6 18" };
  const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg>`, act = (k, name, icon, main, extra = "") => `<button class="act${main ? " main" : ""}" data-m="${k}" ${extra}>${icon ? ico(icon) : ""}${name}</button>`, ava = k => `<span class="ava" style="background:${hero(k).tint}">${pic(k, cityBy(k.split("/")[0]).t)}</span>`, shutBtn = '<button class="x" data-m="close" aria-label="Закрыть">×</button>';
  const panel = html => { root.querySelector("#mpanel").innerHTML = html; };
  function idle() {
    const m = memo(), on = world.cities.filter(c => c.t).length;
    panel(`<div class="purse" role="group" aria-label="Города">${world.cities.map(c => `<button data-city="${c.id}" class="${c.state}">${coin(c.book, c)}${starred(c) ? '<i class="star" aria-label="Объезжен весь">★</i>' : ""}<span>${esc((c.t?.short || c.book.title).split(" ").slice(0, 3).join(" ").replace(/ .{1,2}$/, ""))}</span></button>`).join("")}</div>${on ? `<div class="acts2">${act("plan", "Маршрут", "swap")}${act("lucky", m.trips ? "Ещё прокатиться" : "Поехали!", "go", 1)}</div>` : '<p class="note">Открой книгу и впиши страницу: на карте появятся первые станции.</p>'}`);
  }
  function cityCard(c) {
    const n = c.t?.by.size || 0, got = c.t ? [...c.t.by.keys()].filter(i => been(`${c.id}/${i}`)).length : 0, used = c.t ? [...new Set(c.t.ties.map(t => t.type))] : [];
    panel(`<div class="mcard">${coin(c.book, c)}<div><b>${esc(c.t?.short || c.book.title)}</b><p>${c.state === "shut" ? "Город ещё в тумане. Начни книгу, и здесь появятся первые станции." : `${c.state === "done" ? "Книга прочитана, открыт весь город." : "Линия строится: новые станции открываются вместе со страницами."} ${n ? `Станций ${n}, пройдено ${got}.` : ""}`}</p></div>${shutBtn}</div>${used.length ? `<div class="keys" data-book="${c.id}">${used.map(k => `<span><i style="background:var(--${k})"></i>${esc(c.t.kinds[k] || k)}</span>`).join("")}</div>` : ""}<div class="acts2">${act("book", c.state === "shut" ? "Начать книгу" : "Открыть книгу", "book", !n, `data-v="${c.id}"`)}${n > 1 ? act("tour", "Прокатиться", "go", 1, `data-v="${c.id}"`) : ""}</div>`);
  }
  function heroCard(k) {
    const p = hero(k), c = cityBy(k.split("/")[0]), l = world.links.filter(l => l.a === k || l.b === k);
    panel(`<div class="mcard"><button data-m="card" aria-label="Карточка: ${esc(p.name)}">${ava(k)}</button><div><b>${esc(p.name)}</b><p>${esc(p.role)}</p><small>${esc(c.t.short)}</small></div>${shutBtn}</div>
      ${l.length ? `<div class="jumps">${l.map(x => { const o = x.a === k ? x.b : x.a; return `<button data-m="hop" data-v="${o}"><b>${ico("swap")}${esc(x.name)}</b><span>${esc(hero(o).short)}, «${esc(cityBy(o.split("/")[0]).t.short)}». ${esc(x.text)}</span></button>`; }).join("")}</div>` : ""}
      <div class="acts2">${act("card", "Карточка", "book")}${from && from !== k ? act("arrive", "Приехать сюда", "go", 1) : act("depart", from === k ? "Теперь нажми, куда" : "Поехать отсюда", from === k ? "" : "go", 1)}</div>`);
  }
  function pick(k) { sel = k; light(k); if (!k) { from = null; return idle(); } if (k[0] === "@") return cityCard(cityBy(k.slice(1))); heroCard(k); const [x, y] = world.spot(k); if (view.k < .5) map.look(x, y, .66, 520); else map.reveal(x, y, 110); }
  const flyTo = c => { map.box({ x: c.x - 30, y: c.y - HUB - 40, w: c.w + 60, h: c.h + HUB + 60 }); };

  /* ---------- Поездка ---------- */
  const say = t => { if (!memo().voice || !("speechSynthesis" in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = "ru-RU"; u.rate = 1.02; const v = speechSynthesis.getVoices().find(v => v.lang.startsWith("ru")); if (v) u.voice = v; speechSynthesis.speak(u); };
  let audio = null; const chime = () => { if (!memo().voice) return; try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume?.(); [[659, 0], [523, .26]].forEach(([f, d]) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + d; o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .7); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .75); }); } catch { /* без звоночка */ } };
  const up = s => s[0].toUpperCase() + s.slice(1);
  function describe(e) { // что написать на табло
    if (e.kind === "tie") return { line: `Линия «${e.c.t.kinds[e.t.type]}»`, k: e.t.type, scope: e.c.id, why: up(e.t.text) };
    if (e.kind === "link") return { line: `Пересадка «${e.l.name}»`, col: "#e79a00", why: e.l.text, ask: `Переход в город «${townOf(e.to).name.join(" ")}»` };
    if (e.kind === "hub") return { line: e.to[0] === "@" ? "Выход к вокзалу" : "Вход в город", col: "#5b7780", why: e.to[0] === "@" ? "Дальше между книгами" : `Город «${e.c.name.join(" ")}»` };
    if (e.kind === "ferry") return { line: "Паром", col: "#1f8fa6", why: "Другой писатель, а книги стоят на одной полке" };
    const to = cityBy(e.to.slice(1)); return { line: e.leg.line?.name || "Линия писателя", col: e.leg.line?.color, why: to.state === "shut" ? "Город в тумане, проезжаем без остановки" : `Книга ${to.year} года` };
  }
  function geometry(e) {
    if (e.kind === "tie") { const [, a] = e.from.split("/"), [, b] = e.to.split("/"); return e.c.t.way(a, b).pts.map(([x, y]) => [x + e.c.dx + e.c.x, y + e.c.dy + e.c.y]); }
    if (e.kind === "line" || e.kind === "ferry") { const p = trace(e.leg.d); return "@" + e.leg.a.id === e.from ? p : p.reverse(); }
    return trace(e.kind === "link" ? (e.l.a === e.from ? bow(world.spot(e.l.a), world.spot(e.l.b), .1) : bow(world.spot(e.l.b), world.spot(e.l.a), -.1)) : bow(world.spot(e.from), world.spot(e.to), .05));
  }
  function start(a, b) {
    const path = a !== b && route(a, b); if (!path) { panel(`<div class="mcard"><div><b>Дороги пока нет</b><p>До станции «${esc(nameOf(b))}» линию ещё не проложили. Она появится, когда герои встретятся в книге.</p></div>${shutBtn}</div>`); return; }
    stop(); sel = from = null; light(null); let len = 0; const pts = [], legs = path.map(e => { const g = geometry(e), d0 = len; g.forEach((p, i) => { if (i) len += Math.hypot(p[0] - g[i - 1][0], p[1] - g[i - 1][1]); pts.push([len, ...p]); }); return { ...e, d0, d1: len, g, ...describe(e), pass: e.to[0] === "@" && cityBy(e.to.slice(1)).state === "shut" }; });
    root.querySelector(".way").innerHTML = legs.map(l => { const d = "M" + l.g.map(p => p.map(n1).join(" ")).join("L"), s = l.k ? `var(--${l.k})` : l.col; return `<g data-book="${l.scope || ""}"><path class="glow0" d="${d}"/><path class="glow1" d="${d}" style="stroke:${s}"/></g>`; }).join("");
    root.querySelector(".train").innerHTML = [2, 1, 0].map(i => `<g class="wag"><rect x="-44" y="-21" width="88" height="42" rx="${i ? 9 : 15}" class="body"/><rect x="-44" y="-21" width="88" height="11" rx="6" class="roof"/>${[-32, -8, 16].map(x => `<rect x="${x}" y="-7" width="17" height="15" rx="3" class="win"/>`).join("")}${i ? "" : '<circle cx="40" cy="-9" r="5.500" class="lampa"/><circle cx="40" cy="11" r="5.500" class="lampa"/>'}</g>`).join("");
    trip = { a, b, legs, pts, i: 0, d: 0, phase: "look", t0: performance.now(), follow: true, last: performance.now(), n: 0 }; root.classList.add("riding");
    const box = pts.reduce((m, p) => [Math.min(m[0], p[1]), Math.min(m[1], p[2]), Math.max(m[2], p[1]), Math.max(m[3], p[2])], [1e9, 1e9, -1e9, -1e9]); board(); map.box({ x: box[0] - 120, y: box[1] - 120, w: box[2] - box[0] + 240, h: box[3] - box[1] + 270 }, .8); place(0);
    if (calm.matches) { trip.phase = "hand"; trip.i = -1; return step(); }
    trip.raf = requestAnimationFrame(tick);
  }
  const point = d => { const p = trip.pts; let a = 0, b = p.length - 1; while (b - a > 1) { const m = (a + b) >> 1; p[m][0] <= d ? a = m : b = m; } const s = (d - p[a][0]) / (p[b][0] - p[a][0] || 1); return [p[a][1] + (p[b][1] - p[a][1]) * s, p[a][2] + (p[b][2] - p[a][2]) * s]; };
  function place(d) { [...root.querySelectorAll(".wag")].reverse().forEach((w, i) => { const q = d - i * 96, hide = q < -1; w.style.opacity = hide ? 0 : 1; if (hide) return; const c = Math.max(0, q), [x, y] = point(c), a = point(Math.max(0, c - 14)), b = point(Math.min(trip.pts.at(-1)[0], c + 14)); let r = Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI; w.setAttribute("transform", `translate(${n1(x)} ${n1(y)}) rotate(${n1(r)})${Math.abs(r) > 90 ? " scale(1 -1)" : ""}`); }); }
  function tick(t) {
    const T = trip; if (!T) return; const dt = Math.min(60, t - T.last); T.last = t; const l = T.legs[T.i], size = root.querySelector(".board").getBoundingClientRect(), room = Math.min(size.width, size.height - (flat.matches ? 70 : 230));
    if (T.phase === "look") { if (t - T.t0 > 1500) { T.phase = "stop"; T.t0 = t; chime(); say(`Осторожно, двери закрываются. Следующая станция ${nameOf(l.to)}`); } }
    else {
      let k = .78;
      if (T.phase === "go") {
        const L = l.d1 - l.d0, p = clamp((t - T.t0) / (T.fast ? 420 : l.ms), 0, 1), e = p < .5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2; T.d = l.d0 + L * e; place(T.d); k = clamp(room / Math.max(520, L * .75), .17, .74);
        if (p >= 1) { T.i++; T.fast = false; arrive(l.to); if (T.i >= T.legs.length) return finish(); T.phase = "stop"; T.t0 = t; T.wait = l.pass ? 60 : 1900; board(); if (!l.pass) { chime(); } const n = T.legs[T.i]; say(l.pass ? `Следующая станция ${nameOf(n.to)}` : `${nameOf(l.to)}. ${n.kind === "link" ? `Переход на станцию ${nameOf(n.to)}` : `Следующая станция ${nameOf(n.to)}`}`); }
      } else if (t - T.t0 > (T.fast ? 80 : T.wait || 1700)) { T.phase = "go"; T.t0 = t; l.ms = clamp(800 + (l.d1 - l.d0) * 1.5, 1500, 5200); }
      if (T.follow && T.phase !== "look") { const [x, y] = point(T.d), v = map.view, c = map.centre(), s = 1 - Math.exp(-dt / 300), q = 1 - Math.exp(-dt / 520), nk = Math.exp(Math.log(v.k) + (Math.log(k) - Math.log(v.k)) * q); map.look(c.x + (x - c.x) * s, c.y + (y - c.y) * s, nk); }
    }
    T.raf = requestAnimationFrame(tick);
  }
  function step() { // без движения: станции по кнопке
    const T = trip; if (!T) return; if (T.i >= 0) arrive(T.legs[T.i].to); T.i++; if (T.i >= T.legs.length) return finish(); const k = T.legs[T.i].from, [x, y] = world.spot(k); place(T.legs[T.i].d0); map.look(x, y, .72); board();
  }
  const arrive = k => { for (const e of root.querySelectorAll(".stops .here")) e.classList.remove("here"); nodeOf(k)?.classList.add("here"); trip.n++; };
  function board() {
    const T = trip, l = T.legs[Math.max(0, T.i)], at = l.from, dots = T.legs.map((e, i) => `<i class="${i < T.i ? "was" : i === T.i ? "now" : ""}" style="--d:${e.k ? `var(--${e.k})` : e.col}"${e.scope ? ` data-book="${e.scope}"` : ""}></i>`).join("");
    panel(`<div class="tablo" data-book="${l.scope || ""}" style="--d:${l.k ? `var(--${l.k})` : l.col}"><p class="ln"><i></i>${esc(l.line)}</p><p class="at">${T.i > 0 ? "Станция" : "Отправление"}: ${esc(nameOf(at))}</p><p class="nx" aria-live="polite">${l.ask ? esc(l.ask) : l.pass ? "Проезжаем" : "Следующая станция"}<b>${esc(nameOf(l.to))}</b></p><p class="why">${esc(l.why)}</p><div class="dots">${dots}</div></div><div class="acts2">${act("stop", "Выйти", "off")}${act("skip", "Дальше", "skip", 1)}</div>`);
  }
  function finish() {
    const T = trip, first = T.legs[0].from, l = [first, ...T.legs.map(e => e.to)], st = l.filter(k => k[0] !== "@"), towns = new Set(st.map(k => k.split("/")[0])).size, fresh = st.filter(k => !been(k)).length; cancelAnimationFrame(T.raf); trip = null; root.classList.remove("riding");
    const was = world.cities.filter(starred).length; keep({ been: ride_(st), trips: memo().trips + 1 }); const star = world.cities.filter(starred).length > was; tally(); root.querySelector(".train").innerHTML = ""; say(`${nameOf(T.b)}. Конечная. Поезд дальше не идёт.`);
    const box = T.pts.reduce((m, p) => [Math.min(m[0], p[1]), Math.min(m[1], p[2]), Math.max(m[2], p[1]), Math.max(m[3], p[2])], [1e9, 1e9, -1e9, -1e9]);
    panel(`<div class="ticket"><p class="nx">Конечная<b>${esc(nameOf(T.b))}</b></p>${shutBtn}<p class="why">${st.length} ${plural(st.length, "станция", "станции", "станций")}${towns > 1 ? `, ${towns} ${plural(towns, "книга", "книги", "книг")}` : ""}${fresh ? `. Новых для тебя: ${fresh}` : ""}.${star ? " Весь город объезжен, на жетоне теперь звезда!" : ""}</p>
      <ol class="chain">${T.legs.map((e, i) => `${i ? "" : `<li><button data-m="hop" data-v="${e.from}">${esc(nameOf(e.from))}</button></li>`}<li${e.scope ? ` data-book="${e.scope}"` : ""}><em style="--d:${e.k ? `var(--${e.k})` : e.col}">${esc(e.kind === "tie" ? e.why : e.line)}</em><button data-m="hop" data-v="${e.to}">${esc(nameOf(e.to))}</button></li>`).join("")}</ol></div><div class="acts2">${act("again", "Обратно", "back", 0, `data-v="${T.b}|${T.a}"`)}${act("lucky", "Ещё поездка", "go", 1)}</div>`);
    map.box({ x: box[0] - 120, y: box[1] - 120, w: box[2] - box[0] + 240, h: box[3] - box[1] + 270 }, .8);
  }
  function stop() { if (trip) { cancelAnimationFrame(trip.raf); trip = null; } if ("speechSynthesis" in window) speechSynthesis.cancel(); root.classList.remove("riding"); if (world) { root.querySelector(".way").innerHTML = root.querySelector(".train").innerHTML = ""; for (const e of root.querySelectorAll(".here")) e.classList.remove("here"); } }
  function lucky(only) { // наугад: подальше, лучше через другую книгу и там, где ещё не был
    const all = world.cities.filter(c => c.t && (!only || c.id === only)).flatMap(c => [...c.t.by.keys()].map(i => `${c.id}/${i}`)), r = l => l[Math.floor(Math.random() * l.length)]; let best = null, score = -1;
    for (let i = 0; i < 46; i++) { const a = r(all), b = r(all), p = a !== b && route(a, b); if (!p || (only && p.some(e => e.kind !== "tie"))) continue; const st = [a, ...p.map(e => e.to)].filter(k => k[0] !== "@"), v = Math.min(p.length, 9) - Math.max(0, p.length - 9) * 2 + st.filter(k => !been(k)).length * 1.2 + (new Set(st.map(k => k.split("/")[0])).size - 1) * 3 + p.filter(e => e.kind === "link").length * 1.5 + Math.random() * 2; if (v > score) { score = v; best = [a, b]; } }
    if (best) start(...best); else panel(`<div class="mcard"><div><b>Пока ехать некуда</b><p>Нужны хотя бы две станции, связанные линией. Загляни через несколько страниц.</p></div>${shutBtn}</div>`);
  }

  /* ---------- Маршрут из списка ---------- */
  function chooser(a) {
    const c = $("card"); delete c.dataset.book; c.dataset.metro = a || "";
    c.innerHTML = `<div class="in pickers wide3"><button class="x" aria-label="Закрыть">×</button><h2>${a ? "Куда едем?" : "Откуда едем?"}</h2><p class="dim">${a ? `Отправляемся от станции «${esc(nameOf(a))}».` : "Выбери станцию. Потом спрошу, куда ехать."}</p>${world.cities.filter(q => q.t).map(q => `<h3>${esc(q.t.short)}</h3><div class="faces4">${[...q.t.by.keys()].map(i => `${q.id}/${i}`).filter(k => k !== a).map(k => `<button data-stop="${k}" style="--k:${hero(k).tint}">${ava(k)}${esc(hero(k).short)}</button>`).join("")}</div>`).join("")}</div>`;
    if (!c.open) c.showModal(); c.scrollTop = 0;
  }
  $("card").addEventListener("click", e => { const b = e.target.closest("[data-stop]"); if (!b || root.hidden) return; e.stopPropagation(); const a = $("card").dataset.metro; if (!a) return chooser(b.dataset.stop); $("card").close(); start(a, b.dataset.stop); });

  /* ---------- Новый город: туман расходится от вокзала ---------- */
  function birth(c) {
    const g = [...root.querySelectorAll(`.land[data-book="${c.id}"],.wiring[data-book="${c.id}"],.stops[data-book="${c.id}"],.cap[data-book="${c.id}"]`)], n = c.t.by.size, l = world.links.filter(l => [l.a, l.b].some(k => k.startsWith(c.id + "/"))).length;
    flyTo(c); panel(`<div class="mcard">${coin(c.book, c)}<div><b>Открыт город «${esc(c.t.short)}»</b><p>${n} ${plural(n, "станция", "станции", "станций")}${l ? `, ${l} ${plural(l, "пересадка", "пересадки", "пересадок")} в другие книги` : ""}. Жетон твой.</p></div>${shutBtn}</div><div class="acts2">${act("close", "Осмотреться")}${act("tour", "Прокатиться", "go", 1, `data-v="${c.id}"`)}</div>`);
    if (calm.matches) return; const far = Math.hypot(c.w / 2 + 200, c.h + 200), t0 = performance.now(), svg = root.querySelector(".board"); let clip = svg.querySelector("#birth"); if (!clip) { svg.insertAdjacentHTML("afterbegin", '<clipPath id="birth" clipPathUnits="userSpaceOnUse"><circle/></clipPath>'); clip = svg.querySelector("#birth"); }
    const o = clip.firstChild; o.setAttribute("cx", c.hub[0]); o.setAttribute("cy", c.hub[1]); o.setAttribute("r", 0); g.forEach(e => e.setAttribute("clip-path", "url(#birth)"));
    const go = t => { const p = clamp((t - t0 - 350) / 1700, 0, 1); o.setAttribute("r", n1(far * (1 - (1 - p) ** 2))); if (p < 1 && !root.hidden) requestAnimationFrame(go); else g.forEach(e => e.removeAttribute("clip-path")); }; requestAnimationFrame(go);
  }

  /* ---------- Экран ---------- */
  const tally = () => { const n = world.cities.filter(c => c.t).length, s = total(), p = passed(); $("mcount").textContent = n ? `${p ? "" : `${n} ${plural(n, "город", "города", "городов")}, `}${s} ${plural(s, "станция", "станции", "станций")}${p ? `, пройдено ${p}` : ""}` : "Все города пока в тумане"; };
  const voiced = () => { const b = root.querySelector("[data-m=voice]"), v = memo().voice; b.setAttribute("aria-pressed", v); b.setAttribute("aria-label", v ? "Выключить объявления" : "Включить объявления голосом"); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500V14.500H8L13 18.500V5.500L8 9.500Z${v ? "M16.500 9Q18.500 12 16.500 15M19 6.500Q22.500 12 19 17.500" : "M17 9.500L22 14.500M22 9.500L17 14.500"}"/></svg>`; };
  async function show(id) {
    if (!root.querySelector(".board")) root.innerHTML = `<div class="sea"><svg class="board" role="group" aria-label="Карта всех книг"><g class="cam"></g></svg></div><header class="enamel"><a href="#" class="back" aria-label="Полка"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Полка</span></a><div><h1>Метро</h1><p id="mcount" role="status"></p></div><button data-m="voice"></button></header><div class="mfoot"><div class="mbtn"><button data-m="plus" aria-label="Крупнее"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button><button data-m="minus" aria-label="Мельче"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button><button data-m="fit" aria-label="Вся карта"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M9 9h6v6H9z"/></svg></button></div><div id="mpanel"></div></div>`;
    document.body.classList.add("locked"); voiced(); const mine = card = {}; let cities; try { cities = await gather(); } catch (e) { console.error(e); $("mcount").textContent = "Карта не загрузилась. Проверь интернет и открой её ещё раз."; return; } if (card !== mine || root.hidden) return;
    const box = root.querySelector(".board").getBoundingClientRect(), key = JSON.stringify([innerWidth > innerHeight, cities.map(c => [c.id, c.state, c.page?.page, c.page?.total, c.page?.done])]), same = key === show.key && view; show.key = key;
    world = arrange(cities, box.width, box.height - (flat.matches ? 80 : 240)); world.legs = tracks(world); network(world); sel = from = null; map?.destroy(); paint(); idle(); tally();
    map = mount(root.querySelector(".board"), { bounds: () => world.bounds, inset: () => ({ top: root.querySelector(".enamel").offsetHeight + 4, bottom: flat.matches ? 8 : root.querySelector("#mpanel").offsetHeight + 8 }), view: same ? view : null, onTap, onView }); fill();
    const m = memo(), done = cities.filter(c => c.state === "done" && c.t), news = done.filter(c => !(m.open || []).includes(c.id)), want = cities.find(c => c.id === id); if (news.length) keep({ open: [...new Set([...(m.open || []), ...done.map(c => c.id)])] });
    if (want && news.includes(want)) return birth(want); if (want) { cityCard(want); return flyTo(want); } if (m.open && news.length) return setTimeout(() => !root.hidden && card === mine && birth(news.at(-1)), 700);
  }
  function leave() { card = null; if (root.hidden || !map) return; stop(); map.destroy(); map = null; document.body.classList.remove("locked"); }
  let last = [0, 0]; root.addEventListener("pointerdown", e => { if (e.target.closest?.(".board")) { last = [e.clientX, e.clientY]; if (trip) trip.touch = true; } }, true);
  root.addEventListener("pointermove", e => { if (trip?.touch && trip.follow && Math.hypot(e.clientX - last[0], e.clientY - last[1]) > 10) { trip.follow = false; root.classList.add("loose"); } });
  root.addEventListener("pointerup", () => { if (trip) trip.touch = false; });
  function onTap(id, key) {
    if (trip) { trip.follow = true; root.classList.remove("loose"); return; }
    if (id?.[0] === "@" && lod !== "near") { const c = cityBy(id.slice(1)); light(null); sel = null; cityCard(c); return flyTo(c); }
    const r = root.querySelector(".board").getBoundingClientRect(), x = (last[0] - r.left - view.x) / view.k, y = (last[1] - r.top - view.y) / view.k;
    if (lod === "far" && !key) { const c = world.cities.find(c => x > c.x - 40 && x < c.x + c.w + 40 && y > c.y - HUB && y < c.y + c.h + 40); if (c) { light(null); sel = null; cityCard(c); return flyTo(c); } return pick(null); }
    if (!id) { let m = 40 / view.k; for (const c of world.cities) if (c.t) for (const [i, n] of c.t.by) { const d = Math.hypot(n.x + c.dx + c.x - x, n.y + c.dy + c.y - y); if (d < m) { m = d; id = `${c.id}/${i}`; } } }
    if (id === sel) id = null; const f = from; pick(id); if (f && id && id[0] !== "@") { from = f; heroCard(id); }
  }
  root.addEventListener("click", e => {
    const t = e.target.closest("[data-m],.purse [data-city]"); if (!t) return; const v = t.dataset.v, c = t.dataset.city && cityBy(t.dataset.city); if (c) { cityCard(c); return flyTo(c); }
    ({ plus: () => map.zoom(1.45), minus: () => map.zoom(1 / 1.45), fit: () => { if (trip) trip.follow = false; map.whole(); }, voice: () => { keep({ voice: !memo().voice }); voiced(); if (memo().voice) { chime(); say("Осторожно, двери закрываются"); } else if ("speechSynthesis" in window) speechSynthesis.cancel(); },
      close: () => { root.querySelector(".way").innerHTML = ""; pick(null); }, plan: () => chooser(), lucky: () => lucky(), tour: () => lucky(v), book: () => { location.hash = v; }, card: () => { const [b, i] = sel.split("/"); visit(b, i); }, hop: () => { root.querySelector(".way").innerHTML = ""; pick(v); },
      depart: () => { from = sel; heroCard(sel); map.zoom(.8); }, arrive: () => start(from, sel), again: () => start(...v.split("|")), stop: () => { stop(); idle(); }, skip: () => { if (!trip) return; if (trip.phase === "hand") return step(); trip.follow = true; root.classList.remove("loose"); trip.fast = true; if (trip.phase === "look") trip.t0 = 0; } })[t.dataset.m]?.();
  });
  document.addEventListener("visibilitychange", () => { if (trip && !document.hidden) trip.last = performance.now(); });
  let turned = innerWidth > innerHeight; addEventListener("resize", () => { if (turned !== innerWidth > innerHeight) { turned = !turned; if (!root.hidden && !trip) show(); } });
  return root.metro = { HASH, show, leave, start, pick, route, get world() { return world; }, get trip() { return trip; }, get view() { return view; } }; // на root: чтобы проверки видели карту изнутри
}
