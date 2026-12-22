// Семейное древо: раскладка по поколениям, рисунок и подсчёт родства. Всё только по тому, что известно на позиции pos.
const R = 46, DISC = 37, WED = 83, LOVE = 126, FREE = 134;
const on = (l, pos) => l.filter(x => x.at <= pos);
export function layout(t, pos, lines) { // lines(id): сколько строк в подписи
  const kids = on(t.children, pos), pair = new Map(); for (const b of on(t.bonds, pos)) pair.set([b.a, b.b].sort().join(), { ...b, since: pair.get([b.a, b.b].sort().join())?.since ?? b.at });
  const bonds = [...pair.values()].filter(b => b.kind !== "none"), bond = (a, b) => a && b && bonds.find(x => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  if (!bonds.some(b => b.a === t.root)) return null;
  const at = new Map(), add = (id, x) => at.set(id, Math.min(at.get(id) ?? 9, x)); add(t.root, 0);
  for (const k of kids) { add(k.id, k.at); add(k.a, k.at); } for (const b of bonds) { add(b.a, b.since); add(b.b, b.since); }
  // цепочка: герои, которых держит рядом брак или любовь. Внутри расстояния жёсткие, целиком она ездит по своему ряду
  const N = new Map(), rows = t.rows.map(r => r.filter(id => at.has(id))).filter(r => r.length).map((r, lv) => {
    const runs = [];
    r.forEach((id, i) => { const b = bond(r[i - 1], id), n = { id, lv, at: at.get(id), wed: 0 }; N.set(id, n); if (b) { const q = runs.at(-1), step = b.kind === "wed" ? WED : LOVE; n.off = q.w + step; q.w += step; q.l.push(n); if (b.kind === "wed") { n.wed = 1; N.get(r[i - 1]).wed = -1; } } else { n.off = 0; runs.push({ x: 0, w: 0, l: [n] }); } });
    return runs;
  });
  const fam = new Map(); for (const k of kids) { const two = N.has(k.b) && bond(k.a, k.b), key = k.a + (two ? "+" + k.b : ""); if (!fam.has(key)) fam.set(key, { a: k.a, b: two ? k.b : null, kids: [] }); fam.get(key).kids.push(k); }
  const set = () => { for (const r of rows) for (const q of r) for (const n of q.l) n.x = q.x + n.off; }, mid = f => f.b ? (N.get(f.a).x + N.get(f.b).x) / 2 : N.get(f.a).x;
  const pack = r => { // ряд не меняет порядок и не слипается, при этом сдвигается как можно меньше
    let acc = 0; const bl = []; for (const q of r) { q.s = acc; acc += q.w + FREE; let b = { v: q.x - q.s, n: 1 }; while (bl.length && bl.at(-1).v > b.v) { const p = bl.pop(); b = { v: (p.v * p.n + b.v * b.n) / (p.n + b.n), n: p.n + b.n }; } bl.push(b); }
    let i = 0; for (const b of bl) for (let k = 0; k < b.n; k++, i++) r[i].x = b.v + r[i].s;
  };
  rows.forEach(r => { let x = 0; r.forEach(q => { q.x = x; x += q.w + FREE; }); r.forEach(q => { q.x -= x / 2; }); }); set();
  const run = id => rows[N.get(id).lv].find(q => q.l.includes(N.get(id)));
  for (let i = 0; i < 260; i++) {
    const push = new Map(), pull = (id, d) => { const q = run(id), p = push.get(q) || [0, 0]; push.set(q, [p[0] + d, p[1] + 1]); };
    for (const f of fam.values()) { const xs = f.kids.map(k => N.get(k.id).x), d = mid(f) - (Math.min(...xs) + Math.max(...xs)) / 2; for (const k of f.kids) pull(k.id, d); pull(f.a, -d); }
    for (const [q, [d, n]] of push) q.x += d / n * .45;
    for (const r of rows) r.forEach((q, i) => { const p = r[i - 1], gap = p && q.x - p.x - p.w - FREE; if (gap > 0) { const g = Math.min(12, gap * .06); p.x += g; q.x -= g; } }); // лишняя пустота в ряду стягивается
    rows.forEach(pack); set();
  }
  const m0 = N.get(t.root).x; for (const r of rows) for (const q of r) q.x -= m0; set();
  // высота ряда зависит от подписей и от того, сколько семей делят промежуток под ним
  const label = id => 20 + lines(id) * 17, gaps = rows.map(() => []); for (const f of fam.values()) gaps[Math.max(N.get(f.a).lv, f.b ? N.get(f.b).lv : 0)].push(f);
  const ys = [0]; rows.forEach((r, i) => { r.y = ys[i]; r.low = r.y + R + Math.max(...r.flatMap(q => q.l.map(n => label(n.id)))); ys.push(r.low + 58 + Math.max(0, gaps[i].length - 1) * 17 + R); for (const q of r) for (const n of q.l) n.y = r.y; });
  const side = Math.max(...[...N.values()].map(n => n.x)) + R + 34, links = [], hearts = [], r2 = (a, c) => [...N.values()].some(n => n.lv === a.lv && Math.abs(n.x - (a.x + c.x) / 2) < 24 && kids.some(k => k.id === n.id)); // значок не должен лечь на чужую линию к родителям
  for (const b of bonds) {
    let [a, c] = [N.get(b.a), N.get(b.b)]; const f = [...fam.values()].find(f => f.b && [f.a, f.b].includes(b.a) && [f.a, f.b].includes(b.b)); let d = "", h;
    if (a.lv === c.lv) {
      if (a.x > c.x) [a, c] = [c, a]; h = [(a.x + c.x) / 2, a.y];
      const near = run(a.id) === run(c.id) && !run(a.id).l.some(n => n.x > a.x && n.x < c.x);
      if (b.kind === "wed") { if (f) f.p = [h[0], a.y + 20]; continue; }
      if (near) d = `M${a.x + R} ${a.y}H${c.x - R}`; else { d = `M${a.x + 22} ${a.y - 40}C${a.x + 60} ${a.y - 96} ${c.x - 60} ${a.y - 96} ${c.x - 22} ${c.y - 40}`; h[1] -= 82; if (r2(a, c)) h = [a.x + 22 + (c.x - a.x - 44) * .216 + 16.7, a.y - 40 - 56 * .63]; }
    } else {
      if (a.lv > c.lv) [a, c] = [c, a]; const s = Math.sign(a.x - c.x) || 1, low = a.y + R + label(a.id) - 6;
      if (f) { h = [c.x + s * Math.max(108, Math.abs(a.x - c.x) / 2), c.y]; d = `M${c.x + s * R} ${c.y}H${h[0]}${Math.abs(a.x - h[0]) > 20 ? `C${a.x} ${c.y} ${a.x} ${c.y - 30} ${a.x} ${c.y - 90}` : ""}V${low}`; }
      else if (c.lv - a.lv === 1) { const p = [[c.x + s * 34, c.y - 32], [c.x + s * 74, c.y - 84], [a.x, low + 84], [a.x, low]]; d = `M${p[0]}C${p[1]} ${p[2]} ${p[3]}`; h = [0, 1].map(i => (p[0][i] + 3 * p[1][i] + 3 * p[2][i] + p[3][i]) / 8); }
      else { d = `M${a.x + 34} ${a.y + 32}C${a.x + 80} ${a.y + 100} ${side} ${a.y + 60} ${side} ${a.y + 190}V${c.y - 90}Q${side} ${c.y} ${c.x + R} ${c.y}`; h = [side, (a.y + c.y) / 2 + 40]; }
    }
    if (f) f.p = [h[0], h[1] + 12];
    links.push({ key: [b.a, b.b].sort().join(), kind: b.kind, d }); if (["love", "crush", "plan"].includes(b.kind)) hearts.push({ key: links.at(-1).key, kind: b.kind, x: h[0], y: h[1] });
  }
  const blood = [];
  gaps.forEach((g, i) => {
    if (!g.length) return;
    for (const f of g) { f.p ||= [mid(f), N.get(f.a).y + R + label(f.a) - 4]; f.xs = f.kids.map(k => N.get(k.id).x); f.lo = Math.min(f.p[0], ...f.xs); f.hi = Math.max(f.p[0], ...f.xs); }
    const perms = l => l.length < 2 ? [l] : l.flatMap((x, k) => perms(l.toSpliced(k, 1)).map(p => [x, ...p]));
    const cost = p => { let n = 0; p.forEach((f, a) => p.forEach((g, b) => { if (a === b) return; const hit = x => x > g.lo - 1 && x < g.hi + 1; if (b < a && hit(f.p[0])) n++; if (b > a) n += f.xs.filter(hit).length; })); return n; };
    const best = perms(g).map(p => [cost(p), p]).sort((a, b) => a[0] - b[0])[0][1], top = rows[i].low + 24;
    best.forEach((f, k) => { const y = top + k * 17; for (const c of f.kids) { const n = N.get(c.id), dx = n.x - f.p[0], q = Math.min(13, Math.abs(dx) / 2), s = Math.sign(dx), end = n.y - R; blood.push({ id: c.id, a: f.a, b: f.b, adopted: c.adopted, d: q < 1 ? `M${f.p}V${end}` : Math.abs(dx) < 30 ? `M${f.p}V${y - 18}C${f.p[0]} ${y + 6} ${n.x} ${y - 6} ${n.x} ${y + 18}V${end}` : `M${f.p}V${y - q}Q${f.p[0]} ${y} ${f.p[0] + s * q} ${y}H${n.x - s * q}Q${n.x} ${y} ${n.x} ${y + q}V${end}` }); } });
  });
  // подпись ряда стоит у его левого края. stop: где в промежутке над рядом начинаются линии, туда подписи нельзя
  rows.forEach((r, i) => { r.left = Math.min(...r.map(q => q.x)) - R; r.stop = Math.min(Infinity, ...(gaps[i - 1] || []).map(f => f.lo)); });
  for (const b of bonds) { let [a, c] = [N.get(b.a), N.get(b.b)]; if (a.lv > c.lv) [a, c] = [c, a]; const x = Math.min(a.x, c.x); if (a.lv === c.lv) { if (links.find(l => l.key === [b.a, b.b].sort().join())?.d.includes("C")) rows[a.lv].stop = Math.min(rows[a.lv].stop, x + 14); } else for (let i = a.lv + 1; i <= c.lv; i++) rows[i].stop = Math.min(rows[i].stop, x - 50); }
  const nodes = [...N.values()], xs = nodes.map(n => n.x), arc = links.some(l => l.d.includes("C") && !["love", "crush", "plan"].includes(l.kind)) ? 30 : 0;
  const x = Math.min(...xs) - R - 26, y = -R - 40 - arc, far = links.some(l => l.d.includes("V") && (l.kind === "crush" || l.kind === "plan")) ? 24 : 0;
  return { nodes, by: N, links, hearts, blood, rows: rows.map((r, i) => ({ y: r.y, top: i ? rows[i - 1].low + 6 : y, low: r.low + 6, left: r.left, stop: r.stop, id: r[0].l[0].id, ids: r.flatMap(q => q.l.map(n => n.id)) })), bounds: { x, y, w: Math.max(...xs) + R + 26 + far - x, h: rows.at(-1).low + 20 - y } };
}
export const flower = `<g class="gone">${[0, 60, 120, 180, 240, 300].map(a => `<ellipse class="petal" rx="4" ry="6.4" cy="-6" transform="rotate(${a})"/>`).join("")}<circle r="3.6" fill="#c4562f"/></g>`;
export const heart = full => `<path class="hrt${full ? "" : " thin"}" d="M0 7.6C-6.6 3 -8.6 -.4 -8.6 -3.6A4.4 4.4 0 0 1 0 -4.9A4.4 4.4 0 0 1 8.6 -3.6C8.6 -.4 6.6 3 0 7.6Z"/>`;
export const coin = `<g class="coin"><circle r="7.6"/><path d="M-2.4 4V-4H1A2.5 2.5 0 0 1 1 1H-4M-4 3H1.6"/></g>`;
export function draw(L, o) { // o: face, words, name, tint, isNew, dead
  const bands = L.rows.map((r, i) => i % 2 ? "" : `<rect class="band" x="-4000" width="8000" y="${r.top}" height="${r.low - r.top}"/>`).join("");
  const blood = L.blood.map(l => `<path class="blood${l.adopted ? " adopted" : ""}" data-edge="f:${l.id}" d="${l.d}"/>`).join(""), links = L.links.map(l => `<path class="bond ${l.kind}" data-edge="b:${l.key}" d="${l.d}"/>`).join("");
  const hearts = L.hearts.map(h => `<g class="badge ${h.kind}" data-edge="b:${h.key}" transform="translate(${h.x} ${h.y})"><circle r="14"/>${h.kind === "plan" ? coin : heart(h.kind === "love")}</g>`).join("");
  const node = m => { const w = o.words(m.id), ax = m.wed ? m.wed * (WED / 2 - 7) * -1 : 0; // у супругов подписи расходятся в стороны
    return `<g class="mn${m.wed ? " wed" : ""}" tabindex="0" role="button" data-id="${m.id}" aria-label="${o.name(m.id)}" transform="translate(${m.x} ${m.y})"><circle class="hit" r="${R + 4}"/><circle r="${DISC}" fill="${o.tint(m.id)}"/><g clip-path="url(#disc)" color="#17261e"><g transform="translate(-43.5 -48) scale(.435)">${o.face(m.id)}</g></g><circle class="ring" r="${R}"/>${o.dead(m.id) ? `<g transform="translate(30 29)">${flower}</g>` : ""}${o.isNew(m) ? '<circle class="fresh" cx="-31" cy="-32" r="8"/>' : ""}<text x="${ax}" y="${R + 5}" text-anchor="${m.wed ? m.wed < 0 ? "end" : "start" : "middle"}">${w.map(t => `<tspan x="${ax}" dy="1.06em">${t}</tspan>`).join("")}</text></g>`; };
  return `<clipPath id="disc"><circle r="${DISC}"/></clipPath>${bands}${blood}${links}${L.nodes.map(node).join("")}${hearts}`;
}

/* ---------- Кто кому кем приходится ---------- */
const N = { father: ["отец", "мать", "родители"], kid: ["сын", "дочь", "сыновья"], ded: ["дед", "бабушка", "деды"], vnuk: ["внук", "внучка", "внуки"], bro: ["брат", "сестра", "братья"], uncle: ["дядя", "тётя", "дяди"], neph: ["племянник", "племянница", "племянники"], far: ["родственник", "родственница", "родственники"], wed: ["муж", "жена", "мужья"], love: ["возлюбленный", "возлюбленная", "возлюбленные"] };
const adj = (s, g) => s + ["ый", "ая", "ые"][g] + " ", pra = n => "пра".repeat(Math.max(0, n));
const term = (a, b, g) => a === 0 ? b === 1 ? N.father[g] : pra(b - 2) + N.ded[g] : b === 0 ? a === 1 ? N.kid[g] : pra(a - 2) + N.vnuk[g]
  : a === 1 && b === 1 ? N.bro[g] : a === 1 ? b === 2 ? N.uncle[g] : adj("двоюродн", g) + pra(b - 3) + N.ded[g] : b === 1 ? a === 2 ? N.neph[g] : adj(pra(a - 3) + "внучат", g) + N.neph[g]
  : a === b && a < 5 ? adj(["двоюродн", "троюродн", "четвероюродн"][a - 2], g) + N.bro[g] : b - a === 1 && a === 2 ? adj("двоюродн", g) + N.uncle[g] : a - b === 1 && b === 2 ? adj("двоюродн", g) + N.neph[g] : ["дальний ", "дальняя ", "дальние "][g] + N.far[g];
export function kinship(t, pos, gender) {
  const un = on(t.unions, pos), kids = on([...t.children, ...(t.kin || [])], pos), [kidOf, keeper] = t.raised || [["приёмный сын", "приёмная дочь"], ["приёмный отец", "приёмная мать"]];
  const parents = id => { const k = kids.find(k => k.id === id && !k.adopted); return k ? [k.a, k.b].filter(Boolean) : []; };
  const up = id => { const m = new Map([[id, 0]]), q = [id]; while (q.length) { const c = q.shift(); for (const p of parents(c)) if (!m.has(p)) { m.set(p, m.get(c) + 1); q.push(p); } } return m; };
  const mates = id => un.filter(u => u.a === id || u.b === id).map(u => u.a === id ? u.b : u.a);
  const one = (a, b) => { // кем a приходится b
    const out = [], u = un.findLast(u => (u.a === a && u.b === b) || (u.a === b && u.b === a)); if (u) out.push(N[u.wed ? "wed" : "love"][gender(a)]);
    const A = up(a), B = up(b); let best = null; for (const [id, d] of A) if (B.has(id) && (!best || d + B.get(id) < best[0] + best[1])) best = [d, B.get(id), id];
    if (best) { let s = term(best[0], best[1], gender(a)); if (best[0] === 1 && best[1] === 1) { const c = parents(a).filter(p => parents(b).includes(p)); if (c.length === 1 && !t.full) s += gender(c[0]) ? " по матери" : " по отцу"; } out.push(s); }
    const ad = kids.find(k => k.adopted && ((k.id === a && [k.a, k.b].includes(b)) || (k.id === b && [k.a, k.b].includes(a)))); if (ad) out.push(ad.id === a ? kidOf[gender(a)] : keeper[gender(a)]);
    return out.length ? out.join(", а ещё ") : null;
  };
  const chain = (...ids) => { const s = ids.slice(0, -1).map((a, i) => one(a, ids[i + 1])); return s.every(Boolean) ? { ids, steps: s } : null; };
  const between = (a, b) => {
    if (one(a, b)) return { ids: [a, b], steps: [one(a, b)], back: one(b, a) };
    for (const p of mates(a)) { const c = p !== b && chain(a, p, b); if (c) return c; }
    for (const q of mates(b)) { const c = chain(a, q, b); if (c) return c; }
    for (const p of mates(a)) for (const q of mates(b)) { const c = p !== q && chain(a, p, q, b); if (c) return c; }
    return null;
  };
  const line = id => { const m = new Set([id]); const walk = c => { for (const k of kids.filter(k => k.id === c)) for (const p of [k.a, k.b]) if (p) { m.add(p); m.add(k.a + ">" + c); walk(p); } }; walk(id); return m; };
  return { between, line };
}
