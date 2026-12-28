// Схема «кто кому кто» линиями: сама прокладывает линии между портретами, чтобы они не шли через лица и не ложились друг на друга.
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const wrap = t => { const out = []; for (const w of t.split(" ")) out.length && (out.at(-1) + " " + w).length < 15 ? out.push(out.pop() + " " + w) : out.push(w); return out; };
const track = pts => pts.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const b = pts[i + 1]; if (!b) return `L${x} ${y}`; const a = pts[i - 1], la = Math.hypot(x - a[0], y - a[1]) || 1, lb = Math.hypot(b[0] - x, b[1] - y) || 1, q = Math.min(11, la / 2, lb / 2); return `L${(x + (a[0] - x) / la * q).toFixed(1)} ${(y + (a[1] - y) / la * q).toFixed(1)}Q${x} ${y} ${(x + (b[0] - x) / lb * q).toFixed(1)} ${(y + (b[1] - y) / lb * q).toFixed(1)}`; }).join("");
export function weave({ SPOT, VIA, MORE = [], KIND, COL = 156 }, ids, ties, o) { // SPOT: место героя [столбец, ряд]; VIA: к кому ведёт его главная линия; MORE: ещё пары; KIND: слова в легенде; o: name(id), face(id), fresh(id)
  const on = ids.filter(id => SPOT[id]); if (on.length < 2) return null;
  const key = (a, b) => [a, b].sort().join(), map = new Map(ties.map(t => [key(t.a, t.b), t])), tie = (a, b) => map.get(key(a, b)), word = (a, b) => { const t = tie(a, b); return t ? { type: t.type, text: t.a === a ? t.say[0] : t.say.at(-1) } : null; };
  const squash = l => new Map([...new Set(l)].sort((a, b) => a - b).map((v, i) => [v, i])), col = squash(on.map(id => SPOT[id][0])), row = squash(on.map(id => SPOT[id][1]));
  const nodes = on.map(id => ({ id, c: col.get(SPOT[id][0]), r: row.get(SPOT[id][1]) })), by = new Map(nodes.map(n => [n.id, n])); for (const n of nodes) n.x = n.c * COL;
  // провести можно к соседу по ряду или в соседний ряд
  const pairs = new Map(), take = (a, b) => { const A = by.get(a), B = by.get(b), t = A && B && a !== b && tie(a, b); if (t && Math.abs(A.r - B.r) < 2 && !pairs.has(key(a, b))) pairs.set(key(a, b), { a: A, b: B, c: t.type, key: key(a, b) }); return !!t; };
  for (const id of on) if (VIA[id]) take(id, VIA[id]); for (const [a, b] of MORE) take(a, b);
  const alone = id => ![...pairs.values()].some(l => l.a.id === id || l.b.id === id); // главный ещё не появился: берём любого, кто рядом
  for (const id of on) if (alone(id)) on.filter(x => x !== id && tie(id, x)).sort((x, y) => Math.hypot(by.get(x).c - by.get(id).c, 2 * (by.get(x).r - by.get(id).r)) - Math.hypot(by.get(y).c - by.get(id).c, 2 * (by.get(y).r - by.get(id).r))).some(x => take(id, x) && !alone(id));
  const lines = [...pairs.values()], hubOf = id => { const v = VIA[id]; if (v && by.has(v) && tie(id, v)) return v; const l = lines.find(l => l.a.id === id || l.b.id === id); return l ? (l.a.id === id ? l.b.id : l.a.id) : on.find(x => x !== id && tie(id, x)); };
  const told = (id, hub) => hub ? (hub === id ? null : word(id, hub)) : hubOf(id) ? word(id, hubOf(id)) : null;
  const text = (id, w) => { const name = o.name(id); return [wrap(name), w && !name.toLowerCase().includes(w.text) ? wrap(w.text) : []]; };
  for (const n of nodes) n.deep = 54 + text(n.id, told(n.id)).flat().length * 20;
  // что бежит по промежуткам: gap r это место над рядом r
  const gaps = Array.from({ length: row.size + 1 }, () => []), ends = new Map(), end = (n, side, x, l, e) => { const k = n.id + side; ends.has(k) || ends.set(k, []); ends.get(k).push({ x, l, e }); };
  for (const l of lines) { const { a, b } = l;
    if (a.r === b.r) { const [p, q] = a.x < b.x ? [a, b] : [b, a]; if (!nodes.some(n => n.r === a.r && n.x > p.x && n.x < q.x)) { l.d = () => `M${p.x + 44} ${p.y}H${q.x - 44}`; continue; } l.g = a.r; l.top = l.bot = null; end(a, "t", b.x, l, "A"); end(b, "t", a.x, l, "B"); }
    else { const [u, d] = a.r < b.r ? [a, b] : [b, a]; l.u = u; l.v = d; if (u.x === d.x) { l.plain = 1; end(u, "b", d.x, l, "A"); end(d, "t", u.x, l, "B"); continue; } l.g = d.r; end(u, "b", d.x, l, "A"); end(d, "t", u.x, l, "B"); }
    gaps[l.g].push(l); }
  for (const [k, l] of ends) { const own = by.get(k.slice(0, -1)); l.sort((p, q) => p.x - q.x); const mid = l.findIndex(e => e.l.plain), n = l.length, left = mid < 0 ? (n - 1) / 2 : mid; l.forEach((e, i) => { e.l[e.e] = own.x + (n > 1 ? Math.max(-34, Math.min(34, (i - left) * 9)) : 0); }); }
  for (const g of gaps) { // своя дорожка каждой линии: дальние ближе к тому ряду, откуда расходятся
    const lanes = [], same = l => l.a.r === l.b.r; g.sort((p, q) => Math.abs(q.A - q.B) - Math.abs(p.A - p.B));
    for (const l of g.filter(l => !same(l)).concat(g.filter(same).reverse())) { const lo = Math.min(l.A, l.B) - 6, hi = Math.max(l.A, l.B) + 6; let i = lanes.findIndex(t => t.every(([p, q]) => hi < p || lo > q)); if (i < 0) i = lanes.push([]) - 1; lanes[i].push([lo, hi]); l.lane = i; } g.n = lanes.length; }
  const Y = []; for (let r = 0; r < row.size; r++) Y[r] = r ? Y[r - 1] + Math.max(...nodes.filter(n => n.r === r - 1).map(n => n.deep)) + 34 + gaps[r].n * 9 + 44 : 0; for (const n of nodes) n.y = Y[n.r];
  const rim = dx => Math.sqrt(44 * 44 - dx * dx);
  for (const l of lines) if (!l.d) { const y = by.get(l.a.id).r === l.b.r ? null : 0;
    const head = (n, x) => [x, n.y - rim(x - n.x)], foot = (n, x) => [x, n.y + n.deep + 4], u = l.u, v = l.v;
    l.d = l.plain ? () => track(l.A === l.B ? [foot(u, l.A), head(v, l.B)] : [foot(u, l.A), [l.A, v.y - 58], [l.B, v.y - 58], head(v, l.B)]) : () => { const h = Y[l.g] - 60 - l.lane * 9; return y === null ? track([head(l.a, l.A), [l.A, h], [l.B, h], head(l.b, l.B)]) : track([foot(u, l.A), [l.A, h], [l.B, h], head(v, l.B)]); }; }
  const drawn = new Set(lines.map(l => l.key)), arc = (a, b, t) => { const A = by.get(a), B = by.get(b), dx = B.x - A.x, dy = B.y - A.y, k = Math.abs(dy) < 20 ? .24 : Math.abs(dx) < 20 ? .2 : .12, s = dx * dy > 0 ? 1 : -1; return `<path class="bond ${t} hot extra" d="M${A.x} ${A.y}Q${(A.x + B.x) / 2 + dy * k * s} ${(A.y + B.y) / 2 - dx * k * s} ${B.x} ${B.y}"/>`; };
  const mates = id => nodes.filter(n => n.id !== id && tie(id, n.id)).map(n => n.id), xs = nodes.map(n => n.x), x0 = Math.min(...xs) - 68, bottom = Math.max(...nodes.map(n => n.y + n.deep)) + 8, used = new Set(ties.map(t => t.type));
  return { by, near: id => new Set([id, ...mates(id)]), edges: id => new Set(lines.filter(l => l.a.id === id || l.b.id === id).map(l => l.key)), extra: id => mates(id).filter(m => !drawn.has(key(id, m))).map(m => arc(id, m, tie(id, m).type)).join(""),
    tag: (id, hub) => { const w = told(id, hub), [a, b] = text(id, w); return `<text class="sign" y="50">${a.map(t => `<tspan class="nm" x="0" dy="20">${esc(t)}</tspan>`).join("")}${b.map(t => `<tspan x="0" dy="20" style="fill:var(--${w.type})">${esc(t)}</tspan>`).join("")}</text>`; },
    legend: `<details class="legend"><summary>Линии</summary><div>${Object.entries(KIND).filter(([k]) => used.has(k)).map(([k, t]) => `<p><svg viewBox="0 0 46 24" aria-hidden="true"><path class="bond ${k}" d="M2 12H44"/></svg>${t}</p>`).join("")}</div></details>`,
    bounds: { x: x0, y: -56, w: Math.max(...xs) + 68 - x0, h: bottom + 56 },
    html: `<clipPath id="disc"><circle r="38"/></clipPath><g class="wires">${lines.map(l => `<path class="bond ${l.c}" data-edge="${l.key}" d="${l.d()}"/>`).join("")}</g><g class="threads"></g>${nodes.map(n => `<g class="mn" tabindex="0" role="button" data-id="${n.id}" aria-label="${esc(o.name(n.id))}" transform="translate(${n.x} ${n.y})"><circle class="hit" r="48"/><circle class="disc" r="38"/><g clip-path="url(#disc)"><g transform="translate(-41 -40) scale(.41)">${o.face(n.id)}</g></g><circle class="bead" r="40"/><circle class="ring" r="44"/>${o.fresh(n.id) ? '<circle class="fresh" cx="-31" cy="-32" r="8"/>' : ""}<g class="hang"></g></g>`).join("")}` };
}
