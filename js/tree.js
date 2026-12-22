// Семейное древо: раскладка, рисунок и подсчёт родства. Всё только по тому, что известно на позиции pos.
const W = 96, H = 158, RAD = 33;
const on = (l, pos) => l.filter(x => x.at <= pos);
export function layout(t, pos) {
  const un = on(t.unions, pos), kids = on(t.children, pos), nodes = [], links = [], pairs = []; let deep = 0;
  if (!un.some(u => u.a === t.root)) return null;
  const block = (id, lv) => {
    deep = Math.max(deep, lv);
    const p = un.filter(u => u.a === id), left = p.length > 1 ? p[0] : null, right = p.length > 1 ? p.slice(1) : p;
    // приёмная дочь, вышедшая замуж внутри семьи, стоит рядом с мужем, а не отдельной веткой
    const own = kids.filter(k => k.a === id && !(k.adopted && un.some(u => u.b === k.id)));
    const order = [left?.b, null, ...right.map(u => u.b)], sub = own.sort((x, y) => order.indexOf(x.b) - order.indexOf(y.b)).map(k => ({ k, b: block(k.id, lv + 1) }));
    const row = [...(left ? [left] : []), { me: true, b: id }, ...right], kw = sub.reduce((n, s) => n + s.b.w, 0), w = Math.max(row.length * W, kw);
    return { w, put(x0) {
      let x = x0 + (w - kw) / 2; const cs = sub.map(s => { const c = s.b.put(x); x += s.b.w; return { ...s, c }; });
      const mid = cs.length ? (cs[0].c + cs.at(-1).c) / 2 : x0 + w / 2, rw = row.length * W, start = Math.min(x0 + w - rw, Math.max(x0, mid - rw / 2)) + W / 2, xs = {};
      row.forEach((u, i) => { const cx = start + i * W; xs[u.b] = cx; nodes.push({ id: u.b, x: cx, lv, at: u.me ? kids.find(k => k.id === id)?.at ?? 0 : u.at, guest: !u.me, owner: id }); });
      row.forEach(u => u.me || pairs.push({ a: id, b: u.b, x1: xs[id], x2: xs[u.b], lv, wed: u.wed }));
      cs.forEach(s => links.push({ from: id, to: s.k.id, x1: s.k.b && xs[s.k.b] != null ? (xs[id] + xs[s.k.b]) / 2 : xs[id], solo: !s.k.b || xs[s.k.b] == null, x2: xs2(s), lv, adopted: s.k.adopted, at: s.k.at }));
      return xs[id];
      function xs2(s) { return nodes.findLast(n => n.id === s.k.id && !n.guest).x; }
    } };
  };
  const b = block(t.root, 0); b.put(0);
  const seen = new Set(nodes.filter(n => !n.guest).map(n => n.id));
  for (const n of nodes) if (n.guest) { n.twin = seen.has(n.id); seen.add(n.id); }
  return { nodes, links, pairs, w: b.w, deep };
}
const rnd = i => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };
export function draw(L, o) { // o: face, label, tint, isNew, dead, name, lit (кто подсвечен), sel
  const pad = 30, w = Math.max(L.w + pad * 2, o.min || 0), dx = pad + (w - pad * 2 - L.w) / 2, h = (L.deep + 1) * H + 92, y = lv => h - 92 - lv * H - 78; // y: центр портрета
  const X = x => x + dx, leaf = (x, yy, i) => `<ellipse class="leaf${i % 3 ? "" : " b"}" cx="${x}" cy="${yy}" rx="10" ry="5" transform="rotate(${Math.round(rnd(i) * 360)} ${x} ${yy})"/>`;
  const curve = l => { const x1 = X(l.x1), y1 = y(l.lv) - (l.solo ? RAD : 0), x2 = X(l.x2), y2 = y(l.lv + 1) + RAD + 34, m = y1 - 44; return { d: `M${x1} ${y1}V${m + 12}C${x1} ${m - 14} ${x2} ${m + 14} ${x2} ${y2 - 4}`, x1, y1, x2, y2 }; };
  let n = 1; const leaves = [];
  const branches = L.links.map(l => { const c = curve(l), hot = o.lit?.has(l.from + ">" + l.to); for (let k = 0; k < 4; k++) leaves.push(leaf(c.x1 + (c.x2 - c.x1) * (.15 + k * .25) + rnd(++n) * 24 - 12, c.y1 + (c.y2 - c.y1) * (.35 + k * .18) + rnd(++n) * 14 - 7, ++n)); return `<path class="branch${hot ? " hot" : ""}${l.adopted ? " adopted" : ""}" d="${c.d}" stroke-width="${Math.max(6, 15 - l.lv * 2)}"/>`; }).join("");
  const pairs = L.pairs.map(p => `<path class="pair${p.wed ? " wed" : ""}" d="M${X(p.x1)} ${y(p.lv)}H${X(p.x2)}"/>`).join("");
  const root = X((L.pairs.find(p => p.lv === 0).x1 + L.pairs.find(p => p.lv === 0).x2) / 2), ry = y(0), trunk = `<path class="soil" d="M0 ${h}V${h - 34}Q${root} ${h - 74} ${w} ${h - 34}V${h}Z"/><path class="trunk" d="M${root - 13} ${ry}L${root - 20} ${h - 50}Q${root - 34} ${h - 34} ${root - 74} ${h - 26}Q${root - 30} ${h - 24} ${root - 12} ${h - 34}Q${root - 8} ${h - 14} ${root} ${h - 10}Q${root + 8} ${h - 14} ${root + 12} ${h - 34}Q${root + 30} ${h - 24} ${root + 74} ${h - 26}Q${root + 34} ${h - 34} ${root + 20} ${h - 50}L${root + 13} ${ry}Z"/>`;
  const flower = (x, yy) => `<g transform="translate(${x} ${yy})">${[0, 60, 120, 180, 240, 300].map(a => `<ellipse class="petal" rx="4" ry="6.4" cy="-6" transform="rotate(${a})"/>`).join("")}<circle r="3.6" fill="#c4562f"/></g>`;
  const node = (m, i) => { const x = X(m.x), yy = y(m.lv), lines = o.label(m.id).split("|"), s = o.sel.includes(m.id);
    return `<g class="tn${s ? " sel" : ""}${o.lit && !o.lit.has(m.id) ? " off" : ""}" tabindex="0" role="button" data-tree="${m.id}" aria-label="${o.name(m.id)}"><clipPath id="t${i}"><circle cx="${x}" cy="${yy}" r="${RAD}"/></clipPath><circle class="ring${o.isNew(m) ? " new" : ""}" cx="${x}" cy="${yy}" r="${RAD + 2}" fill="${o.tint(m.id)}"/><g clip-path="url(#t${i})" color="#17261e"><g transform="translate(${x - 38} ${yy - 42}) scale(.38)">${o.face(m.id)}</g></g>${o.dead(m.id) ? flower(x + 25, yy + 23) : ""}<text text-anchor="middle" x="${x}" y="${yy + RAD + 16}">${lines.map((t, k) => `<tspan x="${x}" dy="${k ? 13.5 : 0}">${t}</tspan>`).join("")}</text>${m.twin ? `<text class="same" text-anchor="middle" x="${x}" y="${yy - RAD - 8}">${o.again(m.id)}</text>` : ""}</g>`; };
  return { w, h, x: id => { const m = L.nodes.find(q => q.id === id); return m ? X(m.x) : w / 2; }, svg: `<svg class="tree" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${trunk}${branches}${leaves.join("")}${pairs}${L.nodes.map(node).join("")}</svg>` };
}

/* ---------- Кто кому кем приходится ---------- */
const N = { father: ["отец", "мать", "родители"], kid: ["сын", "дочь", "сыновья"], ded: ["дед", "бабушка", "деды"], vnuk: ["внук", "внучка", "внуки"], bro: ["брат", "сестра", "братья"], uncle: ["дядя", "тётя", "дяди"], neph: ["племянник", "племянница", "племянники"], far: ["родственник", "родственница", "родственники"], wed: ["муж", "жена", "мужья"], love: ["возлюбленный", "возлюбленная", "возлюбленные"] };
const adj = (s, g) => s + ["ый", "ая", "ые"][g] + " ", pra = n => "пра".repeat(Math.max(0, n));
const term = (a, b, g) => a === 0 ? b === 1 ? N.father[g] : pra(b - 2) + N.ded[g] : b === 0 ? a === 1 ? N.kid[g] : pra(a - 2) + N.vnuk[g]
  : a === 1 && b === 1 ? N.bro[g] : a === 1 ? b === 2 ? N.uncle[g] : adj("двоюродн", g) + pra(b - 3) + N.ded[g] : b === 1 ? a === 2 ? N.neph[g] : adj(pra(a - 3) + "внучат", g) + N.neph[g]
  : a === b && a < 5 ? adj(["двоюродн", "троюродн", "четвероюродн"][a - 2], g) + N.bro[g] : b - a === 1 && a === 2 ? adj("двоюродн", g) + N.uncle[g] : a - b === 1 && b === 2 ? adj("двоюродн", g) + N.neph[g] : ["дальний ", "дальняя ", "дальние "][g] + N.far[g];
export function kinship(t, pos, gender) {
  const un = on(t.unions, pos), kids = on(t.children, pos);
  const parents = id => { const k = kids.find(k => k.id === id && !k.adopted); return k ? [k.a, k.b].filter(Boolean) : []; };
  const up = id => { const m = new Map([[id, 0]]), q = [id]; while (q.length) { const c = q.shift(); for (const p of parents(c)) if (!m.has(p)) { m.set(p, m.get(c) + 1); q.push(p); } } return m; };
  const mates = id => un.filter(u => u.a === id || u.b === id).map(u => u.a === id ? u.b : u.a);
  const one = (a, b) => { // кем a приходится b
    const out = [], u = un.find(u => (u.a === a && u.b === b) || (u.a === b && u.b === a)); if (u) out.push(N[u.wed ? "wed" : "love"][gender(a)]);
    const A = up(a), B = up(b); let best = null; for (const [id, d] of A) if (B.has(id) && (!best || d + B.get(id) < best[0] + best[1])) best = [d, B.get(id), id];
    if (best) { let s = term(best[0], best[1], gender(a)); if (best[0] === 1 && best[1] === 1) { const c = parents(a).filter(p => parents(b).includes(p)); if (c.length === 1) s += gender(c[0]) ? " по матери" : " по отцу"; } out.push(s); }
    const ad = kids.find(k => k.adopted && ((k.id === a && [k.a, k.b].includes(b)) || (k.id === b && [k.a, k.b].includes(a)))); if (ad) out.push(ad.id === a ? ["приёмный сын", "приёмная дочь"][gender(a)] : ["приёмный отец", "приёмная мать"][gender(a)]);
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
