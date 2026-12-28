// Своё выделение пальцем. Родное выделение айфона на странице из колонок прыгает и уводит страницу вбок, поэтому на телефоне слова выделяем сами:
// долгое нажатие берёт слово, два бегунка двигают края, у края страницы она сама перелистывается. Мышь и клавиатура работают как обычно.
import * as reader from "./reader.js";
import * as marks from "./marks.js";
import { HL } from "./ink.js";
export const can = () => matchMedia("(pointer:coarse)").matches;
let sel = null, knobs = null, drag = null, stage = null, tell = () => {}, edge = 0; const W = /[\p{L}\p{M}\p{N}]/u;
const mine = () => { const { eng } = reader.now(); return eng?.range && eng.pick ? eng : null; };
export const now = () => sel, busy = () => !!drag;
export function selection() { const eng = mine(); if (!sel || !eng) return null; return { a: sel.a, b: sel.b, text: words(eng, sel.a, sel.b) }; }
export function words(eng, a, b) { // слова выделенного, абзацы с новой строки
  let out = ""; for (const r of marks.pieces(eng, a, b)) { const w = document.createTreeWalker(r.commonAncestorContainer.nodeType === 1 ? r.commonAncestorContainer : r.commonAncestorContainer.parentNode, 4); let was = null; while (w.nextNode()) { const n = w.currentNode; if (!r.intersectsNode(n)) continue; const s = n.data.slice(n === r.startContainer ? r.startOffset : 0, n === r.endContainer ? r.endOffset : undefined); if (!s) continue; const p = n.parentElement.closest("p,h1,h2,h3,h4,h5,h6,li,td,th,dt,dd,pre,blockquote,figcaption,div"); if (out && p !== was && !out.endsWith("\n")) out += "\n"; was = p; out += s; } }
  return out.replaceAll("\u00ad", "");
}
/* ---------- Что под пальцем ---------- */
// Место считаем сами, по рамкам слов на экране: браузеры у края строки и между строк отвечают по-разному, отсюда были прыжки.
const TOKEN = /[\p{L}\p{M}\p{N}\u00ad]+(?:[-‐‑'’][\p{L}\p{M}\p{N}\u00ad]+)*|[^\s\u00ad]/gu, CJK = /[\u3040-\u30ff\u3400-\u9fff]/, SOFT = /\u00ad/g;
const seen = at => { const eng = mine(); if (eng.box.scroll) return true; const { pos } = reader.now(); return at >= (pos.start ?? 0) && at <= (pos.end ?? Infinity); };
function* tokens(s) { // слова целиком, а точка, кавычка и запятая каждая сама по себе
  for (const m of s.matchAll(TOKEN)) { if (CJK.test(m[0]) && m[0].length > 1 && Intl.Segmenter) { for (const g of new Intl.Segmenter("zh", { granularity: "word" }).segment(m[0])) yield [m.index + g.index, m.index + g.index + g.segment.length, true]; } else yield [m.index, m.index + m[0].length, W.test(m[0])]; }
}
let lines = [];
function measure() { // строки на экране: в каждой слова и знаки по порядку, у всех есть место в книге и рамка
  lines = []; const eng = mine(), box = stage.getBoundingClientRect(), r = document.createRange(), all = lines.all = [], cols = eng.box.scroll ? 1 : eng.box.cols || 1, inside = q => q.width > 0 && q.height > 0 && q.left < box.right && q.right > box.left && q.top < box.bottom + 40 && q.bottom > box.top - 40; let last = null;
  for (const s of eng.live()) { if (s.bk.parentElement?.style.visibility === "hidden") continue; const w = document.createTreeWalker(s.bk, 4); while (w.nextNode()) { const n = w.currentNode; if (!n.data.trim()) continue; r.selectNodeContents(n); if (![...r.getClientRects()].some(inside)) continue; const base = eng.offsetAt(n, 0); if (base == null) continue; const soft = n.data.includes("\u00ad"), at = i => base + (soft ? n.data.slice(0, i).replace(SOFT, "").length : i), rtl = getComputedStyle(n.parentElement).direction === "rtl";
    for (const [i, j, word] of tokens(n.data)) { r.setStart(n, i); r.setEnd(n, j); const q = [...r.getClientRects()].filter(inside); if (!q.length) continue; const a = at(i), b = at(j); if (b <= a || !seen(a) && !seen(b - 1)) continue; let k = last; if (k && k.b === a && k.word && word) k.b = b; else { k = { a, b, word, w: 0, rtl, i: all.length }; all.push(k); } last = k; for (const c of q) { lay({ k, l: c.left, r: c.right, top: c.top, bot: c.bottom, from: k.w }); k.w += c.width; } } } }
  function lay(p) { const col = cols > 1 ? Math.min(cols - 1, Math.max(0, Math.floor((p.l + p.r - 2 * box.left) / 2 / (box.width / cols)))) : 0, y = (p.top + p.bot) / 2; for (let i = lines.length - 1; i >= 0 && i > lines.length - 9; i--) { const L = lines[i]; if (L.col === col && y > L.top && y < L.bot) { L.p.push(p); if (p.bot - p.top > L.bot - L.top) { L.top = p.top; L.bot = p.bot; } return; } } lines.push({ col, top: p.top, bot: p.bot, p: [p] }); }
  return lines;
}
function hit(x, y, was) { // → { k: слово или знак, f: какая его часть пройдена, line }. Строка держится, пока палец не ушёл с неё явно
  if (!lines.length) return null; const eng = mine(), box = stage.getBoundingClientRect(), cols = eng.box.scroll ? 1 : eng.box.cols || 1, col = Math.min(cols - 1, Math.max(0, Math.floor((x - box.left) / (box.width / cols)))); let l = lines.filter(L => L.col === col); if (!l.length) l = lines; const mid = L => (L.top + L.bot) / 2; let line = l.reduce((p, q) => Math.abs(mid(q) - y) < Math.abs(mid(p) - y) ? q : p);
  if (was && was !== line && l.includes(was) && Math.abs(y - mid(was)) < Math.abs(mid(line) - mid(was)) * .5 + (was.bot - was.top) * .3) line = was;
  const p = line.p.reduce((p, q) => far(q, x) < far(p, x) ? q : p); let f = (p.from + Math.max(0, Math.min(x, p.r) - p.l)) / p.k.w; if (p.k.rtl) f = (p.from + Math.max(0, p.r - Math.max(x, p.l))) / p.k.w; return { k: p.k, f, line, off: far(p, x) };
}
const far = (p, x) => x < p.l ? p.l - x : x > p.r ? x - p.r : 0;
function wordAt(x, y) { // слово для долгого нажатия: палец должен стоять на нём или совсем рядом
  const h = hit(x, y); if (!h || h.off > 14 || y < h.line.top - 8 || y > h.line.bot + 8) return null; if (h.k.word) return [h.k.a, h.k.b]; const l = h.line.p.filter(p => p.k.word); if (!l.length) return [h.k.a, h.k.b]; const p = l.reduce((p, q) => far(q, x) < far(p, x) ? q : p); return [p.k.a, p.k.b];
}
function tokenAt(at) { // то же по одному тексту: край выделения может быть на другой странице
  const eng = mine(), s = eng.live().find(s => at >= eng.d.parts[s.n].start && at < eng.d.parts[s.n].start + eng.d.parts[s.n].len); if (!s) return null; const p = eng.d.parts[s.n], from = Math.max(p.start, at - 60), str = eng.range(from, Math.min(p.start + p.len, at + 60)).toString().replace(SOFT, ""); for (const [i, j] of tokens(str)) if (at - from >= i && at - from < j) return [from + i, from + j]; return null;
}
/* ---------- Одним нажатием: предложение, потом абзац ---------- */
const BLOCK = "p,h1,h2,h3,h4,h5,h6,li,td,th,dt,dd,pre,blockquote,figcaption,div";
function para(at) { const eng = mine(), r = eng?.range(at, at + 1), el = r?.startContainer.parentElement?.closest(BLOCK); if (!el) return null; const a = eng.offsetAt(el, 0), b = eng.offsetAt(el, el.childNodes.length), str = el.textContent.replace(SOFT, ""), l = str.length - str.trimStart().length; return { a: a + l, b: Math.max(a + l, Math.min(b, a + str.trimEnd().length)), str: str.trim() }; }
function phrase(p, at) { // границы предложения внутри абзаца
  const i = at - p.a; let a = 0; for (const m of p.str.matchAll(/[.!?…]+[»"”’)\]]*\s+(?=[«"“(\[—–-]*\s*[\p{Lu}\p{N}])/gu)) { if (/(^|[\s(«])\p{Lu}\.\s+$/u.test(p.str.slice(0, m.index + m[0].length))) continue; /* инициалы */ const e = m.index + m[0].length; if (e > i) return [p.a + a, p.a + m.index + m[0].trimEnd().length]; a = e; } return [p.a + a, p.b];
}
export function wider() { // что предложит кнопка: { a, b, whole } или null, если шире некуда
  if (!sel || !mine()) return null; const p = para(sel.a), q = para(sel.b - 1); if (!p || !q) return null; const a = phrase(p, sel.a)[0], b = phrase(q, sel.b - 1)[1]; if (a < sel.a || b > sel.b) return { a: Math.min(a, sel.a), b: Math.max(b, sel.b), whole: false }; return p.a < sel.a || q.b > sel.b ? { a: Math.min(p.a, sel.a), b: Math.max(q.b, sel.b), whole: true } : null;
}
/* ---------- Рисунок ---------- */
export function draw() {
  const eng = mine(); if (!sel || !eng) { HL.delete("grab"); if (knobs) knobs.hidden = true; return; }
  const rs = marks.pieces(eng, sel.a, sel.b); rs.length ? HL.set("grab", rs) : HL.delete("grab");
  const { root } = reader.now(); if (!knobs?.isConnected) { knobs = document.createElement("div"); knobs.id = "knobs"; knobs.innerHTML = '<i data-k="a"></i><i data-k="b"></i><b hidden aria-hidden="true"></b>'; root.append(knobs); for (const k of knobs.querySelectorAll("[data-k]")) { k.addEventListener("touchstart", grabKnob, { passive: false }); k.addEventListener("touchmove", move, { passive: false }); k.addEventListener("touchend", drop); k.addEventListener("touchcancel", drop); } } knobs.hidden = false;
  const box = stage.getBoundingClientRect(); for (const k of knobs.querySelectorAll("[data-k]")) { const e = k.dataset.k, r = marks.pieces(eng, e === "a" ? sel.a : sel.b - 1, e === "a" ? sel.a + 1 : sel.b).flatMap(r => [...r.getClientRects()]).find(q => q.height && q.right > box.left && q.left < box.right && q.bottom > box.top - 2 && q.top < box.bottom + 2); k.hidden = !r || !seen(e === "a" ? sel.a : sel.b - 1); if (r) { k.style.transform = `translate(${e === "a" ? r.left : r.right}px,${r.top}px)`; k.style.setProperty("--kh", r.height + "px"); } }
}
export function take(a, b) { if (!mine()) return; sel = { a, b }; draw(); tell(); } // выделить готовый кусок
export function clear() { stopEdge(); drag = null; loupe(); if (!sel) return; sel = null; draw(); tell(); }
/* ---------- Пальцы ---------- */
function set(h) { // край стоит после слова или знака, до которого дошёл палец. root: откуда тянем
  if (!h) return; drag.line = h.line; const { k, f } = h, [r0, r1] = drag.root, n = lines.all.indexOf(k); let a = r0, b = r1;
  if (k.a >= r1) b = Math.max(r1, !k.word || f >= .35 ? k.b : lines.all[n - 1]?.b ?? k.a); else if (k.b <= r0) a = Math.min(r0, !k.word || f <= .65 ? k.a : lines.all[n + 1]?.a ?? k.b);
  drag.end = a < r0 ? "a" : b > r1 ? "b" : drag.k; if (a !== sel?.a || b !== sel?.b) { sel = { a, b }; draw(); } loupe();
}
function loupe() { // палец закрывает буквы, поэтому край виден ещё и над ним
  const z = knobs?.querySelector("b"), eng = mine(); if (!z) return; if (!drag || !sel || !eng) { z.hidden = true; return; } const end = drag.end || "b", at = end === "a" ? sel.a : sel.b, p = para(end === "a" ? at : at - 1), L = drag.line; if (!p || !L) { z.hidden = true; return; } const i = Math.max(0, Math.min(p.str.length, at - p.a)), l = esc(p.str.slice(Math.max(0, i - 15), i)), r = esc(p.str.slice(i, i + 11)); z.innerHTML = end === "a" ? `${l}<i></i><mark>${r}</mark>` : `<mark>${l}</mark><i></i>${r}`; z.hidden = false;
  const box = stage.getBoundingClientRect(), mark = z.querySelector("i"), w = z.offsetWidth, x = Math.max(box.left + 6, Math.min(box.right - 6 - w, (drag.x ?? box.left + box.width / 2) - mark.offsetLeft)), top = L.top - 62; z.style.transform = `translate(${x}px,${top < box.top + 4 ? L.bot + 64 : top}px)`;
}
const esc = v => v.replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
function grabKnob(e) {
  if (e.touches.length > 1 || !sel) return; e.preventDefault(); e.stopPropagation(); const t = e.touches[0], k = e.currentTarget.dataset.k, one = k === "a" ? [sel.a, sel.a + 1] : [sel.b - 1, sel.b], q = marks.pieces(mine(), ...one)[0]?.getClientRects()[0]; if (!q && !seen(one[0])) return;
  measure(); drag = { k, root: k === "b" ? [sel.a, Math.min(sel.b, tokenAt(sel.a)?.[1] ?? sel.b)] : [Math.max(sel.a, tokenAt(sel.b - 1)?.[0] ?? sel.a), sel.b], dx: q ? (k === "a" ? q.left : q.right) - t.clientX : 0, dy: q ? q.top + q.height / 2 - t.clientY : -30 }; if (q) { drag.x = k === "a" ? q.left : q.right; drag.line = hit(drag.x, q.top + q.height / 2)?.line; loupe(); } tell();
}
function move(e) { if (!drag) return; if (e.cancelable) e.preventDefault(); e.stopPropagation(); const t = e.touches[0]; drag.x = t.clientX + (drag.dx || 0); drag.y = t.clientY + (drag.dy || 0); set(hit(drag.x, drag.y, drag.line)); near(t.clientX, t.clientY); }
function drop(e) { if (!drag) return; e?.stopPropagation?.(); stopEdge(); drag = null; draw(); loupe(); tell(); }
function near(x, y) { // дотянул до последней строки и держишь палец ниже неё: страница листается, лента едет. Правый край сам по себе не листает: туда тянут за точкой в конце строки
  const eng = mine(), r = stage.getBoundingClientRect(), L = drag.line, c = L && lines.filter(q => q.col === L.col), cols = eng.box.cols || 1, low = L && L.col === cols - 1 && c.every(q => q.bot <= L.bot + 2), high = L && L.col === 0 && c.every(q => q.top >= L.top - 2);
  const d = eng.box.scroll ? (y > r.bottom - 44 ? 1 : y < r.top + 30 ? -1 : 0) : low && x > r.left + r.width * .55 && y > Math.min(L.bot + 24, r.bottom - 12) ? 1 : high && x < r.left + r.width * .45 && y < Math.max(L.top - 24, r.top + 4) ? -1 : 0;
  if (d === (edge?.d || 0)) return; stopEdge(); if (!d) return; let gone = 0; const go = async () => { if (!drag) return; if (eng.box.scroll) { stage.scrollTop += d * 6; if (++gone % 5 === 0) { measure(); set(hit(drag.x, drag.y)); } draw(); edge.t = setTimeout(go, 16); return; } if (await eng.turn(d) && drag) { measure(); const { all } = lines, k = d > 0 ? all[0] : all.at(-1); if (k) set({ k, f: d > 0 ? 1 : 0, line: d > 0 ? lines[0] : lines.at(-1) }); draw(); } edge = { d, t: setTimeout(go, 1200) }; }; edge = { d, t: setTimeout(go, eng.box.scroll ? 60 : 750) };
}
function stopEdge() { clearTimeout(edge?.t); edge = 0; }
export function wire(el, cb) { // зовём, когда открылась книга: el это поле с текстом
  stage = el; tell = cb; sel = drag = null; const { root } = reader.now(); root.classList.toggle("fingers", can() && !!mine()); if (!can()) return; let t0 = 0, x = 0, y = 0, own = false;
  el.addEventListener("touchstart", e => { clearTimeout(t0); own = false; const eng = mine(); if (!eng || e.touches.length > 1) return; if (sel) { eng.hadPick = performance.now(); } const t = e.touches[0]; x = t.clientX; y = t.clientY; t0 = setTimeout(() => { if (eng.moving?.()) return; measure(); const w = wordAt(x, y); if (!w) return; own = true; eng.held = true; sel = { a: w[0], b: w[1] }; drag = { root: w, k: "b", x, line: hit(x, y)?.line }; navigator.vibrate?.(12); draw(); loupe(); tell(); }, 380); }, { passive: true, capture: true });
  el.addEventListener("touchmove", e => { if (own) return move(e); const t = e.touches[0]; if (Math.hypot(t.clientX - x, t.clientY - y) > 9) clearTimeout(t0); }, { passive: false, capture: true });
  const end = e => { clearTimeout(t0); if (own) { own = false; if (e.cancelable) e.preventDefault(); drop(e); setTimeout(() => { const g = mine(); if (g) g.held = false; }, 60); } }; el.addEventListener("touchend", end, { capture: true, passive: false }); el.addEventListener("touchcancel", end, { capture: true });
  el.addEventListener("contextmenu", e => { if (root.classList.contains("fingers")) e.preventDefault(); }); el.addEventListener("scroll", () => { if (sel) requestAnimationFrame(draw); }, { passive: true });
}
