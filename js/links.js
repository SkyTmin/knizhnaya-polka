// Связи: один герой в центре, вокруг все его люди по цветным лучам. Внуки висят на детях, а от любого соседа можно раскрыть ветку дальше.
import { heart } from "./tree.js";
import { t as $t, glue } from "./say.js";
const calm = matchMedia("(prefers-reduced-motion:reduce)");
const BASE = {
  kin: [$t("родня"), $t("Кто кому родня")], love: [$t("любовь"), $t("Кто кого любит")], friend: [$t("дружба"), $t("Кто с кем дружит и о ком заботится")],
  power: [$t("власть"), $t("Кто кем командует")], plan: [$t("расчёт"), $t("Кто на кого имеет виды")], foe: [$t("вражда"), $t("Кто с кем враждует")],
};
const PATH0 = { kin: "M-7.5 .5L0 -7L7.5 .5H5V7H1.8V2.6H-1.8V7H-5V.5Z", friend: "M-4 -1.2A3 3 0 1 1 -4 -7.2A3 3 0 0 1 -4 -1.2ZM4 -1.2A3 3 0 1 1 4 -7.2A3 3 0 0 1 4 -1.2ZM-9 6.6Q-9 .2 -4 .2Q-.9 .2 0 2.6Q.9 .2 4 .2Q9 .2 9 6.6Z", foe: "M2.6 -8.4L-6 1.4H-.8L-2.6 8.4L6 -1.4H.8Z", power: "M-8 6V-4.6L-3.9 -.6L0 -7L3.9 -.6L8 -4.6V6Z", plan: "M0 -7.6A7.6 7.6 0 1 1 0 7.6A7.6 7.6 0 0 1 0 -7.6ZM0 -4.6A4.6 4.6 0 1 0 0 4.6A4.6 4.6 0 0 0 0 -4.6ZM0 -2.1A2.1 2.1 0 1 1 0 2.1A2.1 2.1 0 0 1 0 -2.1Z" };
export const KINDS = { ...BASE };
const PATH = { ...PATH0 };
export function useKinds(own = {}) { // у книги могут быть свои виды связей и свои слова для общих: {вид: [на кнопке, заголовок, рисунок]}
  for (const o of [KINDS, PATH]) for (const k in o) delete o[k]; Object.assign(KINDS, BASE); Object.assign(PATH, PATH0);
  for (const [k, [word, title, art]] of Object.entries(own || {})) { KINDS[k] = [word, title]; if (art) PATH[k] = art; }
}
export const icon = k => k === "love" ? heart(true) : `<path fill-rule="evenodd" d="${PATH[k]}"/>`;

const pen = document.createElement("canvas").getContext("2d");
export const wide = (s, px) => { pen.font = `600 ${px}px "Golos Text",sans-serif`; return pen.measureText(s).width; };
export function label(words) { // имя не больше чем в две строки, как можно уже
  if (words.length < 3) return words;
  const g = glue(); return [[words[0], words.slice(1).join(g)], [words.slice(0, 2).join(g), words.slice(2).join(g)]].sort((a, b) => Math.max(...a.map(x => x.length)) - Math.max(...b.map(x => x.length)))[0];
}

/* ---------- Герой в центре: подбираем самые крупные портреты, при которых никто никого не задевает ---------- */
function curve(a, b, p) { // точки сплюснутого круга через равные промежутки
  const q = [], n = 144; for (let i = 0; i <= n; i++) { const t = i / n * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); q.push([Math.sign(c) * Math.abs(c) ** (2 / p) * a, Math.sign(s) * Math.abs(s) ** (2 / p) * b]); }
  const len = [0]; for (let i = 1; i <= n; i++) len.push(len[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
  return f => { const d = (f - Math.floor(f)) * len[n]; let i = 1; while (len[i] < d) i++; const k = (d - len[i - 1]) / (len[i] - len[i - 1] || 1); return [q[i - 1][0] + (q[i][0] - q[i - 1][0]) * k, q[i - 1][1] + (q[i][1] - q[i - 1][1]) * k]; };
}
const cross = (x, y, b) => { let t0 = 0, t1 = 1; for (const [d, lo, hi] of [[x, b[0], b[1]], [y, b[2], b[3]]]) { if (Math.abs(d) < 1e-6) { if (lo > 0 || hi < 0) return false; } else { const p = lo / d, q = hi / d; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } } return t0 < t1; };
export function orbit(items, mid, W0, H0) { // items: [{w ширина имени, lines}] в порядке по видам связей; начало координат в центре портрета героя
  const n = items.length, LINE = 14;
  for (let grow = 1; grow < 4; grow *= 1.1) for (const r of [38, 34, 30, 27, 24, 21, 19]) {
    const W = W0 * grow, H = H0 * grow, R = Math.round(r * 1.22 + (n > 12 ? 4 : 8)), bw = items.map(i => Math.max(2 * r, i.w) + 5), bh = items.map(i => 2 * r + 9 + i.lines * LINE + (i.role ? 14 : 0)), mw = Math.max(...bw), mh = Math.max(...bh), ch = 2 * R + 6 + mid.lines * 16, up = (ch - 2 * R) / 2;
    const a = Math.min((W - mw) / 2, 130 + n * 15), b = Math.min((H - mh) / 2, 120 + n * 13); if ((r > 27 && a - R - r < 60) || a < R + 20 || b < 10 || bw.reduce((s, w, i) => s + w * bh[i], 0) * 1.12 > W * H) continue; // заведомо не влезут, не тратим время
    const hub = [-Math.max(R, mid.w / 2) - 5, Math.max(R, mid.w / 2) + 5, -ch / 2 - 4, ch / 2 + 3], inner = n < 7 ? [0] : [...new Set([0, .28, .36, .44].map(f => Math.round(n * f)))]; let best = null;
    for (const n1 of inner) for (const p of n < 6 ? [2] : [2, 2.7, 3.8]) for (const s of n1 ? [.5, .6, .7] : [0]) {
      const out = curve(a, b, p), ins = n1 && curve(a * s, b * s, 2);
      for (let o = 0; o < 6; o++) for (let o1 = 0; o1 < (n1 ? 3 : 1); o1++) {
        const c = []; for (let i = 0; i < n - n1; i++) c.push(out((i + o / 6) / (n - n1))); for (let i = 0; i < n1; i++) c.push(ins((i + o / 6 + o1 / 3) / n1));
        const turn = ([x, y]) => { const t = Math.atan2(y, x) + Math.PI * .75; return t < 0 ? t + 2 * Math.PI : t; }; c.sort((x, y) => turn(x) - turn(y));
        const box = c.map(([x, y], i) => [x - bw[i] / 2, x + bw[i] / 2, y - bh[i] / 2, y + bh[i] / 2]); let ok = true, gap = 60;
        const apart = (u, v) => Math.max(u[0] - v[1], v[0] - u[1], u[2] - v[3], v[2] - u[3]);
        for (let i = 0; ok && i < n; i++) { const h = apart(box[i], hub); if (h < 0) ok = false; gap = Math.min(gap, h); for (let j = 0; ok && j < i; j++) { const g = apart(box[i], box[j]); if (g < 0) ok = false; else gap = Math.min(gap, g); } }
        if (!ok) continue;
        const pts = c.map(([x, y], i) => [x, y - (bh[i] - 2 * r) / 2 + 3 + up]); let hits = 0;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (i !== j && cross(...pts[i], [box[j][0] + 5, box[j][1] - 5, box[j][2] + up + 3, box[j][3] + up - 5])) hits++;
        const score = hits * 40 - gap; if (!best || score < best.score) best = { score, pts, hits };
      }
    }
    if (best) return { r, R, pts: best.pts, hits: best.hits, box: { x: -W / 2, y: -H / 2 + up, w: W, h: H } };
  }
}
const apart = (u, v) => Math.max(u[0] - v[1], v[0] - u[1], u[2] - v[3], v[2] - u[3]);
export function branches(items, mid, W0, H0) { // то же, но у части людей есть up (номер того, на ком они висят): такие стоят снаружи, а их родитель между ними и героем
  const n = items.length, LINE = 14, kids = items.map((_, i) => items.flatMap((m, j) => m.up === i ? [j] : [])), free = items.flatMap((m, i) => m.up == null && !kids[i].length ? [i] : []);
  for (let grow = 1; grow < 5; grow *= 1.1) for (const r of [38, 34, 30, 27, 24, 21, 19]) {
    const W = W0 * grow, H = H0 * grow, R = Math.round(r * 1.22 + (n > 12 ? 4 : 8)), bw = items.map(i => Math.max(2 * r, i.w) + 5), bh = items.map(i => 2 * r + 9 + i.lines * LINE + (i.role ? 14 : 0)), mw = Math.max(...bw), mh = Math.max(...bh), ch = 2 * R + 6 + mid.lines * 16, up = (ch - 2 * R) / 2;
    const a = Math.min((W - mw) / 2, 170 + n * 15), b = Math.min((H - mh) / 2, 150 + n * 13); if (a < R + 2 * r + 30 || b < 10 || bw.reduce((s, w, i) => s + w * bh[i], 0) * 1.15 > W * H) continue;
    const hub = [-Math.max(R, mid.w / 2) - 5, Math.max(R, mid.w / 2) + 5, -ch / 2 - 4, ch / 2 + 3]; let best = null;
    for (const part of free.length > 3 ? [0, .3, .5] : [0]) {
      const x = Math.round(free.length * part), near = new Set(Array.from({ length: x }, (_, i) => free[Math.floor((i + .5) * free.length / x)])), f = []; let N = 0;
      items.forEach((m, i) => { if (!kids[i].length) f[i] = near.has(i) ? N - .5 : N++; }); kids.forEach((l, i) => { if (l.length) f[i] = l.reduce((s, j) => s + f[j], 0) / l.length; });
      for (const p of [2, 2.7, 3.8]) { const out = curve(a, b, p); for (let o = 0; o < N * 2; o++) for (const s of [.48, .56, .64]) {
        const c = items.map((_, i) => { const q = out((f[i] + o / 2) / N), z = kids[i].length || near.has(i) ? s : 1; return [q[0] * z, q[1] * z]; }), box = []; let ok = true, gap = 60;
        for (let i = 0; ok && i < n; i++) { const [x, y] = c[i]; box[i] = [x - bw[i] / 2, x + bw[i] / 2, y - bh[i] / 2, y + bh[i] / 2]; const h = apart(box[i], hub); if (h < 0) ok = false; gap = Math.min(gap, h); for (let j = 0; ok && j < i; j++) { const g = apart(box[i], box[j]); if (g < 0) ok = false; else gap = Math.min(gap, g); } }
        if (!ok) continue;
        const pts = c.map(([x, y], i) => [x, y - (bh[i] - 2 * r) / 2 + 3 + up]); let hits = 0;
        for (let i = 0; i < n; i++) { const u = items[i].up, [x0, y0] = u == null ? [0, 0] : pts[u]; for (let j = 0; j < n; j++) if (i !== j && j !== u && cross(pts[i][0] - x0, pts[i][1] - y0, [box[j][0] + 5 - x0, box[j][1] - 5 - x0, box[j][2] + up + 3 - y0, box[j][3] + up - 5 - y0])) hits++; }
        const score = hits * 40 - gap - (o === Math.round(N * 1.25) ? 4 : 0); if (!best || score < best.score) best = { score, pts, hits };
      } }
    }
    if (best) return { r, R, pts: best.pts, hits: best.hits, box: { x: -W / 2, y: -H / 2 + up, w: W, h: H } };
  }
}
function seat(w, a, b, to, avoid) { // место для слова на линии от a к b: ближе к b, но чтобы ни на кого не наехать; ответ: отступ от края b или 0
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, last = d - a.r - b.r - (to === a.key ? 17 : 7) - w / 2;
  for (let out = (to === b.key ? 17 : 7) + w / 2; out <= last; out += 6) {
    const t = d - b.r - out, q = []; for (let k = -w / 2; k <= w / 2 + 1; k += w / 6) { const x = a.x + dx / d * (t + k), y = a.y + dy / d * (t + k); q.push([x - 8, x + 8, y - 8, y + 8]); }
    if (avoid.every(u => q.every(v => apart(u, v) >= 0))) return { out, q };
  }
  return null;
}
function spread(m, from, w, h, r, n, walls) { // раскрыть небольшую ветку: n мест позади m, дальше от того, откуда пришли; не влезли, значит false
  const way = Math.atan2(m.y - from.y, m.x - from.x), c = [], got = [], top = r + 5, box = (x, y) => [x - w / 2, x + w / 2, y - top, y - top + h];
  for (let q = m.r + r + 46; q < 240; q += 14) for (let t = 0; t < 1.75; t += Math.max(.04, 15 / q)) for (const s of t ? [1, -1] : [1]) c.push([q * (1 + t * t * .22), q, t * s]);
  c.sort((a, b) => a[0] - b[0]);
  for (const [, q, t] of c) {
    if (got.length === n) break; const x = m.x + Math.cos(way + t) * q, y = m.y + Math.sin(way + t) * q, b = box(x, y), slim = u => [u[0] + 4 - m.x, u[1] - 4 - m.x, u[2] + 3 - m.y, u[3] - 3 - m.y];
    if (walls.some(u => apart(u, b) < 6) || got.some(g => apart(g.b, b) < 5) || walls.some(u => u !== m.wall && cross(x - m.x, y - m.y, slim(u))) || got.some(g => cross(x - m.x, y - m.y, slim(g.b)) || cross(g.x - m.x, g.y - m.y, slim(b)))) continue;
    got.push({ x, y, t, b });
  }
  return got.length === n && got.sort((a, b) => a.t - b.t);
}
/* ---------- Сцена: портреты не исчезают, а перелетают на новые места ---------- */
export function stage(cam, o) { // o: person(id) => {html, name, words, fresh}, from: где на экране герои стояли в прошлый раз, view(box): какой будет камера
  cam.innerHTML = '<clipPath id="disc"><circle r="37"/></clipPath><g class="back"></g><g class="lines"></g><g class="heroes"></g><g class="marks"></g>';
  const [back, lines, heroes, marks] = ["back", "lines", "heroes", "marks"].map(c => cam.querySelector("." + c)), all = new Map(); let raf = 0, edges = [], plan = null; const stars = new Map();
  const paint = m => { m.g.setAttribute("transform", `translate(${m.x.toFixed(1)} ${m.y.toFixed(1)})`); m.in.setAttribute("transform", `scale(${(m.r / 40).toFixed(3)})`); m.g.style.opacity = m.o === 1 ? "" : m.o; };
  const road = (k, a, b) => { // вражда рисуется зигзагом, остальное ровной линией
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, u = [dx / d, dy / d], s = Math.min(a.r, d / 2), e = Math.max(s, d - b.r), P = (t, q = 0) => `${(a.x + u[0] * t - u[1] * q).toFixed(1)} ${(a.y + u[1] * t + u[0] * q).toFixed(1)}`;
    if (k !== "foe" || e - s < 14) return `M${P(s)}L${P(e)}`;
    const n = Math.max(2, Math.round((e - s) / 11)); let p = `M${P(s)}`; for (let i = 1; i < n; i++) p += `L${P(s + (e - s) * i / n, i % 2 ? 4.5 : -4.5)}`; return p + `L${P(e)}`;
  };
  const trace = () => { for (const e of edges) {
    const a = all.get(e.a), b = all.get(e.b), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, far = d - a.r - b.r > 14, cut = m => e.to === m.key && far ? { x: m.x, y: m.y, r: m.r + 10 } : m, way = road(e.type, cut(a), cut(b)); e.el.setAttribute("d", way); e.glow.setAttribute("d", way);
    if (e.to) { const s = e.to === b.key ? 1 : -1, t = s > 0 ? d - b.r - 1 : a.r + 1; e.arr.setAttribute("transform", `matrix(${ux * s} ${uy * s} ${-uy * s} ${ux * s} ${a.x + ux * t} ${a.y + uy * t})`); e.arr.style.opacity = far ? "" : 0; }
    if (e.along) { const s = ux < 0 ? -1 : 1, t = Math.max(a.r + 4, d - b.r - e.along); e.say.setAttribute("transform", `matrix(${ux * s} ${uy * s} ${-uy * s} ${ux * s} ${a.x + ux * t} ${a.y + uy * t})`); }
  } };
  function fly(ms = 720) {
    cancelAnimationFrame(raf); const t0 = performance.now(), l = [...all.values()]; for (const m of l) m.f = { x: m.x, y: m.y, r: m.r, o: m.o };
    const step = now => {
      const t = calm.matches ? 1 : Math.min(1, (now - t0) / ms); let more = false;
      for (const m of l) { const p = Math.min(1, Math.max(0, (t - m.wait) / (1 - m.wait || 1))), e = 1 - (1 - p) ** 3, back = m.to.o ? 1 + Math.sin(p * Math.PI) * .07 : 1; if (p < 1) more = true; for (const k of ["x", "y", "r", "o"]) m[k] = m.f[k] + (m.to[k] - m.f[k]) * (k === "o" ? Math.min(1, e * 1.4) : e); if (p < 1 && p > 0) m.r *= back; paint(m); }
      trace(); if (more) raf = requestAnimationFrame(step); else for (const m of l) if (!m.to.o) { m.g.remove(); all.delete(m.key); }
    };
    step(t0); if (!calm.matches) raf = requestAnimationFrame(step);
  }
  function cast(list, hub) { // list: {key,id,x,y,r,text}; кто был, перелетает, новые вылетают из того, на ком висят, лишние гаснут
    const keep = new Set(list.map(m => m.key)), V = o.from && o.view(plan.box); let i = 0;
    for (const t of list) if (!all.has(t.key)) { const m = [...all.values()].find(m => m.id === t.id && !keep.has(m.key) && m.to?.o); if (m) { all.delete(m.key); m.key = t.key; m.g.dataset.id = t.key; m.g.classList.remove("gone"); all.set(t.key, m); } }
    for (const m of all.values()) if (!keep.has(m.key)) { const d = Math.hypot(m.x, m.y) || 1; m.to = { x: m.x + m.x / d * 60, y: m.y + m.y / d * 60, r: m.r * .5, o: 0 }; m.wait = 0; m.g.classList.add("gone"); }
    for (const t of list) {
      let m = all.get(t.key); const p = o.person(t.id), was = o.from?.get(t.key), old = was && { x: (was.x - V.x) / V.k, y: (was.y - V.y) / V.k, r: was.r / V.k };
      if (!m) { const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.dataset.id = t.key; g.setAttribute("tabindex", 0); g.setAttribute("role", "button"); g.setAttribute("aria-label", p.name); g.innerHTML = `<g class="in"><circle class="hit" r="46"/>${p.html}<circle class="ring" r="40"/><circle class="fresh" cx="-28" cy="-29" r="8"/></g><text></text>`; m = { key: t.key, id: t.id, g, in: g.firstChild, x: old?.x ?? t.sx ?? 0, y: old?.y ?? t.sy ?? 0, r: old?.r ?? 4, o: old ? 1 : 0 }; all.set(t.key, m); }
      m.g.setAttribute("class", `mn${t.key === hub ? " hub" : ""}${t.fresh ? " isnew" : ""}`); m.g.style.setProperty("--k", t.kind ? `var(--${t.kind})` : "var(--line2)"); m.to = { x: t.x, y: t.y, r: t.r, o: 1 }; m.wait = t.key === hub ? 0 : Math.min(.4, i++ * .022);
      const tx = m.g.lastChild; tx.setAttribute("y", t.r + 3); tx.setAttribute("text-anchor", "middle"); tx.innerHTML = t.text.map(s => `<tspan x="0" dy="1.06em">${s}</tspan>`).join("") + (t.role ? `<tspan class="role" x="0" dy="1.12em">${t.role}</tspan>` : ""); heroes.append(m.g);
    }
    o.from = null; if (hub) heroes.append(all.get(hub).g);
  }
  const wire = list => { lines.innerHTML = list.map(l => `<g class="wire" style="--k:var(--${l.type})"><path class="glow ${l.type}"/><path class="tie ${l.type}"/><path class="arr" d="${l.to ? "M0 0L-13 -7.5L-10 0L-13 7.5Z" : ""}"/><text class="word" y="4">${l.along ? l.word : ""}</text></g>`).join(""); edges = list.map((l, i) => { const [glow, el, arr, say] = lines.children[i].children; return { ...l, box: lines.children[i], glow, el, arr, say }; }); };
  const px = s => Math.max(...s.map(t => wide(t, 13))), nm = s => o.person(s.id).words;
  const wall = (m, under) => { const w = Math.max(m.r, px(m.text) / 2, under ? wide(m.word, 12.5) / 2 : 0) + 2; return [m.x - w, m.x + w, m.y - m.r - 2, m.y + m.r + 4 + m.text.length * 14 + (under ? 14 : 0)]; };
  const show = () => { const l = [...plan.node.values()].filter(m => m.up); cast([plan.hub, ...l.map(m => { const p = all.get(m.up) || all.get(plan.hub.key); return { ...m, sx: p?.x, sy: p?.y }; })], plan.hub.key); wire(l.map(m => ({ a: m.up, b: m.key, type: m.type, word: m.word, to: m.to, along: m.along }))); fly(); };
  return {
    all, get box() { return plan.box; },
    hero(id, sats, W, H, prefer) { // sats: [{id, type, word, to, fresh, up}] сгруппированы по виду, up: на ком висит; word пишем вдоль линии, а если не влезает, то под именем
      stars.clear(); const me = o.person(id).words, some = sats.some(s => s.up), at = i => sats.findIndex(s => s.id === i);
      const fit = role => (some ? branches : orbit)(sats.map(s => ({ w: Math.max(px(nm(s)), role ? wide(s.word, 12.5) : 0), lines: nm(s).length, role, up: s.up ? at(s.up) : null })), { w: Math.max(...me.map(t => wide(t, 15))), lines: me.length }, W, H), high = L => 13 * Math.min(W / L.box.w, H / L.box.h);
      let L = fit(true), short = false; if (high(L) < 9.5) { const T = fit(false); if (high(T) > high(L)) { L = T; short = true; } } // в тесноте имена важнее: слова только там, где легли на линию
      const heart = Math.max(L.R, ...me.map(t => wide(t, 15) / 2)), hub = { key: id, id, x: 0, y: 0, r: L.R, text: me, wall: [-heart - 2, heart + 2, -L.R - 2, L.R + 5 + me.length * 16] };
      const base = sats.map((s, i) => ({ ...s, key: s.id, x: L.pts[i][0], y: L.pts[i][1], r: L.r, text: nm(s), kind: s.type, up: s.up || id })), node = new Map([hub, ...base].map(m => [m.key, m]));
      for (const m of base) m.wall = wall(m, !short);
      const taken = []; for (const m of base) { const q = seat(wide(m.word, 12.5), node.get(m.up), m, m.to, [hub.wall, ...base.map(b => b === m ? wall(m, false) : b.wall), ...taken]); if (q) { m.along = q.out; taken.push(...q.q); m.wall = wall(m, false); } else if (!short) m.role = m.word; }
      plan = { box: L.box, hits: L.hits, r: L.r, hub, base, node, fans: [] };
      // лучи: границу проводим посередине между крайними людьми соседних видов
      const edge = base.filter(m => !base.some(b => b.up === m.key)), kindOf = m => m.up === id ? m.type : node.get(m.up).type, ang = edge.map(m => Math.atan2(m.y, m.x)), n = edge.length, halfway = (i, j) => { let d = ang[j] - ang[i]; while (d <= 0) d += 2 * Math.PI; return ang[i] + d / 2; };
      const sec = []; edge.forEach((m, i) => { if (sec.at(-1)?.type !== kindOf(m)) sec.push({ type: kindOf(m), i, j: i }); sec.at(-1).j = i; });
      let rays = "", tags = ""; const busy = [hub.wall, ...base.map(m => m.wall), ...taken];
      for (const s of sec) {
        const one = sec.length === 1, a0 = one ? 0 : halfway((s.i + n - 1) % n, s.i), a1 = one ? 2 * Math.PI : (() => { let e = halfway(s.j, (s.j + 1) % n); while (e <= a0) e += 2 * Math.PI; return e; })(), far = 4000, q = []; for (let i = 0; i <= 24; i++) { const a = a0 + (a1 - a0) * i / 24; q.push(`${(Math.cos(a) * far).toFixed(0)} ${(Math.sin(a) * far).toFixed(0)}`); }
        rays += `<path class="ray ${s.type}" d="M${one ? "" : "0 0L"}${q.join("L")}Z"/>`;
        // значок вида связи ищет свободное место внутри своего луча: сначала со словом, потом один
        const word = KINDS[s.type][0], free = (x, y, w) => { const b = [x - w, x + w, y - 14, y + 14]; return busy.every(u => apart(u, b) >= 0) && x - w > L.box.x && x + w < L.box.x + L.box.w && y - 14 > L.box.y && y + 14 < L.box.y + L.box.h; }; let at = null;
        const W2 = wide(word, 13) / 2 + 17; for (const w of [W2, 13]) { for (let d = L.R + 14; !at && d < Math.max(L.box.w, L.box.h) / 2; d += 5) for (const f of [.5, .4, .6, .3, .7, .2, .8]) { const a = a0 + (a1 - a0) * f, x = Math.cos(a) * d, y = Math.sin(a) * d; if (free(x, y, w)) { at = [x, y, w]; break; } } if (at) break; }
        if (at) { busy.push([at[0] - at[2] - 3, at[0] + at[2] + 3, at[1] - 16, at[1] + 16]); tags += `<g class="pin ${s.type}" transform="translate(${at[0]} ${at[1]})"><g class="pop">${at[2] > 13 ? `<rect x="${-at[2]}" y="-13" width="${at[2] * 2}" height="26" rx="13"/><g transform="translate(${-at[2] + 15} 0) scale(.82)">${icon(s.type)}</g><text x="${-at[2] + 27}" y="4.6">${word}</text>` : `<circle r="13"/><g transform="scale(.9)">${icon(s.type)}</g>`}</g></g>`; }
      }
      back.innerHTML = rays + `<circle class="halo" r="${L.R + 16}"/>`; marks.innerHTML = tags;
      if (prefer && prefer !== id && all.has(prefer)) { const m = all.get(prefer), old = all.get(id); all.delete(prefer); if (old) { old.key = "~" + id; all.delete(id); all.set(old.key, old); } m.key = id; m.g.dataset.id = id; all.set(id, m); } // в центр летит именно тот, на кого нажали
      show(); return high(L); // какой высоты выйдут подписи
    },
    get node() { return plan.node; }, get fans() { return plan.fans; },
    open(steps, W, H) { // steps: [{key, sats}]: раскрыть людей за каждым из этих героев по очереди; W и H: свободное место на экране
      const { hub, base, r } = plan; plan.node = new Map([hub, ...base].map(m => [m.key, m])); plan.fans = [];
      for (const { key, sats } of steps) {
        let m = plan.node.get(key); if (!m) break; const own = [...plan.node.values()].filter(b => b.up === key); for (const b of own) plan.node.delete(b.key); // кто уже висел на нём, встанет в его веер
        const from = plan.node.get(m.up), size = sats.map(s => ({ ...s, text: nm(s) })), w = Math.max(2 * r, ...size.map(s => Math.max(px(s.text), wide(s.word, 12.5)))) + 4, h = 2 * r + 23 + 14 * Math.max(1, ...size.map(s => s.text.length));
        let walls = [...plan.node.values()].map(b => b.wall), spots = sats.length < 8 && spread(m, from, w, h, r, sats.length, walls), rr = r;
        if (!spots) { // людей много: отодвигаем героя на свободное место и собираем вокруг него полный круг; одно место в круге оставляем под линию назад
          const back = Math.atan2(from.y - m.y, from.x - m.x), n = sats.length, turn = (back + Math.PI * 2.75) % (2 * Math.PI), at = Math.round(turn / 2 / Math.PI * (n + 1)) % (n + 1), order = Array.from({ length: n + 1 }, (_, i) => (i - at + n + 1) % (n + 1) - 1); // -1: место под линию
          const L = stars.get(key) || orbit(order.map(i => i < 0 ? { w: 30, lines: 0 } : { w: Math.max(px(size[i].text), wide(size[i].word, 12.5)), lines: size[i].text.length, role: true }), { w: px(m.text), lines: m.text.length }, W, H); stars.set(key, L); const [gx, gy] = L.pts[at], g = Math.hypot(gx, gy); rr = L.r;
          const pts = []; order.forEach((i, k) => { if (i >= 0) pts[i] = L.pts[k]; }); const others = walls.filter(u => u !== m.wall); let d = L.R + from.r + 60, x, y, q = null, first = 0;
          for (; d < 6000; d += 20) { x = from.x - gx / g * d; y = from.y - gy / g * d; const b = [L.box.x + x + 8, L.box.x + L.box.w + x - 8, L.box.y + y + 4, L.box.y + L.box.h + y - 4]; if (first && d > first + 260) { d = first - 20; first = Infinity; continue; } if (!others.every(u => apart(u, b) >= 0)) continue;
            if (first === Infinity) break; first ||= d; q = seat(wide(m.word, 12.5), from, { ...m, x, y, r: L.R }, m.to, others); if (q) break; } // длинное слово не влезло на линию: отодвигаем ещё, под портретом ему тесно
          m = { ...m, star: true, x, y, r: L.R, role: "", along: 0 }; if (q) m.along = q.out; else m.role = m.word; m.wall = wall(m, !q); plan.node.set(key, m);
          walls = [...others, m.wall]; spots = pts.map(([px, py]) => ({ x: x + px, y: y + py }));
        }
        const fan = spots.map((p, i) => { const s = size[i], k = own.some(b => b.id === s.id) ? s.id : key + ">" + s.id; return { ...s, key: k, to: s.to === s.id ? k : s.to ? key : null, x: p.x, y: p.y, r: rr, kind: s.type, up: key, along: 0, role: s.word }; });
        for (const f of fan) f.wall = wall(f, true);
        const taken = []; for (const f of fan) { const q = seat(wide(f.word, 12.5), m, f, f.to, [...walls, ...fan.map(b => b === f ? wall(f, false) : b.wall), ...taken]); if (q) { f.along = q.out; f.role = ""; taken.push(...q.q); f.wall = wall(f, false); } plan.node.set(f.key, f); }
        plan.fans.push({ key, fan });
      }
      show();
    },
    light(path) { // path: ключи от центра до выбранного; горят они и люди последнего, остальные приглушены
      const on = path && new Set([plan.hub.key, ...path]); if (on) for (const k of [...on]) for (let m = plan.node.get(k); m?.up; m = plan.node.get(m.up)) on.add(m.up);
      const ids = on && new Set([...on, ...[...plan.node.values()].filter(m => m.up === path.at(-1)).map(m => m.key)]);
      for (const m of all.values()) { m.g.classList.toggle("off", !!ids && !ids.has(m.key)); m.g.classList.toggle("sel", !!on?.has(m.key)); }
      for (const e of edges) { const off = !!ids && !(ids.has(e.a) && ids.has(e.b)), hot = !!on && on.has(e.a) && on.has(e.b); for (const x of [e.box, e.el, e.glow]) { x.classList.toggle("off", off); x.classList.toggle("hot", hot); } }
      cam.classList.toggle("dim", !!ids);
    },
    drag(id, x, y) { // героя можно оттянуть, потом он сам вернётся на место
      const m = all.get(id); if (!m) return; cancelAnimationFrame(raf); for (const q of all.values()) { Object.assign(q, q.to); if (!q.o) { q.g.remove(); all.delete(q.key); } else paint(q); } m.x = x; m.y = y; paint(m); trace();
    },
    drop() { for (const m of all.values()) m.wait = 0; fly(420); },
    stop() { cancelAnimationFrame(raf); },
  };
}
