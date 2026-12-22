// Связи: один герой в центре, вокруг все его люди, разложенные по цветным лучам: родня, любовь, вражда…
import { heart } from "./tree.js";
const calm = matchMedia("(prefers-reduced-motion:reduce)");
export const KINDS = {
  kin: ["родня", "Кто кому родня"], love: ["любовь", "Кто кого любит"], friend: ["дружба", "Кто с кем дружит и о ком заботится"],
  power: ["власть", "Кто кем командует"], plan: ["расчёт", "Кто на кого имеет виды"], foe: ["вражда", "Кто с кем враждует"],
};
const PATH = { kin: "M-7.5 .5L0 -7L7.5 .5H5V7H1.8V2.6H-1.8V7H-5V.5Z", friend: "M-4 -1.2A3 3 0 1 1 -4 -7.2A3 3 0 0 1 -4 -1.2ZM4 -1.2A3 3 0 1 1 4 -7.2A3 3 0 0 1 4 -1.2ZM-9 6.6Q-9 .2 -4 .2Q-.9 .2 0 2.6Q.9 .2 4 .2Q9 .2 9 6.6Z", foe: "M2.6 -8.4L-6 1.4H-.8L-2.6 8.4L6 -1.4H.8Z", power: "M-8 6V-4.6L-3.9 -.6L0 -7L3.9 -.6L8 -4.6V6Z", plan: "M0 -7.6A7.6 7.6 0 1 1 0 7.6A7.6 7.6 0 0 1 0 -7.6ZM0 -4.6A4.6 4.6 0 1 0 0 4.6A4.6 4.6 0 0 0 0 -4.6ZM0 -2.1A2.1 2.1 0 1 1 0 2.1A2.1 2.1 0 0 1 0 -2.1Z" };
export const icon = k => k === "love" ? heart(true) : `<path fill-rule="evenodd" d="${PATH[k]}"/>`;

const pen = document.createElement("canvas").getContext("2d");
export const wide = (s, px) => { pen.font = `600 ${px}px "Golos Text",sans-serif`; return pen.measureText(s).width; };
export function label(words) { // имя не больше чем в две строки, как можно уже
  if (words.length < 3) return words;
  return [[words[0], words.slice(1).join(" ")], [words.slice(0, 2).join(" "), words.slice(2).join(" ")]].sort((a, b) => Math.max(...a.map(x => x.length)) - Math.max(...b.map(x => x.length)))[0];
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
/* ---------- Сцена: портреты не исчезают, а перелетают на новые места ---------- */
export function stage(cam, o) { // o: person(id) => {html, name, words, fresh}, from: где на экране герои стояли в прошлый раз, view(box): какой будет камера
  cam.innerHTML = '<clipPath id="disc"><circle r="37"/></clipPath><g class="back"></g><g class="lines"></g><g class="heroes"></g><g class="marks"></g>';
  const [back, lines, heroes, marks] = ["back", "lines", "heroes", "marks"].map(c => cam.querySelector("." + c)), all = new Map(); let raf = 0, edges = [], plan = null;
  const paint = m => { m.g.setAttribute("transform", `translate(${m.x.toFixed(1)} ${m.y.toFixed(1)})`); m.in.setAttribute("transform", `scale(${(m.r / 40).toFixed(3)})`); m.g.style.opacity = m.o === 1 ? "" : m.o; };
  const road = (k, a, b) => { // вражда рисуется зигзагом, остальное ровной линией
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, u = [dx / d, dy / d], s = Math.min(a.r, d / 2), e = Math.max(s, d - b.r), P = (t, q = 0) => `${(a.x + u[0] * t - u[1] * q).toFixed(1)} ${(a.y + u[1] * t + u[0] * q).toFixed(1)}`;
    if (k !== "foe" || e - s < 14) return `M${P(s)}L${P(e)}`;
    const n = Math.max(2, Math.round((e - s) / 11)); let p = `M${P(s)}`; for (let i = 1; i < n; i++) p += `L${P(s + (e - s) * i / n, i % 2 ? 4.5 : -4.5)}`; return p + `L${P(e)}`;
  };
  const trace = () => { for (const e of edges) {
    const a = all.get(e.a), b = all.get(e.b), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, far = d - a.r - b.r > 14, cut = m => e.to === m.id && far ? { x: m.x, y: m.y, r: m.r + 10 } : m, way = road(e.type, cut(a), cut(b)); e.el.setAttribute("d", way); e.glow.setAttribute("d", way);
    if (e.to) { const s = e.to === b.id ? 1 : -1, t = s > 0 ? d - b.r - 1 : a.r + 1; e.arr.setAttribute("transform", `matrix(${ux * s} ${uy * s} ${-uy * s} ${ux * s} ${a.x + ux * t} ${a.y + uy * t})`); e.arr.style.opacity = far ? "" : 0; }
    if (e.along) { const s = ux < 0 ? -1 : 1, t = Math.max(a.r + 4, d - b.r - e.along); e.say.setAttribute("transform", `matrix(${ux * s} ${uy * s} ${-uy * s} ${ux * s} ${a.x + ux * t} ${a.y + uy * t})`); }
  } };
  function fly(ms = 720) {
    cancelAnimationFrame(raf); const t0 = performance.now(), l = [...all.values()]; for (const m of l) m.f = { x: m.x, y: m.y, r: m.r, o: m.o };
    const step = now => {
      const t = calm.matches ? 1 : Math.min(1, (now - t0) / ms); let more = false;
      for (const m of l) { const p = Math.min(1, Math.max(0, (t - m.wait) / (1 - m.wait || 1))), e = 1 - (1 - p) ** 3, back = m.to.o ? 1 + Math.sin(p * Math.PI) * .07 : 1; if (p < 1) more = true; for (const k of ["x", "y", "r", "o"]) m[k] = m.f[k] + (m.to[k] - m.f[k]) * (k === "o" ? Math.min(1, e * 1.4) : e); if (p < 1 && p > 0) m.r *= back; paint(m); }
      trace(); if (more) raf = requestAnimationFrame(step); else for (const m of l) if (!m.to.o) { m.g.remove(); all.delete(m.id); }
    };
    step(t0); if (!calm.matches) raf = requestAnimationFrame(step);
  }
  function cast(list, hub) { // list: {id,x,y,r,text}; кто был, перелетает, новые вылетают из центра, лишние гаснут
    const keep = new Set(list.map(m => m.id)), V = o.from && o.view(plan.box); let i = 0;
    for (const m of all.values()) if (!keep.has(m.id)) { const d = Math.hypot(m.x, m.y) || 1; m.to = { x: m.x + m.x / d * 60, y: m.y + m.y / d * 60, r: m.r * .5, o: 0 }; m.wait = 0; m.g.classList.add("gone"); }
    for (const t of list) {
      let m = all.get(t.id); const p = o.person(t.id), was = o.from?.get(t.id), old = was && { x: (was.x - V.x) / V.k, y: (was.y - V.y) / V.k, r: was.r / V.k };
      if (!m) { const g = document.createElementNS("http://www.w3.org/2000/svg", "g"); g.dataset.id = t.id; g.setAttribute("tabindex", 0); g.setAttribute("role", "button"); g.setAttribute("aria-label", p.name); g.innerHTML = `<g class="in"><circle class="hit" r="46"/>${p.html}<circle class="ring" r="40"/><circle class="fresh" cx="-28" cy="-29" r="8"/></g><text></text>`; m = { id: t.id, g, in: g.firstChild, x: old?.x ?? t.sx ?? 0, y: old?.y ?? t.sy ?? 0, r: old?.r ?? 4, o: old ? 1 : 0 }; all.set(t.id, m); }
      m.g.setAttribute("class", `mn${t.id === hub ? " hub" : ""}${t.fresh ? " isnew" : ""}`); m.g.style.setProperty("--k", t.kind ? `var(--${t.kind})` : "var(--line2)"); m.to = { x: t.x, y: t.y, r: t.r, o: 1 }; m.wait = t.id === hub ? 0 : Math.min(.4, i++ * .022);
      const tx = m.g.lastChild; tx.setAttribute("y", t.r + 3); tx.setAttribute("text-anchor", "middle"); tx.innerHTML = t.text.map(s => `<tspan x="0" dy="1.06em">${s}</tspan>`).join("") + (t.role ? `<tspan class="role" x="0" dy="1.12em">${t.role}</tspan>` : ""); heroes.append(m.g);
    }
    o.from = null; if (hub) heroes.append(all.get(hub).g);
  }
  const wire = list => { lines.innerHTML = list.map(l => `<g class="wire" style="--k:var(--${l.type})"><path class="glow ${l.type}"/><path class="tie ${l.type}"/><path class="arr" d="${l.to ? "M0 0L-13 -7.5L-10 0L-13 7.5Z" : ""}"/><text class="word" y="4">${l.along ? l.word : ""}</text></g>`).join(""); edges = list.map((l, i) => { const [glow, el, arr, say] = lines.children[i].children; return { ...l, box: lines.children[i], glow, el, arr, say }; }); };
  return {
    all, get box() { return plan.box; },
    hero(id, sats, W, H) { // sats: [{id, type, word, to, fresh}] сгруппированы по виду; word пишем вдоль линии, а если не влезает, то под именем
      const px = s => Math.max(...s.map(t => wide(t, 13))), nm = s => o.person(s.id).words, me = o.person(id).words, fit = role => orbit(sats.map(s => ({ w: Math.max(px(nm(s)), role ? wide(s.word, 12.5) : 0), lines: nm(s).length, role })), { w: Math.max(...me.map(t => wide(t, 15))), lines: me.length }, W, H), high = L => 13 * Math.min(W / L.box.w, H / L.box.h);
      let L = fit(true), short = false; if (high(L) < 9.5) { const T = fit(false); if (high(T) > high(L)) { L = T; short = true; } } // в тесноте имена важнее: слова только там, где легли на линию
      plan = { box: L.box, hits: L.hits, r: L.r }; const ang = L.pts.map(([x, y]) => Math.atan2(y, x)), n = sats.length, halfway = (i, j) => { let d = ang[j] - ang[i]; while (d <= 0) d += 2 * Math.PI; return ang[i] + d / 2; };
      const base = L.pts.map(([x, y], i) => { const w = Math.max(L.r, px(nm(sats[i])) / 2); return [x - w, x + w, y - L.r - 2, y + L.r + 4 + nm(sats[i]).length * 14]; }), taken = [], roomy = base.map((b, i) => { const [x] = L.pts[i], w = short ? 0 : wide(sats[i].word, 12.5) / 2; return [Math.min(b[0], x - w), Math.max(b[1], x + w), b[2], b[3] + (short ? 0 : 14)]; });
      const along = sats.map((s, i) => { // слово ложится на линию, если там хватает места и оно ни на кого не наезжает
        const [x, y] = L.pts[i], d = Math.hypot(x, y), w = wide(s.word, 12.5), last = d - L.R - L.r - (s.to === id ? 17 : 7) - w / 2, mine = Math.max(L.R, ...me.map(t => wide(t, 15) / 2));
        for (let out = (s.to === s.id ? 17 : 7) + w / 2; out <= last; out += 6) {
          const t = d - L.r - out, q = []; for (let k = -w / 2; k <= w / 2 + 1; k += w / 6) { const X = x / d * (t + k), Y = y / d * (t + k); q.push([X - 8, X + 8, Y - 8, Y + 8]); }
          const off = u => q.every(b => b[0] >= u[1] || b[1] <= u[0] || b[2] >= u[3] || b[3] <= u[2]); if (roomy.every((u, j) => off(j === i ? base[i] : u)) && taken.every(off) && off([-mine, mine, -L.R, L.R + 5 + me.length * 16])) { taken.push(...q); return out; }
        }
        return 0;
      });
      const sec = []; sats.forEach((s, i) => { if (sec.at(-1)?.type !== s.type) sec.push({ type: s.type, i, j: i }); sec.at(-1).j = i; });
      const boxes = L.pts.map(([x, y], i) => { const under = !along[i] && !short, w = Math.max(L.r, px(nm(sats[i])) / 2, under ? wide(sats[i].word, 12.5) / 2 : 0) + 2; return [x - w, x + w, y - L.r - 2, y + L.r + 4 + nm(sats[i]).length * 14 + (under ? 14 : 0)]; }), mw = Math.max(L.R, ...me.map(t => wide(t, 15) / 2)) + 2; boxes.push([-mw, mw, -L.R - 2, L.R + 5 + me.length * 16]);
      let rays = "", tags = ""; const busy = [...boxes, ...taken];
      for (const s of sec) {
        const one = sec.length === 1, a0 = one ? 0 : halfway((s.i + n - 1) % n, s.i), a1 = one ? 2 * Math.PI : (() => { let e = halfway(s.j, (s.j + 1) % n); while (e <= a0) e += 2 * Math.PI; return e; })(), far = 4000, q = []; for (let i = 0; i <= 24; i++) { const a = a0 + (a1 - a0) * i / 24; q.push(`${(Math.cos(a) * far).toFixed(0)} ${(Math.sin(a) * far).toFixed(0)}`); }
        rays += `<path class="ray ${s.type}" d="M${one ? "" : "0 0L"}${q.join("L")}Z"/>`;
        // значок вида связи ищет свободное место внутри своего луча: сначала со словом, потом один
        const word = KINDS[s.type][0], free = (x, y, w) => { const b = [x - w, x + w, y - 14, y + 14]; return busy.every(u => b[0] >= u[1] || b[1] <= u[0] || b[2] >= u[3] || b[3] <= u[2]) && x - w > L.box.x && x + w < L.box.x + L.box.w && y - 14 > L.box.y && y + 14 < L.box.y + L.box.h; }; let at = null;
        const W2 = wide(word, 13) / 2 + 17; for (const w of [W2, 13]) { for (let d = L.R + 14; !at && d < Math.max(L.box.w, L.box.h) / 2; d += 5) for (const f of [.5, .4, .6, .3, .7, .2, .8]) { const a = a0 + (a1 - a0) * f, x = Math.cos(a) * d, y = Math.sin(a) * d; if (free(x, y, w)) { at = [x, y, w]; break; } } if (at) break; }
        if (at) { busy.push([at[0] - at[2] - 3, at[0] + at[2] + 3, at[1] - 16, at[1] + 16]); tags += `<g class="pin ${s.type}" transform="translate(${at[0]} ${at[1]})"><g class="pop">${at[2] > 13 ? `<rect x="${-at[2]}" y="-13" width="${at[2] * 2}" height="26" rx="13"/><g transform="translate(${-at[2] + 15} 0) scale(.82)">${icon(s.type)}</g><text x="${-at[2] + 27}" y="4.6">${word}</text>` : `<circle r="13"/><g transform="scale(.9)">${icon(s.type)}</g>`}</g></g>`; }
      }
      back.innerHTML = rays + `<circle class="halo" r="${L.R + 16}"/>`;
      const spot = all.get(id) || { x: 0, y: 0 };
      wire(sats.map((s, i) => ({ a: id, b: s.id, type: s.type, word: s.word, to: s.to, along: along[i] }))); marks.innerHTML = tags;
      cast([{ id, x: 0, y: 0, r: L.R, text: me }, ...sats.map((s, i) => ({ id: s.id, x: L.pts[i][0], y: L.pts[i][1], r: L.r, text: nm(s), kind: s.type, role: along[i] || short ? "" : s.word, fresh: s.fresh, sx: spot.x, sy: spot.y }))], id); fly(); return high(L); // какой высоты выйдут подписи
    },
    light(ids, on) { // подсветить связь или героя с соседями
      for (const m of all.values()) { m.g.classList.toggle("off", !!ids && !ids.has(m.id)); m.g.classList.toggle("sel", !!on?.includes(m.id)); }
      for (const e of edges) { const hot = !!ids && (on.length === 2 ? on.includes(e.a) && on.includes(e.b) : on.includes(e.a) || on.includes(e.b)); for (const x of [e.box, e.el, e.glow]) { x.classList.toggle("off", !!ids && !hot); x.classList.toggle("hot", hot); } }
      cam.classList.toggle("dim", !!ids);
    },
    drag(id, x, y) { // героя можно оттянуть, потом он сам вернётся на место
      const m = all.get(id); if (!m) return; cancelAnimationFrame(raf); for (const q of all.values()) { Object.assign(q, q.to); if (!q.o) { q.g.remove(); all.delete(q.id); } else paint(q); } m.x = x; m.y = y; paint(m); trace();
    },
    drop() { for (const m of all.values()) m.wait = 0; fly(420); },
    stop() { cancelAnimationFrame(raf); },
  };
}
