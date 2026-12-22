// Карта: двигать пальцем, щипок и колесо меняют масштаб, двойное нажатие приближает, героя можно оттащить.
const calm = matchMedia("(prefers-reduced-motion:reduce)"), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function mount(svg, o) { // o: bounds() размеры рисунка, inset() закрытые полосы сверху и снизу, focus куда смотреть, view прошлый вид, onTap, onDrag, onDrop, onView
  const cam = svg.querySelector(".cam"), stop = new AbortController(), on = (el, t, f, x) => el.addEventListener(t, f, { signal: stop.signal, ...x }), pts = new Map();
  let v = o.view ? { ...o.view } : null, touched = !!o.view, press = null, pinch = null, raf = 0, tap = null, trail = [];
  const free = () => { const r = svg.getBoundingClientRect(), i = o.inset(); return { w: r.width, h: Math.max(120, r.height - i.top - i.bottom), top: i.top }; };
  const fitK = () => { const f = free(), b = o.bounds(); return Math.min(f.w / b.w, f.h / b.h); };
  const lim = k => clamp(k, Math.min(.35, fitK() * .8), 2.6);
  const show = () => { cam.setAttribute("transform", `translate(${v.x} ${v.y}) scale(${v.k})`); o.onView?.(v); };
  const still = () => cancelAnimationFrame(raf);
  function glide(to, ms = 380) {
    still(); if (calm.matches || !v) { v = to; return show(); }
    const a = { ...v }, t0 = performance.now();
    const step = t => { const p = clamp((t - t0) / ms, 0, 1), e = 1 - (1 - p) ** 3; v = { x: a.x + (to.x - a.x) * e, y: a.y + (to.y - a.y) * e, k: a.k + (to.k - a.k) * e }; show(); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }
  const centre = (x, y, k) => { const f = free(); return { k, x: f.w / 2 - x * k, y: f.top + f.h / 2 - y * k }; };
  const whole = () => { const b = o.bounds(); return centre(b.x + b.w / 2, b.y + b.h / 2, Math.min(fitK(), 1.2)); };
  function home() { // помещается и читается: показываем всё, иначе крупно у нужного героя, не уезжая за край
    if (fitK() >= .6 || !o.focus) return whole();
    const f = free(), b = o.bounds(), k = o.k || .74, keep = (c, lo, len, room) => len * k <= room ? lo + len / 2 : clamp(c, lo + room / 2 / k, lo + len - room / 2 / k);
    return centre(keep(o.focus.x, b.x, b.w, f.w), keep(o.focus.y, b.y, b.h, f.h), k);
  }
  const about = (px, py, k) => { k = lim(k); return { k, x: px - (px - v.x) * k / v.k, y: py - (py - v.y) * k / v.k }; };
  const local = e => { const r = svg.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const two = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
  const grab = (p, id, moved) => { press = { p, last: p, id, moved, t: performance.now() }; trail = []; };
  on(svg, "pointerdown", e => {
    if (e.button) return;
    still(); touched = true; pts.set(e.pointerId, local(e));
    if (pts.size === 2) { if (press?.id && press.moved) o.onDrop?.(press.id); press = null; pinch = two(); } else if (pts.size === 1) grab(local(e), e.target.closest("[data-id]")?.dataset.id, false);
  });
  // слушаем всё окно: Safari на айфоне теряет палец, если он ушёл с фигуры
  on(window, "pointermove", e => {
    if (!pts.has(e.pointerId)) return;
    const p = local(e); pts.set(e.pointerId, p);
    if (pinch && pts.size >= 2) { const n = two(), k = lim(v.k * n.d / pinch.d); v = { k, x: n.x - (pinch.x - v.x) * k / v.k, y: n.y - (pinch.y - v.y) * k / v.k }; pinch = n; return show(); }
    if (!press) return;
    if (!press.moved && Math.hypot(p[0] - press.p[0], p[1] - press.p[1]) < 8) return;
    press.moved = true;
    if (press.id && o.onDrag) o.onDrag(press.id, (p[0] - v.x) / v.k, (p[1] - v.y) / v.k);
    else { v = { ...v, x: v.x + p[0] - press.last[0], y: v.y + p[1] - press.last[1] }; trail = [...trail, [performance.now(), ...p]].slice(-5); show(); }
    press.last = p;
  });
  const up = e => {
    if (!pts.delete(e.pointerId)) return;
    if (pinch) { pinch = null; const p = [...pts.values()][0]; if (p) grab(p, null, true); return; }
    const q = press; press = null; if (!q) return;
    if (q.moved) {
      if (q.id && o.onDrag) return o.onDrop?.(q.id);
      const a = trail[0], b = trail.at(-1), dt = a && b[0] - a[0]; // лёгкая инерция после смахивания
      if (dt > 0 && performance.now() - b[0] < 60) { const vx = (b[1] - a[1]) / dt, vy = (b[2] - a[2]) / dt; if (Math.hypot(vx, vy) > .3 && !calm.matches) glide({ k: v.k, x: v.x + vx * 170, y: v.y + vy * 170 }, 600); }
      return;
    }
    if (e.type === "pointercancel" || performance.now() - q.t > 600) return;
    if (!q.id && tap && performance.now() - tap.t < 320 && Math.hypot(q.p[0] - tap.p[0], q.p[1] - tap.p[1]) < 30) { tap = null; return glide(about(...q.p, v.k * 1.8)); }
    tap = q.id ? null : { t: performance.now(), p: q.p };
    o.onTap(q.id || null);
  };
  on(window, "pointerup", up); on(window, "pointercancel", up);
  on(svg, "wheel", e => { e.preventDefault(); still(); touched = true; v = about(...local(e), v.k * Math.exp(-e.deltaY * (e.deltaMode ? .05 : e.ctrlKey ? .01 : .0018))); show(); }, { passive: false });
  for (const t of ["touchmove", "gesturestart"]) on(svg, t, e => e.preventDefault(), { passive: false });
  on(svg, "keydown", e => { const g = e.target.closest?.("[data-id]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); o.onTap(g.dataset.id); } });
  const watch = new ResizeObserver(() => { if (!touched) { v = home(); show(); } }); watch.observe(svg);
  v ||= home(); show();
  return {
    zoom: f => { touched = true; const r = free(); glide(about(r.w / 2, r.top + r.h / 2, v.k * f), 220); },
    whole: () => { touched = true; glide(whole()); },
    frame(l, low = .4) { // показать героя вместе с соседями; первый в списке остаётся на экране в любом случае
      const f = free(), xs = l.map(p => p.x), ys = l.map(p => p.y), x0 = Math.min(...xs) - 60, x1 = Math.max(...xs) + 60, y0 = Math.min(...ys) - 54, y1 = Math.max(...ys) + 84, k = clamp(Math.min(f.w / (x1 - x0), f.h / (y1 - y0)), low, 1.1);
      const mid = (a, b, c, room) => { const s = Math.max(0, room / 2 / k - 70); return (b - a) * k <= room ? (a + b) / 2 : clamp((a + b) / 2, c - s, c + s); };
      glide(centre(mid(x0, x1, l[0].x, f.w), mid(y0, y1, l[0].y, f.h), k), 480);
    },
    reveal(x, y, pad = 74) { // подвинуть, только если героя закрыло панелью или краем
      const f = free(), px = v.x + x * v.k, py = v.y + y * v.k, m = Math.min(pad * v.k + 12, f.w / 3, f.h / 2.2), dx = clamp(px, m, f.w - m) - px, dy = clamp(py, f.top + m, f.top + f.h - m) - py;
      if (dx || dy) glide({ k: v.k, x: v.x + dx, y: v.y + dy });
    },
    get view() { return v; }, get touched() { return touched; },
    destroy() { still(); watch.disconnect(); stop.abort(); },
  };
}
/* ---------- Живая сеть связей: герои отталкиваются, связи стягивают ---------- */
export function network(ids, links, prev, tall) {
  const deg = id => links.filter(l => l.a === id || l.b === id).length;
  const nodes = ids.map(id => ({ id, n: deg(id) })).sort((a, b) => b.n - a.n).map((m, i) => { const p = prev?.get(m.id), a = i * 2.39996, q = 70 * Math.sqrt(i + .3); return { ...m, r: 27 + Math.min(17, m.n * 1.5), x: p?.x ?? Math.cos(a) * q, y: p?.y ?? Math.sin(a) * q * tall, vx: 0, vy: 0 }; });
  const by = new Map(nodes.map(n => [n.id, n])), pinned = new Set(), pull = [.011 * tall, .011 / tall];
  const step = (alpha, held) => {
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j], dx = a.x - b.x || .1, dy = a.y - b.y || .1, d = Math.hypot(dx, dy), f = 470 / Math.max(40, d) * alpha, x = dx / d * f, y = dy / d * f;
      a.vx += x; a.vy += y; b.vx -= x; b.vy -= y;
    }
    for (const l of links) { const a = by.get(l.a), b = by.get(l.b), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - 135) * .028 * alpha; a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f; }
    const fixed = n => n.id === held || pinned.has(n.id);
    for (const n of nodes) { if (fixed(n)) { n.vx = n.vy = 0; continue; } n.vx = clamp((n.vx - n.x * pull[0] * alpha) * .82, -26, 26); n.vy = clamp((n.vy - n.y * pull[1] * alpha) * .82, -26, 26); n.x += n.vx; n.y += n.vy; }
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) { // не налезать друг на друга, под портретом место для имени
      const a = nodes[i], b = nodes[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy * .82) || 1, min = a.r + b.r + 30; if (d >= min) continue;
      const p = (min - d) / 2, x = dx / d * p, y = dy / d * p; if (!fixed(a)) { a.x -= x; a.y -= y; } if (!fixed(b)) { b.x += x; b.y += y; }
    }
  };
  for (let i = 0, a = prev?.size ? .35 : 1, n = prev?.size ? 120 : 420; i < n; i++, a *= .991) step(a);
  return { nodes, by, step, pinned, bounds: () => { const p = 70, xs = nodes.map(n => n.x), ys = nodes.map(n => n.y), x = Math.min(...xs) - p, y = Math.min(...ys) - p; return { x, y, w: Math.max(...xs) + p - x, h: Math.max(...ys) + p + 20 - y }; } };
}
